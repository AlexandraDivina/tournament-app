import type { Player, Group, Match, GroupStanding, Tournament } from '../types';

// Распределение игроков по группам на основе рейтинга (сбалансированно)
export const assignPlayersToGroups = (players: Player[], numGroups: number): Player[] => {
  const sorted = [...players].sort((a, b) => b.rating - a.rating);
  const grouped: Player[] = [];
  
  sorted.forEach((player, index) => {
    const groupId = index % numGroups;
    grouped.push({ 
      ...player, 
      groupId, 
      groupPoints: 0, 
      groupWins: 0, 
      groupDraws: 0, 
      groupLosses: 0, 
      goalsScored: 0, 
      goalsConceded: 0, 
      groupRank: 0,
      playoffStatus: 'active',
      bracketLevel: 0,
    });
  });
  
  return grouped;
};

// Генерация матчей группового этапа (круговая система)
export const generateGroupMatches = (players: Player[], groupId: number): Match[] => {
  const groupPlayers = players.filter(p => p.groupId === groupId);
  const matches: Match[] = [];
  
  for (let i = 0; i < groupPlayers.length; i++) {
    for (let j = i + 1; j < groupPlayers.length; j++) {
      matches.push({
        id: `group-${groupId}-${i}-${j}`,
        stage: 'group',
        round: matches.length + 1,
        groupId,
        player1Id: groupPlayers[i].id,
        player2Id: groupPlayers[j].id,
        player1Score: null,
        player2Score: null,
        isCompleted: false,
      });
    }
  }
  
  return matches;
};

// Обновление статистики группы
export const updateGroupStandings = (group: Group): GroupStanding[] => {
  const standings: GroupStanding[] = group.players.map(player => {
    const playerMatches = group.matches.filter(m => 
      m.player1Id === player.id || m.player2Id === player.id
    );
    
    let wins = 0, draws = 0, losses = 0;
    let goalsScored = 0, goalsConceded = 0;
    
    playerMatches.forEach(match => {
      if (match.player1Score !== null && match.player2Score !== null) {
        const isPlayer1 = match.player1Id === player.id;
        const playerScore = isPlayer1 ? match.player1Score : match.player2Score;
        const opponentScore = isPlayer1 ? match.player2Score : match.player1Score;
        
        goalsScored += playerScore;
        goalsConceded += opponentScore;
        
        if (playerScore > opponentScore) wins++;
        else if (playerScore < opponentScore) losses++;
        else draws++;
      }
    });
    
    return {
      player,
      matchesPlayed: playerMatches.length,
      wins,
      draws,
      losses,
      goalsScored,
      goalsConceded,
      goalDifference: goalsScored - goalsConceded,
      points: wins * 3 + draws,
    };
  });
  
  // Сортировка: очки > разница голов > забитые голы > рейтинг
  standings.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
    if (a.goalsScored !== b.goalsScored) return b.goalsScored - a.goalsScored;
    return b.player.rating - a.player.rating;
  });
  
  return standings;
};

// Распределение игроков по сеткам на основе мест в группах
export const assignToBrackets = (
  groups: Group[], 
  spotsPerBracket: number[]
): Player[] => {
  const allPlayers: Player[] = [];
  
  groups.forEach(group => {
    const standings = updateGroupStandings(group);
    
    standings.forEach((standing, index) => {
      // Сохраняем ВСЕ данные игрока, включая групповую статистику
      const player = { ...standing.player };
      
      // Определяем уровень сетки
      let cumulativeSpots = 0;
      let bracketLevel = 0;
      
      for (let i = 0; i < spotsPerBracket.length; i++) {
        if (index < cumulativeSpots + spotsPerBracket[i]) {
          bracketLevel = i;
          break;
        }
        cumulativeSpots += spotsPerBracket[i];
      }
      
      player.bracketLevel = bracketLevel;
      // Сохраняем групповую статистику
      player.groupPoints = standing.points;
      player.groupWins = standing.wins;
      player.groupDraws = standing.draws;
      player.groupLosses = standing.losses;
      player.goalsScored = standing.goalsScored;
      player.goalsConceded = standing.goalsConceded;
      player.groupRank = index + 1;
      
      allPlayers.push(player);
    });
  });
  
  return allPlayers;
};

