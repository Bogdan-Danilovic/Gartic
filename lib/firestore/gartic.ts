'use client';

import { arrayUnion, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Book, BookEntry, GarticPlayer, GarticRoom, GarticStroke } from '@/lib/types/gartic';
import { generatePlayerId, generateRoomCode } from '@/lib/utils';
import { roomRef, subscribeToRoom } from './core';

export { subscribeToRoom };

function perpendicularDistance(p: [number,number], s: [number,number], e: [number,number]): number {
  const dx = e[0]-s[0], dy = e[1]-s[1];
  if (!dx && !dy) return Math.hypot(p[0]-s[0], p[1]-s[1]);
  const t = ((p[0]-s[0])*dx + (p[1]-s[1])*dy) / (dx*dx+dy*dy);
  return Math.hypot(p[0]-(s[0]+t*dx), p[1]-(s[1]+t*dy));
}
function rdp(pts: [number,number][], eps: number): [number,number][] {
  if (pts.length < 3) return pts;
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length-1; i++) { const d = perpendicularDistance(pts[i], pts[0], pts[pts.length-1]); if (d > max) { max = d; idx = i; } }
  if (max > eps) return [...rdp(pts.slice(0,idx+1), eps), ...rdp(pts.slice(idx), eps).slice(1)];
  return [pts[0], pts[pts.length-1]];
}
function simplifyStrokes(s: GarticStroke[]): GarticStroke[] { return s.map((s) => ({ ...s, points: rdp(s.points, 0.002) })); }

function newRoom(code: string, hostId: string, player: GarticPlayer): GarticRoom {
  return { code, status: 'lobby', hostId, gameType: 'gartic', players: [player], currentStep: 0, totalSteps: 0, stepStartedAt: 0, stepDuration: 90000, books: {}, readyPlayers: [], revealBookIndex: -1, revealEntryIndex: 0, settings: {}, createdAt: Date.now(), expiresAt: Date.now() + 24*60*60*1000 };
}
function dedup(name: string, existing: string[]): string {
  if (!existing.includes(name)) return name;
  let n = 2; while (existing.includes(`${name} ${n}`)) n++;
  return `${name} ${n}`;
}

export async function createRoom(playerName: string): Promise<{ code: string; playerId: string }> {
  const playerId = generatePlayerId();
  const player: GarticPlayer = { id: playerId, name: playerName, isConnected: true };
  for (let i = 0; i < 5; i++) {
    const code = generateRoomCode();
    const ref = roomRef(code);
    if (!(await getDoc(ref)).exists()) { await setDoc(ref, newRoom(code, playerId, player)); return { code, playerId }; }
  }
  throw new Error('Nije moguće kreirati sobu.');
}

export async function joinRoom(code: string, playerName: string): Promise<{ playerId: string; error?: string }> {
  const snap = await getDoc(roomRef(code));
  if (!snap.exists()) return { playerId: '', error: 'Soba ne postoji.' };
  const room = snap.data() as GarticRoom;
  if (room.status !== 'lobby') return { playerId: '', error: 'Igra je već počela.' };
  if (room.players.length >= 8) return { playerId: '', error: 'Soba je puna.' };
  const name = dedup(playerName, room.players.map((p) => p.name));
  const playerId = generatePlayerId();
  await updateDoc(roomRef(code), { players: arrayUnion({ id: playerId, name, isConnected: true }) });
  return { playerId };
}

export async function rejoinRoom(code: string, playerId: string): Promise<void> {
  const snap = await getDoc(roomRef(code));
  if (!snap.exists()) return;
  const room = snap.data() as GarticRoom;
  await updateDoc(roomRef(code), { players: room.players.map((p) => p.id === playerId ? { ...p, isConnected: true } : p) });
}

