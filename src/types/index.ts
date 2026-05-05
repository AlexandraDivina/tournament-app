export interface Group {
  id: number;
  name: string;
  players: Player[];
  matches: Match[];
  completed: boolean;
  currentRound: number; // уже есть, это хорошо
}

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  rating: number;
  groupId: number;
  groupPoints: number;
  groupWins: number;
  groupDraws: number;
  groupLosses: number;
  goalsScored: number;
  goalsConceded: number;
  groupRank: number;
  playoffStatus: 'active' | 'eliminated' | 'winner';
  bracketLevel: number; // используем bracketLevel вместо bracketType
  bracketPosition?: number;
}

export interface Match {
  id: string;
  stage: 'group' | 'playoff';
  round: number;
  groupId?: number;
  player1Id: string;
  player2Id: string;
  player1Score: number | null;
  player2Score: number | null;
  winnerId?: string;
  nextMatchId?: string;
  bracketLevel?: number;
  isCompleted: boolean;
}

export interface GroupStanding {
  player: Player;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  goalsConceded: number;
  goalDifference: number;
  points: number;
}

export interface RoundResult {
  round: number;
  stage: 'group' | 'playoff';
  matches: Match[];
  completedAt: number;
}

export interface Tournament {
  id: string;
  name: string;
  totalParticipants: number;
  numGroups: number;
  playersPerGroup: number;
  spotsPerBracket: number[];  // массив, сколько мест в каждой сетке
  currentStage: 'setup' | 'groups' | 'playoff' | 'finished';
  currentGroupRound: number;
  currentPlayoffRound: number;
  groups: Group[];
  playoffMatches: Match[];
  players: Player[];
  roundResults: RoundResult[];
  createdAt: number;
}

export interface TournamentSetupData {
  name: string;
  totalParticipants: number;
  numGroups: number;
  bracketsCount: number;
  spotsPerBracket: number[];
}