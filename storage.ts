import { Preferences } from '@capacitor/preferences';
import { Team, MatchPreset, MatchSettings, MatchRecord } from './types';

const STORAGE_KEY = 'fairplay_coach_data';

export interface StorageData {
  teams: Team[];
  presets: MatchPreset[];
  settings?: MatchSettings;
  history?: MatchRecord[];
}

export const saveAppData = async (data: StorageData) => {
  await Preferences.set({
    key: STORAGE_KEY,
    value: JSON.stringify(data),
  });
};

export const loadAppData = async (): Promise<StorageData | null> => {
  const { value } = await Preferences.get({ key: STORAGE_KEY });
  return value ? JSON.parse(value) : null;
};