export async function setPlayerDisconnected(code: string, playerId: string): Promise<void> {
  const snap = await getDoc(roomRef(code));
  if (!snap.exists()) return;
  const room = snap.data() as GarticRoom;
  const players = room.players.map((p) => p.id === playerId ? { ...p, isConnected: false } : p);
  const patch: Record<string, unknown> = { players };
  if (players.filter((p) => p.isConnected).length < 2 && room.status !== 'lobby' && room.status !== 'finished') patch.status = 'finished';
  await updateDoc(roomRef(code), patch);
}

export async function leaveRoom(code: string, playerId: string): Promise<void> {
  const snap = await getDoc(roomRef(code));
  if (!snap.exists()) return;
  const room = snap.data() as GarticRoom;
  const remaining = room.players.filter((p) => p.id !== playerId);
  if (!remaining.length) return;
  await updateDoc(roomRef(code), { players: remaining, hostId: room.hostId === playerId ? remaining[0].id : room.hostId });
}

export async function startGame(roomCode: string): Promise<void> {
  const snap = await getDoc(roomRef(roomCode));
  if (!snap.exists()) return;
  const room = snap.data() as GarticRoom;
  const books: Record<string, Book> = {};
  room.players.forEach((p) => { books[p.id] = { id: p.id, ownerId: p.id, entries: [] }; });
  await updateDoc(roomRef(roomCode), { status: 'writing', currentStep: 0, totalSteps: room.players.length, stepStartedAt: Date.now(), stepDuration: 90000, books, readyPlayers: [] });
}

export async function submitTextEntry(roomCode: string, bookId: string, playerId: string, step: number, text: string): Promise<void> {
  const entry: BookEntry = { step, authorId: playerId, type: 'text', text };
  await updateDoc(roomRef(roomCode), { [`books.${bookId}.entries`]: arrayUnion(entry), readyPlayers: arrayUnion(playerId) });
}

export async function submitDrawingEntry(roomCode: string, bookId: string, playerId: string, step: number, strokes: GarticStroke[], thumbnailDataUrl: string): Promise<void> {
  const entry: BookEntry = { step, authorId: playerId, type: 'drawing', strokes: simplifyStrokes(strokes), thumbnailDataUrl };
  await updateDoc(roomRef(roomCode), { [`books.${bookId}.entries`]: arrayUnion(entry), readyPlayers: arrayUnion(playerId) });
}

export async function advanceStep(roomCode: string): Promise<void> {
  const snap = await getDoc(roomRef(roomCode));
  if (!snap.exists()) return;
  const room = snap.data() as GarticRoom;
  const next = room.currentStep + 1;
  const isLast = next >= room.totalSteps;
  const nextStatus = isLast ? 'reveal' : next % 2 === 1 ? 'drawing' : 'writing';
  await updateDoc(roomRef(roomCode), { currentStep: next, status: nextStatus, stepStartedAt: Date.now(), stepDuration: nextStatus === 'drawing' ? 120000 : 90000, readyPlayers: [] });
}

export async function setRevealBook(roomCode: string, bookIndex: number): Promise<void> {
  await updateDoc(roomRef(roomCode), { revealBookIndex: bookIndex, revealEntryIndex: 0 });
}

export async function advanceRevealEntry(roomCode: string): Promise<void> {
  const snap = await getDoc(roomRef(roomCode));
  if (!snap.exists()) return;
  await updateDoc(roomRef(roomCode), { revealEntryIndex: (snap.data() as GarticRoom).revealEntryIndex + 1 });
}

export async function finishReveal(roomCode: string): Promise<void> {
  await updateDoc(roomRef(roomCode), { status: 'finished' });
}

export async function playAgain(roomCode: string): Promise<void> {
  const snap = await getDoc(roomRef(roomCode));
  if (!snap.exists()) return;
  const room = snap.data() as GarticRoom;
  await updateDoc(roomRef(roomCode), { status: 'lobby', currentStep: 0, totalSteps: 0, stepStartedAt: 0, books: {}, readyPlayers: [], revealBookIndex: -1, revealEntryIndex: 0, players: room.players.map((p) => ({ ...p, isConnected: true })) });
}
