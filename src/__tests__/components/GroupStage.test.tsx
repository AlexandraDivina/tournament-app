import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import GroupStage from '../../components/GroupStage';
import type { Tournament } from '../../types';

// Мокаем данные турнира
const mockTournament: Tournament = {
  id: '123',
  name: 'Тестовый турнир',
  totalParticipants: 4,
  numGroups: 2,
  playersPerGroup: 2,
  spotsPerBracket: [1, 1],
  currentStage: 'groups',
  currentGroupRound: 1,
  currentPlayoffRound: 1,
  groups: [
    {
      id: 0,
      name: 'A',
      players: [
        { 
          id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, 
          groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, 
          goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 
        },
        { 
          id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, 
          groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, 
          goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 
        },
      ],
      matches: [
        { id: 'm1', stage: 'group', round: 1, groupId: 0, player1Id: '1', player2Id: '2', player1Score: null, player2Score: null, isCompleted: false },
      ],
      completed: false,
      currentRound: 1,
    },
    {
      id: 1,
      name: 'B',
      players: [
        { 
          id: '3', firstName: 'Сергей', lastName: 'Сергеев', rating: 2300, 
          groupId: 1, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, 
          goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 
        },
        { 
          id: '4', firstName: 'Алексей', lastName: 'Алексеев', rating: 2200, 
          groupId: 1, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, 
          goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 
        },
      ],
      matches: [
        { id: 'm2', stage: 'group', round: 1, groupId: 1, player1Id: '3', player2Id: '4', player1Score: null, player2Score: null, isCompleted: false },
      ],
      completed: false,
      currentRound: 1,
    },
  ],
  playoffMatches: [],
  players: [
    { id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
    { id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
    { id: '3', firstName: 'Сергей', lastName: 'Сергеев', rating: 2300, groupId: 1, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
    { id: '4', firstName: 'Алексей', lastName: 'Алексеев', rating: 2200, groupId: 1, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
  ],
  roundResults: [],
  createdAt: Date.now(),
};

// Мокаем storage
vi.mock('../../utils/storage', () => ({
  loadTournament: () => mockTournament,
  saveTournament: vi.fn(),
}));

// Мокаем tournamentLogic
vi.mock('../../utils/tournamentLogic', () => ({
  updateGroupStandings: vi.fn((group) => {
    return group.players.map((player: any) => ({
      player,
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsScored: 0,
      goalsConceded: 0,
      goalDifference: 0,
      points: 0,
    }));
  }),
  assignToBrackets: vi.fn((groups) => {
    return groups.flatMap((g: any) => g.players);
  }),
  generatePlayoffBracket: vi.fn(() => []),
}));

// Мокаем useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...(actual as object),
    useNavigate: () => mockNavigate,
  };
});

describe('GroupStage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('должен отображать заголовок группового этапа', async () => {
    render(
      <BrowserRouter>
        <GroupStage />
      </BrowserRouter>
    );
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(screen.getByText('Групповой этап')).toBeDefined();
  });

  it('должен отображать кнопки для переключения между группами', async () => {
    render(
      <BrowserRouter>
        <GroupStage />
      </BrowserRouter>
    );
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(screen.getByText('Группа A')).toBeDefined();
    expect(screen.getByText('Группа B')).toBeDefined();
  });

  it('должен отображать таблицу с участниками группы', async () => {
    render(
      <BrowserRouter>
        <GroupStage />
      </BrowserRouter>
    );
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Используем getAllByText и проверяем, что есть хотя бы один элемент
    const ivanovElements = screen.getAllByText(/Иван.*Иванов/);
    const petrovElements = screen.getAllByText(/Петр.*Петров/);
    
    expect(ivanovElements.length).toBeGreaterThan(0);
    expect(petrovElements.length).toBeGreaterThan(0);
  });

  it('должен отображать кнопки для случайных результатов', async () => {
    render(
      <BrowserRouter>
        <GroupStage />
      </BrowserRouter>
    );
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Ищем кнопки по их уникальному тексту
    expect(screen.getByText('🎲 Случайные результаты (текущая группа)')).toBeDefined();
    expect(screen.getByText('🎲 Случайные результаты (все группы)')).toBeDefined();
  });

  it('должен переключаться между группами при нажатии на кнопку', async () => {
    const user = userEvent.setup();
    
    render(
      <BrowserRouter>
        <GroupStage />
      </BrowserRouter>
    );
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const groupBBtn = screen.getByText('Группа B');
    await user.click(groupBBtn);
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Проверяем, что появились игроки группы B
    const sergeevElements = screen.getAllByText(/Сергей.*Сергеев/);
    const alexeevElements = screen.getAllByText(/Алексей.*Алексеев/);
    
    expect(sergeevElements.length).toBeGreaterThan(0);
    expect(alexeevElements.length).toBeGreaterThan(0);
  });

  it('должен отображать подсказку с обозначениями таблицы', async () => {
    render(
      <BrowserRouter>
        <GroupStage />
      </BrowserRouter>
    );
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(screen.getByText(/И - игры/)).toBeDefined();
  });
});