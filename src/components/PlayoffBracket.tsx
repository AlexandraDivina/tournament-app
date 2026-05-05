import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Tournament, Match } from '../types';
import { loadTournament, saveTournament } from '../utils/storage';
import { updatePlayoffResults, getNextPlayoffRound } from '../utils/tournamentLogic';
import './PlayoffBracket.css';

const PlayoffBracket: React.FC = () => {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [scores, setScores] = useState<Record<string, { p1: string; p2: string }>>({});

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) {
      navigate('/setup');
      return;
    }
    
    if (loaded.currentStage === 'playoff') {
      setTournament(loaded);
    } else if (loaded.currentStage === 'groups') {
      navigate('/groups');
    } else if (loaded.currentStage === 'finished') {
      navigate('/standings');
    } else {
      navigate('/setup');
    }
  }, [navigate]);

const getPlayerName = (playerId: string) => {
  if (!playerId || playerId === '') return '—';
  const player = tournament?.players.find(p => p.id === playerId);
  return player ? `${player.firstName} ${player.lastName}` : '—';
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

  const fillRandomScores = () => {
    if (!tournament) return;
    
    const currentRoundMatches = tournament.playoffMatches.filter(m => m.round === tournament.currentPlayoffRound && !m.isCompleted);
    const newScores = { ...scores };
    
    currentRoundMatches.forEach(match => {
      const score1 = Math.floor(Math.random() * 6);
      const score2 = Math.floor(Math.random() * 6);
      
      newScores[match.id] = {
        p1: score1.toString(),
        p2: score2.toString(),
      };
    });
    
    setScores(newScores);
  };

  const submitScores = () => {
    if (!tournament) return;

    const currentRoundMatches = tournament.playoffMatches.filter(m => m.round === tournament.currentPlayoffRound && !m.isCompleted);
    
    const updatedMatches = currentRoundMatches.map(match => {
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

    const allMatches = tournament.playoffMatches.map(m => {
      const updated = updatedMatches.find(um => um.id === m.id);
      return updated || m;
    });

    const { updatedMatches: processedMatches, updatedPlayers } = updatePlayoffResults(
      allMatches,
      tournament.players
    );

    const nextRoundMatches = getNextPlayoffRound(processedMatches, tournament.currentPlayoffRound);
    
    const allPlayoffMatches = [...processedMatches, ...nextRoundMatches];
    
    const isFinished = nextRoundMatches.length === 0 && 
      processedMatches.filter(m => m.round === tournament.currentPlayoffRound).every(m => m.isCompleted);
    
    const updatedTournament = {
      ...tournament,
      players: updatedPlayers,
      playoffMatches: allPlayoffMatches,
      currentPlayoffRound: isFinished ? tournament.currentPlayoffRound : tournament.currentPlayoffRound + 1,
      currentStage: isFinished ? 'finished' as const : 'playoff' as const,
    };
    
    saveTournament(updatedTournament);
    setTournament(updatedTournament);
    setScores({});
    
    if (isFinished) {
      navigate('/standings');
    }
  };

  if (!tournament) return <div>Loading...</div>;

  const currentRoundMatches = tournament.playoffMatches.filter(m => m.round === tournament.currentPlayoffRound && !m.isCompleted);
  const isTournamentFinished = tournament.currentStage === 'finished';
  
  // Группируем матчи по уровням сеток (динамически, для любого количества)
  const matchesByBracket: { [key: number]: Match[] } = {};
  currentRoundMatches.forEach(match => {
    const level = match.bracketLevel ?? 0;
    if (!matchesByBracket[level]) {
      matchesByBracket[level] = [];
    }
    matchesByBracket[level].push(match);
  });

  // Названия для сеток
  const getBracketName = (level: number): string => {
    if (level === 0) return '🏆 Верхняя сетка';
    if (level === 1) return '🥈 Вторая сетка';
    if (level === 2) return '🥉 Третья сетка';
    if (level === 3) return '🎯 Четвертая сетка';
    return `${level + 1}-я сетка`;
  };

  if (isTournamentFinished) {
    const champion = tournament.players.find(p => p.playoffStatus === 'winner');
    return (
      <div className="playoff-container">
        <div className="playoff-card">
          <h2>🏆 Турнир завершен! 🏆</h2>
          {champion && (
            <div className="champion-info">
              <h3>Чемпион</h3>
              <div className="champion-name">{champion.firstName} {champion.lastName}</div>
            </div>
          )}
          <button onClick={() => navigate('/standings')} className="btn-primary">
            Итоговая таблица
          </button>
        </div>
      </div>
    );
  }

  const hasMatches = currentRoundMatches.length > 0;
  const bracketLevels = Object.keys(matchesByBracket).sort((a, b) => Number(a) - Number(b));

  return (
    <div className="playoff-container">
      <div className="playoff-card">
        <h2>Плей-офф - Раунд {tournament.currentPlayoffRound}</h2>
        
        {hasMatches && (
          <div className="random-button-container">
            <button onClick={fillRandomScores} className="btn-random">
              🎲 Случайные результаты
            </button>
          </div>
        )}
        
        <div className="brackets-container">
          {bracketLevels.map(level => (
            <div key={level} className={`bracket-section bracket-level-${level}`}>
              <h3>{getBracketName(Number(level))}</h3>
              {matchesByBracket[Number(level)].map(match => (
                <div key={match.id} className="match-card">
                  <div className="match-players">
                    <div className="player-info">
                      <strong>{getPlayerName(match.player1Id)}</strong>
                      <input
                        type="number"
                        step="1"
                        min="0"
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
                        placeholder="Счет"
                        value={scores[match.id]?.p2 || ''}
                        onChange={(e) => handleScoreChange(match.id, 'p2', e.target.value)}
                        className="score-input"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        
        {hasMatches && (
          <button onClick={submitScores} className="btn-primary">
            Завершить раунд
          </button>
        )}
        
        {!hasMatches && tournament.currentStage === 'playoff' && (
          <div className="complete-message">
            ✓ Все матчи раунда {tournament.currentPlayoffRound - 1} завершены!
            <button onClick={() => window.location.reload()} className="btn-primary">
              Продолжить
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayoffBracket;