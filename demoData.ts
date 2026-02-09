
import { MatchRecord, MatchEvent, Team, Player } from './types';

export const generateDemoHistory = (team: Team): MatchRecord[] => {
  const now = new Date();
  const oneDay = 24 * 60 * 60 * 1000;
  
  // Helper to clone players and reset time
  const getBasePlayers = () => team.players.map(p => ({ ...p, timePlayed: 0 }));

  // --- Match 1: Yesterday ---
  const match1Date = new Date(now.getTime() - oneDay).toISOString();
  const duration1 = 40 * 60; // 40 mins
  const players1: Player[] = getBasePlayers().map(p => ({
    ...p,
    timePlayed: Math.floor(Math.random() * 20 * 60) + 15 * 60 // Random between 15-35 mins
  }));
  
  const events1: MatchEvent[] = [
    { type: 'PERIOD_START', matchTime: 0, period: 1 },
    { type: 'SUBSTITUTION', matchTime: 12 * 60, period: 1, description: 'Rotation: Tom sort, Paul rentre' },
    { type: 'SUBSTITUTION', matchTime: 12 * 60 + 10, period: 1, description: 'Rotation: Léo sort, Enzo rentre' },
    { type: 'PERIOD_END', matchTime: 20 * 60, period: 1 },
    { type: 'PERIOD_START', matchTime: 20 * 60, period: 2 },
    { type: 'SUBSTITUTION', matchTime: 30 * 60, period: 2, description: 'Rotation: Hugo sort, Arthur rentre' },
    { type: 'PERIOD_END', matchTime: 40 * 60, period: 2 },
  ];

  const match1: MatchRecord = {
    id: `demo-match-1`,
    date: match1Date,
    teamName: team.name,
    duration: duration1,
    players: players1,
    events: events1,
    finalScore: "2-1"
  };

  // --- Match 2: Last Week ---
  const match2Date = new Date(now.getTime() - 7 * oneDay).toISOString();
  const duration2 = 60 * 60; // 60 mins
  const players2: Player[] = getBasePlayers().map(p => ({
    ...p,
    timePlayed: Math.floor(Math.random() * 30 * 60) + 20 * 60 // Random between 20-50 mins
  }));

  const events2: MatchEvent[] = [
    { type: 'PERIOD_START', matchTime: 0, period: 1 },
    { type: 'GOAL', matchTime: 5 * 60 + 30, period: 1, description: 'But de Léo !' },
    { type: 'SUBSTITUTION', matchTime: 10 * 60, period: 1, description: 'Sortie sur blessure: Noé' },
    { type: 'PERIOD_END', matchTime: 30 * 60, period: 1 },
    { type: 'PERIOD_START', matchTime: 30 * 60, period: 2 },
    { type: 'PERIOD_END', matchTime: 60 * 60, period: 2 },
  ];

  const match2: MatchRecord = {
    id: `demo-match-2`,
    date: match2Date,
    teamName: team.name,
    duration: duration2,
    players: players2,
    events: events2,
    finalScore: "4-4"
  };

  return [match1, match2];
};