// Генерация плей-офф сетки
export const generatePlayoffBracket = (
  players: Player[], 
  bracketLevel: number
): Match[] => {
  const bracketPlayers = players.filter(p => p.bracketLevel === bracketLevel && p.playoffStatus === 'active');
  
  if (bracketPlayers.length === 0) return [];
  if (bracketPlayers.length === 1) return [];
  
  // Сортируем по рейтингу для seeding
  const sorted = [...bracketPlayers].sort((a, b) => b.rating - a.rating);
  const matches: Match[] = [];
  
  // Создаем пары для первого раунда
  for (let i = 0; i < Math.floor(sorted.length / 2); i++) {
    matches.push({
      id: `bracket-${bracketLevel}-1-${i}`,
      stage: 'playoff',
      round: 1,
      player1Id: sorted[i].id,
      player2Id: sorted[sorted.length - 1 - i].id,
      player1Score: null,
      player2Score: null,
      bracketLevel: bracketLevel,
      isCompleted: false,
    });
  }
  
  return matches;
};

// Обновление плей-офф и определение победителей
export const updatePlayoffResults = (
  matches: Match[],
  players: Player[]
): { updatedMatches: Match[]; updatedPlayers: Player[] } => {
  const updatedMatches = [...matches];
  const updatedPlayers = [...players];
  
  const completedMatches = updatedMatches.filter(m => 
    m.player1Score !== null && m.player2Score !== null && !m.winnerId
  );
  
  completedMatches.forEach(match => {
    let winnerId: string;
    
    if (match.player2Id === '' || match.player2Id === null) {
      // Автоматический проход (bye)
      winnerId = match.player1Id;
    } else if (match.player1Score! > match.player2Score!) {
      winnerId = match.player1Id;
    } else {
      winnerId = match.player2Id;
    }
    
    match.winnerId = winnerId;
    match.isCompleted = true;
    
    // Обновляем статус проигравшего (только если есть реальный проигравший)
    const loserId = winnerId === match.player1Id ? match.player2Id : match.player1Id;
    if (loserId && loserId !== '') {
      const loser = updatedPlayers.find(p => p.id === loserId);
      if (loser && loser.playoffStatus !== 'winner') {
        loser.playoffStatus = 'eliminated';
      }
    }
    
    // Обновляем статус победителя
    const winner = updatedPlayers.find(p => p.id === winnerId);
    if (winner) {
      // Если это финальный матч верхней сетки
      const remainingMatches = updatedMatches.filter(m => 
        m.bracketLevel === 0 && !m.winnerId && m.id !== match.id
      );
      
      if (match.bracketLevel === 0 && remainingMatches.length === 0) {
        winner.playoffStatus = 'winner';
      } else {
        if (winner.playoffStatus !== 'winner') {
          winner.playoffStatus = 'active';
        }
      }
    }
  });
  
  return { updatedMatches, updatedPlayers };
};
// Получение следующего раунда матчей
export const getNextPlayoffRound = (matches: Match[], currentRound: number): Match[] => {
  const currentRoundMatches = matches.filter(m => m.round === currentRound);
  const nextRoundMatches: Match[] = [];
  
  // Группируем победителей по уровням сеток
  const winnersByBracket: { [key: number]: string[] } = {};
  
  currentRoundMatches.forEach(match => {
    if (match.winnerId && match.bracketLevel !== undefined) {
      if (!winnersByBracket[match.bracketLevel]) {
        winnersByBracket[match.bracketLevel] = [];
      }
      winnersByBracket[match.bracketLevel].push(match.winnerId);
    }
  });
  
  // Для каждой сетки создаем следующий раунд
  Object.entries(winnersByBracket).forEach(([level, winners]) => {
    if (winners.length === 1) {
      // Если остался один победитель - он чемпион этой сетки
      // const champion = winners[0];
      // const championPlayer = matches.find(m => m.winnerId === champion)?.winnerId;
      // Не создаем следующий раунд
    } else if (winners.length >= 2) {
      // Создаем пары для следующего раунда
      for (let i = 0; i < Math.floor(winners.length / 2); i++) {
        nextRoundMatches.push({
          id: `playoff-${currentRound + 1}-${level}-${i}`,
          stage: 'playoff',
          round: currentRound + 1,
          player1Id: winners[i],
          player2Id: winners[winners.length - 1 - i],
          player1Score: null,
          player2Score: null,
          bracketLevel: parseInt(level),
          isCompleted: false,
        });
      }
    }
  });
  
  return nextRoundMatches;
};

