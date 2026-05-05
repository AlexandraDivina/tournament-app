import type { Tournament } from '../types';

const STORAGE_KEY = 'mixed_system_tournament';

export const saveTournament = (tournament: Tournament): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tournament));
};

export const loadTournament = (): Tournament | null => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const clearTournament = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};