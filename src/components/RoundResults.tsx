import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Tournament, RoundResult } from '../types';
import { loadTournament } from '../utils/storage';
import './RoundResults.css';

const RoundResults: React.FC = () => {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [selectedRound, setSelectedRound] = useState<number>(1);
  const [stage, setStage] = useState<'group' | 'playoff'>('group');

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) {
      navigate('/setup');
      return;
    }
    setTournament(loaded);
  }, [navigate]);

  const getPlayerName = (playerId: string) => {
    const player = tournament?.players.find(p => p.id === playerId);
    return player ? `${player.firstName} ${player.lastName}` : 'Unknown';
  };

  const getRoundResults = (): RoundResult[] => {
    if (!tournament) return [];
    
    const results: RoundResult[] = [];
    
    // Групповые туры
    tournament.groups.forEach(group => {
      const roundMatches: { [key: number]: any[] } = {};
      group.matches.forEach(match => {
        if (!roundMatches[match.round]) roundMatches[match.round] = [];
        roundMatches[match.round].push(match);
      });
      
      Object.entries(roundMatches).forEach(([round, matches]) => {
        results.push({
          round: parseInt(round),
          stage: 'group',
          matches,
          completedAt: Date.now(),
        });
      });
    });
    
    // Плей-офф туры
    const playoffByRound: { [key: number]: any[] } = {};
    tournament.playoffMatches.forEach(match => {
      if (!playoffByRound[match.round]) playoffByRound[match.round] = [];
      playoffByRound[match.round].push(match);
    });
    
    Object.entries(playoffByRound).forEach(([round, matches]) => {
      results.push({
        round: parseInt(round),
        stage: 'playoff',
        matches,
        completedAt: Date.now(),
      });
    });
    
    return results.sort((a, b) => a.round - b.round);
  };

  if (!tournament) return <div>Loading...</div>;

  const results = getRoundResults();
  const currentResults = results.filter(r => 
    r.stage === stage && r.round === selectedRound
  );

  return (
    <div className="results-container">
      <div className="results-card">
        <h2>Результаты туров</h2>
        
        <div className="stage-selector">
          <button 
            className={`stage-btn ${stage === 'group' ? 'active' : ''}`}
            onClick={() => setStage('group')}
          >
            Групповой этап
          </button>
          <button 
            className={`stage-btn ${stage === 'playoff' ? 'active' : ''}`}
            onClick={() => setStage('playoff')}
          >
            Плей-офф
          </button>
        </div>
        
        <div className="round-selector">
          {Array.from(new Set(results.filter(r => r.stage === stage).map(r => r.round))).map(round => (
            <button
              key={round}
              className={`round-btn ${selectedRound === round ? 'active' : ''}`}
              onClick={() => setSelectedRound(round)}
            >
              {stage === 'group' ? `Тур ${round}` : `Раунд ${round}`}
            </button>
          ))}
        </div>
        
        <div className="results-list">
          {currentResults.length > 0 ? (
            currentResults.flatMap(result => 
              result.matches.map(match => (
                <div key={match.id} className="result-card">
                  <div className="match-result">
                    <div className="player">
                      <strong>{getPlayerName(match.player1Id)}</strong>
                      <span className="score">{match.player1Score !== null ? match.player1Score : '?'}</span>
                    </div>
                    <span className="vs">VS</span>
                    <div className="player">
                      <span className="score">{match.player2Score !== null ? match.player2Score : '?'}</span>
                      <strong>{getPlayerName(match.player2Id)}</strong>
                    </div>
                  </div>
                  {match.winnerId && (
                    <div className="winner">
                      Победитель: {getPlayerName(match.winnerId)}
                    </div>
                  )}
                  {match.bracketLevel !== undefined && (
                    <div className="bracket-info">
                      {match.bracketLevel === 0 ? '🏆 Верхняя сетка' : 
                       match.bracketLevel === 1 ? '🥈 Вторая сетка' : 
                       `🥉 ${match.bracketLevel + 1}-я сетка`}
                    </div>
                  )}
                </div>
              ))
            )
          ) : (
            <div className="no-results">
              Нет результатов для этого тура
            </div>
          )}
        </div>
        
        <button onClick={() => navigate('/standings')} className="btn-secondary">
          К итоговой таблице
        </button>
      </div>
    </div>
  );
};

export default RoundResults;