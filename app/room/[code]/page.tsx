'use client';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { GarticRoom } from '@/lib/types/gartic';
import { useRoom } from '@/hooks/useRoom';
import { usePlayer } from '@/hooks/usePlayer';
import { usePresence } from '@/hooks/usePresence';
import { ScreenTransition } from '@/components/shared/ScreenTransition';
import { LobbyScreen } from '@/components/games/gartic/LobbyScreen';
import { WritingScreen } from '@/components/games/gartic/WritingScreen';
import { WaitingScreen } from '@/components/games/gartic/WaitingScreen';
import { DrawingScreen } from '@/components/games/gartic/DrawingScreen';
import { DescribingScreen } from '@/components/games/gartic/DescribingScreen';
import { RevealScreen } from '@/components/games/gartic/RevealScreen';
import { FinalScreen } from '@/components/games/gartic/FinalScreen';
import { rejoinRoom, setPlayerDisconnected } from '@/lib/firestore/gartic';

export default function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const { room, loading, error } = useRoom<GarticRoom>(code);
  const player = usePlayer();
  usePresence(code, player.id, setPlayerDisconnected, rejoinRoom);

  if (loading || !player.id) return (
    <div className="flex items-center justify-center flex-1 h-screen-safe bg-[#080b14]">
      <div className="text-sm text-slate-400 animate-pulse">Učitavanje...</div>
    </div>
  );

  if (error || !room) return (
    <div className="flex flex-col items-center justify-center flex-1 h-screen-safe bg-[#080b14] gap-4">
      <p className="text-sm text-slate-400">{error || 'Soba ne postoji.'}</p>
      <button onClick={() => router.push('/')} className="text-sm text-pink-400 hover:text-pink-300 transition-colors">Nazad na početnu</button>
    </div>
  );

  if (!room.players.some((p) => p.id === player.id)) return (
    <div className="flex flex-col items-center justify-center flex-1 h-screen-safe bg-[#080b14] gap-4">
      <p className="text-sm text-slate-400">Nisi u ovoj sobi.</p>
      <button onClick={() => router.push('/')} className="text-sm text-pink-400 hover:text-pink-300 transition-colors">Nazad na početnu</button>
    </div>
  );

  const isReady = room.readyPlayers.includes(player.id);
  const inActiveStep = room.status === 'writing' || room.status === 'drawing';

  function renderScreen() {
    if (room!.status === 'lobby') return <LobbyScreen room={room!} playerId={player.id!} />;
    if (room!.status === 'reveal') return <RevealScreen room={room!} playerId={player.id!} />;
    if (room!.status === 'finished') return <FinalScreen room={room!} playerId={player.id!} />;
    if (inActiveStep && isReady) return <WaitingScreen room={room!} playerId={player.id!} />;
    if (room!.status === 'writing') return room!.currentStep === 0
      ? <WritingScreen room={room!} playerId={player.id!} />
      : <DescribingScreen room={room!} playerId={player.id!} />;
    if (room!.status === 'drawing') return <DrawingScreen room={room!} playerId={player.id!} />;
    return null;
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#080b14] text-[#c8d0e0] overflow-hidden">
      <div className="breathing-orb w-[500px] h-[500px] bg-pink-600/20 -top-40 -left-40" />
      <div className="breathing-orb w-[400px] h-[400px] bg-fuchsia-600/15 -bottom-32 -right-32" style={{ animationDelay: '4s' }} />
      <div className="scanline" />
      <div className="relative flex-1 flex flex-col" style={{ minHeight: 0 }}>
        <ScreenTransition screenKey={`${room.status}-${room.currentStep}-${isReady}`}>
          {renderScreen()}
        </ScreenTransition>
      </div>
    </div>
  );
}
