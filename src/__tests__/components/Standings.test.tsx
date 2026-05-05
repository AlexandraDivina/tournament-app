import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Standings from '../../components/Standings';
import type { Tournament } from '../../types';

// Мокаем localStorage
const mockTournament: Tournament = {
  id: '123',
  name: 'Тестовый турнир',
  totalParticipants: 4,
  numGroups: 2,
  playersPerGroup: 2,
  spotsPerBracket: [1],
  currentStage: 'finished',
  currentGroupRound: 1,
  currentPlayoffRound: 1,
  groups: [],
  playoffMatches: [],
  players: [
    { 
      id: '1', 
      firstName: 'Иван', 
      lastName: 'Иванов', 
      rating: 2500, 
      groupId: 0, 
      groupPoints: 6, 
      groupWins: 2, 
      groupDraws: 0, 
      groupLosses: 0, 
      goalsScored: 5, 
      goalsConceded: 1, 
      groupRank: 1, 
      playoffStatus: 'winner', 
      bracketLevel: 0 
    },
    { 
      id: '2', 
      firstName: 'Петр', 
      lastName: 'Петров', 
      rating: 2400, 
      groupId: 0, 
      groupPoints: 3, 
      groupWins: 1, 
      groupDraws: 0, 
      groupLosses: 1, 
      goalsScored: 3, 
      goalsConceded: 3, 
      groupRank: 2, 
      playoffStatus: 'eliminated', 
      bracketLevel: 0 
    },
  ],
  roundResults: [],
  createdAt: Date.now(),
};

vi.mock('../../utils/storage', () => ({
  loadTournament: () => mockTournament,
  clearTournament: vi.fn(),
}));

describe('Standings Component', () => {
  it('должен отображать таблицу результатов', async () => {
    render(
      <BrowserRouter>
        <Standings />
      </BrowserRouter>
    );
    
    // Ждем загрузки данных
    await waitFor(() => {
      expect(screen.getByText('Итоговая таблица')).toBeDefined();
    });
    
    expect(screen.getByText('Тестовый турнир')).toBeDefined();
    expect(screen.getByText('Иван Иванов')).toBeDefined();
  });

  it('должен отображать чемпиона', async () => {
    render(
      <BrowserRouter>
        <Standings />
      </BrowserRouter>
    );
    
    await waitFor(() => {
      expect(screen.getByText(/Чемпион/i)).toBeDefined();
    });
  });
});