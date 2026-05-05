import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Tournament } from '../types';
import { loadTournament, saveTournament } from '../utils/storage';
import { updateGroupStandings, assignToBrackets } from '../utils/tournamentLogic';
import './GroupStage.css';

const GroupStage: React.FC = () => {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<number>(0);
  const [scores, setScores] = useState<Record<string, { p1: string; p2: string }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) {
      navigate('/setup');
      return;
    }
    
    if (loaded.currentStage !== 'groups') {
      if (loaded.currentStage === 'playoff') {
        navigate('/draw');
      } else if (loaded.currentStage === 'finished') {
        navigate('/standings');
      }
      return;
    }
    
    setTournament(loaded);
    
    const currentGroup = loaded.groups[selectedGroup];
    if (currentGroup) {
      const savedScores: Record<string, { p1: string; p2: string }> = {};
      currentGroup.matches.forEach(match => {
        if (match.player1Score !== null && match.player2Score !== null) {
          savedScores[match.id] = {
            p1: match.player1Score.toString(),
            p2: match.player2Score.toString(),
          };
        }
      });
      setScores(savedScores);
    }
    setLoading(false);
  }, [navigate, selectedGroup]);

  const getPlayerName = (playerId: string) => {
    const player = tournament?.players.find(p => p.id === playerId);
    return player ? `${player.firstName} ${player.lastName}` : 'Unknown';
  };

  const handleScoreChange = (matchId: string, player: 'p1' | 'p2', value: string) => {
    setScores(prev => ({
      ...prev,
      [matchId]: {
        ...prev[matchId],
        [player]: value,
      },
    }));
  };

  const getRandomScore = () => {
    return Math.floor(Math.random() * 6);
  };

  const fillRandomScores = () => {
    if (!tournament) return;

    const currentGroup = tournament.groups[selectedGroup];
    const pendingMatches = currentGroup.matches.filter(m => m.player1Score === null);
    
    const newScores = { ...scores };
    
    pendingMatches.forEach(match => {
      const score1 = getRandomScore();
      const score2 = getRandomScore();
      
      newScores[match.id] = {
        p1: score1.toString(),
        p2: score2.toString(),
      };
    });
    
    setScores(newScores);
  };

  const fillAllGroupsRandomScores = () => {
    if (!tournament) return;

    const newScores = { ...scores };
    
    tournament.groups.forEach((group) => {
      group.matches.forEach(match => {
        if (match.player1Score === null) {
          const score1 = getRandomScore();
          const score2 = getRandomScore();
          
          newScores[match.id] = {
            p1: score1.toString(),
            p2: score2.toString(),
          };
        }
      });
    });
    
    setScores(newScores);
  };

  const submitScores = () => {
    
    if (!tournament) return;

    // Обновляем все группы
    const updatedGroups = tournament.groups.map(group => {
      const updatedMatches = group.matches.map(match => {
        const scoreData = scores[match.id];
        if (!scoreData) return match;
        
        const p1Score = parseFloat(scoreData.p1);
        const p2Score = parseFloat(scoreData.p2);
        
        if (isNaN(p1Score) || isNaN(p2Score)) return match;
        
        return {
          ...match,
          player1Score: p1Score,
          player2Score: p2Score,
          isCompleted: true,
        };
      });
      
      return { ...group, matches: updatedMatches };
    });

    // Обновляем статистику всех игроков и СОХРАНЯЕМ её
    let updatedPlayers = [...tournament.players];
    
    updatedGroups.forEach(group => {
      const standings = updateGroupStandings(group);
      updatedPlayers = updatedPlayers.map(player => {
        const standing = standings.find(s => s.player.id === player.id);
        if (standing) {
          return {
            ...player,
            groupPoints: standing.points,
            groupWins: standing.wins,
            groupDraws: standing.draws,
            groupLosses: standing.losses,
            goalsScored: standing.goalsScored,
            goalsConceded: standing.goalsConceded,
            groupRank: standings.findIndex(s => s.player.id === player.id) + 1,
          };
        }
        return player;
      });
    });

    const allCompleted = updatedGroups.every(g => 
      g.matches.every(m => m.player1Score !== null && m.player2Score !== null)
    );

    let updatedTournament = {
      ...tournament,
      players: updatedPlayers,
      groups: updatedGroups,
    };

if (allCompleted && tournament.currentStage === 'groups') {
  // Сначала обновляем статистику всех игроков
  let finalPlayers = [...updatedPlayers];
  
  updatedGroups.forEach(group => {
    const standings = updateGroupStandings(group);
    finalPlayers = finalPlayers.map(player => {
      const standing = standings.find(s => s.player.id === player.id);
      if (standing) {
        return {
          ...player,
          groupPoints: standing.points,
          groupWins: standing.wins,
          groupDraws: standing.draws,
          groupLosses: standing.losses,
          goalsScored: standing.goalsScored,
          goalsConceded: standing.goalsConceded,
          groupRank: standings.findIndex(s => s.player.id === player.id) + 1,
        };
      }
      return player;
    });
  });
  
  // Распределяем по сеткам (сохраняя всю статистику)
  const playersWithBrackets = assignToBrackets(updatedGroups, tournament.spotsPerBracket);
  
  updatedTournament = {
    ...updatedTournament,
    players: playersWithBrackets,
    playoffMatches: [],
    currentStage: 'playoff',
    currentPlayoffRound: 1,
  };
}

    saveTournament(updatedTournament);
    setTournament(updatedTournament);
    
    if (allCompleted) {
      navigate('/draw');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Загрузка...</div>
      </div>
    );
  }

  if (!tournament) {
    return <div className="loading-container">Турнир не найден</div>;
  }

  const currentGroup = tournament.groups[selectedGroup];
  if (!currentGroup) {
    return <div className="loading-container">Группа не найдена</div>;
  }

  const pendingMatches = currentGroup.matches.filter(m => m.player1Score === null);
  const isGroupComplete = currentGroup.matches.every(m => m.player1Score !== null);
  const standings = updateGroupStandings(currentGroup);

  return (
    <div className="group-stage-container">
      <div className="group-stage-card">
        <h2>Групповой этап</h2>
        
        <div className="group-selector">
          {tournament.groups.map((group, idx) => (
            <button
              key={idx}
              className={`group-btn ${selectedGroup === idx ? 'active' : ''}`}
              onClick={() => setSelectedGroup(idx)}
            >
              Группа {group.name}
            </button>
          ))}
        </div>
        
        <div className="group-content">
          <div className="standings-section">
            <h3>Группа {currentGroup.name} - Турнирная таблица</h3>
            <table className="standings-table">
              <thead>
                <tr>
                  <th>Место</th>
                  <th>Игрок</th>
                  <th>И</th>
                  <th>В</th>
                  <th>Н</th>
                  <th>П</th>
                  <th>З</th>
                  <th>П</th>
                  <th>±</th>
                  <th>О</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((standing, idx) => {
                  const totalSpots = tournament.spotsPerBracket.reduce((a, b) => a + b, 0);
                  const isQualified = idx < totalSpots;
                  return (
                    <tr key={standing.player.id} className={isQualified ? 'qualified' : ''}>
                      <td>{idx + 1}</td>
                      <td>{standing.player.firstName} {standing.player.lastName}</td>
                      <td>{standing.matchesPlayed}</td>
                      <td>{standing.wins}</td>
                      <td>{standing.draws}</td>
                      <td>{standing.losses}</td>
                      <td>{standing.goalsScored || 0}</td>
                      <td>{standing.goalsConceded || 0}</td>
                      <td>{standing.goalDifference || 0}</td>
                      <td><strong>{standing.points || 0}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="table-hint">
              ℹ️ И - игры, В - победы, Н - ничьи, П - поражения, З - забито, П - пропущено, ± - разница, О - очки
            </div>
            <div className="qualification-note">
              🎯 В плей-офф попадают: 
              {tournament.spotsPerBracket.map((spots, idx) => {
                if (idx === 0) return ` ${spots} в верхнюю сетку`;
                if (idx === 1) return `, ${spots} во вторую сетку`;
                return `, ${spots} в ${idx + 1}-ю сетку`;
              })}
            </div>
          </div>
          
          {!isGroupComplete && (
            <div className="matches-section">
              <div className="random-buttons">
                <button onClick={fillRandomScores} className="btn-random">
                  🎲 Случайные результаты (текущая группа)
                </button>
                <button onClick={fillAllGroupsRandomScores} className="btn-random">
                  🎲 Случайные результаты (все группы)
                </button>
                <button onClick={submitScores} className="btn-primary save-btn">
                  💾 Сохранить результаты
                </button>
              </div>
              
              <h3>Оставшиеся матчи</h3>
              {pendingMatches.map(match => (
                <div key={match.id} className="match-card">
                  <div className="match-players">
                    <div className="player-info">
                      <strong>{getPlayerName(match.player1Id)}</strong>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="99"
                        placeholder="Счет"
                        value={scores[match.id]?.p1 || ''}
                        onChange={(e) => handleScoreChange(match.id, 'p1', e.target.value)}
                        className="score-input"
                      />
                    </div>
                    <span className="vs">VS</span>
                    <div className="player-info">
                      <strong>{getPlayerName(match.player2Id)}</strong>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="99"
                      placeholder="Счет"
                      value={scores[match.id]?.p1 ?? ''}
                      onChange={(e) => handleScoreChange(match.id, 'p1', e.target.value)}
                      className="score-input"
                    />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {isGroupComplete && (
            <div className="complete-message">
              ✓ Группа {currentGroup.name} завершена!
              {selectedGroup < tournament.groups.length - 1 && (
                <p>Перейдите к следующей группе</p>
              )}
              {selectedGroup === tournament.groups.length - 1 && (
                <button onClick={() => navigate('/draw')} className="btn-primary">
                  Перейти к жеребьевке →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupStage;