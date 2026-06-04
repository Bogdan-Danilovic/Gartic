export type GameType = 'gartic';

export type RoomStatus = 'lobby' | 'writing' | 'drawing' | 'reveal' | 'finished';

export interface BasePlayer {
  id: string;
  name: string;
  isConnected: boolean;
  isHost?: boolean;
}

export interface GameSettings {
  [key: string]: unknown;
}

export interface BaseRoom {
  code: string;
  status: RoomStatus;
  hostId: string;
  players: BasePlayer[];
  createdAt: number;
  expiresAt: number;
  gameType: GameType;
  settings: GameSettings;
}
