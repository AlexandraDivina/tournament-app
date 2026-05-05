import { describe, it, expect, beforeEach } from 'vitest';
import { saveTournament, loadTournament, clearTournament } from '../utils/storage';
import type { Tournament } from '../types';

describe('storage', () => {
  const mockTournament: Tournament = {
    id: '123',
    name: 'Тестовый турнир',
    totalParticipants: 8,
    numGroups: 2,
    playersPerGroup: 4,
    spotsPerBracket: [1, 1],
    currentStage: 'setup',
    currentGroupRound: 1,
    currentPlayoffRound: 1,
    groups: [],
    playoffMatches: [],
    players: [],
    roundResults: [],
    createdAt: Date.now(),
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('должен сохранять турнир в localStorage', () => {
    saveTournament(mockTournament);
    const saved = localStorage.getItem('mixed_system_tournament');
    expect(saved).not.toBeNull();
    expect(JSON.parse(saved!)).toMatchObject(mockTournament);
  });

  it('должен загружать турнир из localStorage', () => {
    saveTournament(mockTournament);
    const loaded = loadTournament();
    expect(loaded).toMatchObject(mockTournament);
  });

  it('должен возвращать null если турнира нет', () => {
    const loaded = loadTournament();
    expect(loaded).toBeNull();
  });

  it('должен очищать localStorage', () => {
    saveTournament(mockTournament);
    clearTournament();
    const loaded = loadTournament();
    expect(loaded).toBeNull();
  });
});