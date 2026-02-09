
import { Team, MatchPreset } from './types';

export const DEFAULT_PRESETS: MatchPreset[] = [
  {
    id: 'u13-default',
    name: "Match Standard (2x30min)",
    settings: {
      periodDuration: 30 * 60,
      numberOfPeriods: 2,
      subInterval: 7 * 60 + 30,
      alertBuffer: 15,
      maxPlayersOnField: 8,
      countdownAlerts: true
    }
  }
];

export const INITIAL_TEAM: Team = {
  id: 'default-team',
  name: "Mon Équipe",
  players: [
    { id: 1, name: "Hugo", number: "1", timePlayed: 0, onField: true, isGK: true, isFixed: true, isAbsent: false },
    { id: 2, name: "Léo", number: "10", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 3, name: "Tom", number: "7", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 4, name: "Mael", number: "4", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 5, name: "Noé", number: "5", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 6, name: "Liam", number: "6", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 7, name: "Sacha", number: "8", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 8, name: "Gaby", number: "11", timePlayed: 0, onField: true, isGK: false, isFixed: false, isAbsent: false },
    { id: 9, name: "Arthur", number: "9", timePlayed: 0, onField: false, isGK: false, isFixed: false, isAbsent: false },
    { id: 10, name: "Paul", number: "2", timePlayed: 0, onField: false, isGK: false, isFixed: false, isAbsent: false },
    { id: 11, name: "Enzo", number: "3", timePlayed: 0, onField: false, isGK: false, isFixed: false, isAbsent: false },
  ]
};