// Жеребьевка перед туром
export const performDraw = (tournament: Tournament): Match[] => {
  const activePlayers = tournament.players.filter(p => p.playoffStatus === 'active');
  
  // Группируем по сеткам
  const playersByBracket: { [key: number]: Player[] } = {};
  activePlayers.forEach(player => {
    const level = player.bracketLevel ?? 0;
    if (!playersByBracket[level]) playersByBracket[level] = [];
    playersByBracket[level].push(player);
  });
  
  const newMatches: Match[] = [];
  
  // Для каждой сетки проводим жеребьевку
  Object.entries(playersByBracket).forEach(([level, players]) => {
    // Перемешиваем участников (жеребьевка)
    const shuffled = [...players];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    // Создаем пары
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        newMatches.push({
          id: `draw-${tournament.currentPlayoffRound}-${level}-${i}`,
          stage: 'playoff',
          round: tournament.currentPlayoffRound,
          player1Id: shuffled[i].id,
          player2Id: shuffled[i + 1].id,
          player1Score: null,
          player2Score: null,
          bracketLevel: parseInt(level),
          isCompleted: false,
        });
      } else {
        // Если нечетное количество - автоматический проход
        newMatches.push({
          id: `draw-${tournament.currentPlayoffRound}-${level}-bye`,
          stage: 'playoff',
          round: tournament.currentPlayoffRound,
          player1Id: shuffled[i].id,
          player2Id: '',
          player1Score: null,
          player2Score: null,
          bracketLevel: parseInt(level),
          isCompleted: true,
          winnerId: shuffled[i].id,
        });
      }
    }
  });
  
  return newMatches;
};

// Генерация следующего раунда после завершения текущего
export const generateNextRoundMatches = (
  tournament: Tournament,
  completedMatches: Match[]
): Match[] => {
  const winnersByBracket: { [key: number]: string[] } = {};
  
  completedMatches.forEach(match => {
    if (match.winnerId && match.bracketLevel !== undefined) {
      if (!winnersByBracket[match.bracketLevel]) {
        winnersByBracket[match.bracketLevel] = [];
      }
      winnersByBracket[match.bracketLevel].push(match.winnerId);
    }
  });
  
  const nextMatches: Match[] = [];
  
  Object.entries(winnersByBracket).forEach(([level, winners]) => {
    if (winners.length >= 2) {
      for (let i = 0; i < winners.length; i += 2) {
        if (i + 1 < winners.length) {
          nextMatches.push({
            id: `next-${tournament.currentPlayoffRound + 1}-${level}-${i}`,
            stage: 'playoff',
            round: tournament.currentPlayoffRound + 1,
            player1Id: winners[i],
            player2Id: winners[i + 1],
            player1Score: null,
            player2Score: null,
            bracketLevel: parseInt(level),
            isCompleted: false,
          });
        } else {
          // Автоматический проход
          nextMatches.push({
            id: `next-${tournament.currentPlayoffRound + 1}-${level}-bye`,
            stage: 'playoff',
            round: tournament.currentPlayoffRound + 1,
            player1Id: winners[i],
            player2Id: '',
            player1Score: null,
            player2Score: null,
            bracketLevel: parseInt(level),
            isCompleted: true,
            winnerId: winners[i],
          });
        }
      }
    }
  });
  
  return nextMatches;
};