
export interface Player {
  id: number;
  name: string;
  number?: string;
  timePlayed: number;
  onField: boolean;
  isGK: boolean;
  isFixed: boolean;
  isAbsent: boolean;
  lastEntryTime?: number; // timestamp in matchSeconds
  lastExitTime?: number; // timestamp in matchSeconds when player last LEFT the field
  subCount?: number;
}

export interface Team {
  id: string;
  name: string;
  players: Player[];
}

export interface MatchPreset {
  id: string;
  name: string;
  settings: MatchSettings;
}

export enum MatchState {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  PERIOD_BREAK = 'PERIOD_BREAK',
  FINISHED = 'FINISHED',
  SETUP = 'SETUP'
}

export interface MatchSettings {
  periodDuration: number;
  numberOfPeriods: number;
  subInterval: number;
  alertBuffer: number;
  maxPlayersOnField: number;
  countdownAlerts: boolean;
}

export interface MatchEvent {
  type: 'SUBSTITUTION' | 'PERIOD_START' | 'PERIOD_END' | 'GOAL';
  matchTime: number; // in seconds
  period: number;
  playerInId?: number;
  playerOutId?: number;
  description?: string;
}

export interface MatchRecord {
  id: string;
  date: string; // ISO string
  teamName: string;
  duration: number; // total duration in seconds
  finalScore?: string; // e.g. "2-1" (optional for now)
  players: Player[]; // Snapshot of players with timePlayed
  events: MatchEvent[];
}
