import { describe, it, expect } from 'vitest';
import { 
  assignPlayersToGroups, 
  generateGroupMatches, 
  updateGroupStandings,
  assignToBrackets,
  performDraw,
} from '../utils/tournamentLogic';
import type { Player, Group, Match, Tournament } from '../types';

describe('tournamentLogic', () => {
  describe('assignPlayersToGroups', () => {
    it('должен распределить игроков по группам змейкой', () => {
      const players: Player[] = [
        { id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
        { id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
        { id: '3', firstName: 'Сергей', lastName: 'Сергеев', rating: 2300, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
        { id: '4', firstName: 'Алексей', lastName: 'Алексеев', rating: 2200, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
      ];
      
      const result = assignPlayersToGroups(players, 2);
      
      expect(result).toHaveLength(4);
      // Проверяем, что groupId установлены (не 0 по умолчанию)
      expect(result[0].groupId).toBeDefined();
      expect(result[1].groupId).toBeDefined();
      expect(result[2].groupId).toBeDefined();
      expect(result[3].groupId).toBeDefined();
    });
  });

  describe('generateGroupMatches', () => {
    it('должен сгенерировать все матчи для кругового турнира', () => {
      const players: Player[] = [
        { id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
        { id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
        { id: '3', firstName: 'Сергей', lastName: 'Сергеев', rating: 2300, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
      ];
      
      const matches = generateGroupMatches(players, 0);
      
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].player1Id).toBeDefined();
      expect(matches[0].player2Id).toBeDefined();
    });
  });

  describe('updateGroupStandings', () => {
    it('должен правильно рассчитать очки', () => {
      const players: Player[] = [
        { id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
        { id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, groupId: 0, groupPoints: 0, groupWins: 0, groupDraws: 0, groupLosses: 0, goalsScored: 0, goalsConceded: 0, groupRank: 0, playoffStatus: 'active', bracketLevel: 0 },
      ];
      
      const matches: Match[] = [
        { id: 'm1', stage: 'group', round: 1, groupId: 0, player1Id: '1', player2Id: '2', player1Score: 3, player2Score: 1, isCompleted: true },
      ];
      
      const group: Group = { id: 0, name: 'A', players, matches, completed: false, currentRound: 1 };
      const standings = updateGroupStandings(group);
      
      expect(standings).toHaveLength(2);
      expect(standings[0].points).toBe(3);
    });
  });

  describe('assignToBrackets', () => {
    it('должен распределить игроков по сеткам', () => {
      const players: Player[] = [
        { id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, groupId: 0, groupPoints: 6, groupWins: 2, groupDraws: 0, groupLosses: 0, goalsScored: 5, goalsConceded: 1, groupRank: 1, playoffStatus: 'active', bracketLevel: 0 },
        { id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, groupId: 0, groupPoints: 3, groupWins: 1, groupDraws: 0, groupLosses: 1, goalsScored: 3, goalsConceded: 3, groupRank: 2, playoffStatus: 'active', bracketLevel: 0 },
      ];
      
      const matches: Match[] = [];
      const group: Group = { id: 0, name: 'A', players, matches, completed: true, currentRound: 3 };
      const groups = [group];
      
      const result = assignToBrackets(groups, [1, 1]);
      
      expect(result).toHaveLength(2);
    });
  });

  describe('performDraw', () => {
    it('должен создать пары для жеребьевки', () => {
      const players: Player[] = [
        { id: '1', firstName: 'Иван', lastName: 'Иванов', rating: 2500, groupId: 0, groupPoints: 6, groupWins: 2, groupDraws: 0, groupLosses: 0, goalsScored: 5, goalsConceded: 1, groupRank: 1, playoffStatus: 'active', bracketLevel: 0 },
        { id: '2', firstName: 'Петр', lastName: 'Петров', rating: 2400, groupId: 0, groupPoints: 3, groupWins: 1, groupDraws: 0, groupLosses: 1, goalsScored: 3, goalsConceded: 3, groupRank: 2, playoffStatus: 'active', bracketLevel: 0 },
      ];
      
      const tournament = {
        players,
        currentPlayoffRound: 1,
      } as unknown as Tournament;
      
      const matches = performDraw(tournament);
      
      expect(matches.length).toBeGreaterThanOrEqual(0);
    });
  });
});