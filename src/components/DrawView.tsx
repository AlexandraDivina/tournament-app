import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Tournament, Match } from '../types';
import { loadTournament, saveTournament } from '../utils/storage';
import { performDraw } from '../utils/tournamentLogic';
import './DrawView.css';

const DrawView: React.FC = () => {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [drawResult, setDrawResult] = useState<Match[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) {
      navigate('/setup');
      return;
    }
    
    if (loaded.currentStage !== 'playoff') {
      navigate('/groups');
      return;
    }
    
    setTournament(loaded);
    setShowResult(false);
    setDrawResult([]);
  }, [navigate]);

  const getPlayerName = (playerId: string) => {
    if (!playerId || playerId === '') return '—';
    const player = tournament?.players.find(p => p.id === playerId);
    return player ? `${player.firstName} ${player.lastName}` : '—';
  };

  const handleDraw = () => {
    if (!tournament) return;
    
    setIsDrawing(true);
    
    setTimeout(() => {
      const newMatches = performDraw(tournament);
      // Фильтруем матчи с BYE - не показываем их в результатах жеребьевки
      const validMatches = newMatches.filter(m => m.player1Id && m.player2Id && m.player1Id !== '' && m.player2Id !== '');
      setDrawResult(validMatches);
      setShowResult(true);
      
      // Сохраняем ВСЕ матчи (включая BYE) для корректной работы плей-офф
      const updatedTournament = {
        ...tournament,
        playoffMatches: [...tournament.playoffMatches, ...newMatches],
      };
      saveTournament(updatedTournament);
      setIsDrawing(false);
    }, 500);
  };

  const handleStartRound = () => {
    if (!tournament || drawResult.length === 0) return;
    navigate('/playoff');
  };

  const resetDraw = () => {
    setShowResult(false);
    setDrawResult([]);
    
    if (tournament) {
      const filteredMatches = tournament.playoffMatches.filter(
        m => m.round !== tournament.currentPlayoffRound
      );
      const updatedTournament = {
        ...tournament,
        playoffMatches: filteredMatches,
      };
      saveTournament(updatedTournament);
      setTournament(updatedTournament);
    }
  };

  if (!tournament) return <div>Загрузка...</div>;

  const activePlayers = tournament.players.filter(p => p.playoffStatus === 'active');

  return (
    <div className="draw-container">
      <div className="draw-card">
        <h2>Жеребьевка - Раунд {tournament.currentPlayoffRound}</h2>
        
        {!showResult ? (
          <div className="draw-area">
            <div className="draw-info">
              <h3>Участники жеребьевки ({activePlayers.length})</h3>
              <div className="players-pool">
                {activePlayers
                  .sort((a, b) => b.rating - a.rating)
                  .map(player => (
                    <div key={player.id} className="draw-player">
                      <span>{player.firstName} {player.lastName}</span>
                      <span className="rating">({player.rating})</span>
                      <span className="bracket-level">
                        {player.bracketLevel === 0 ? 'Верхняя сетка' : 
                         player.bracketLevel === 1 ? 'Вторая сетка' : 
                         player.bracketLevel === 2 ? 'Третья сетка' :
                         `${player.bracketLevel + 1}-я сетка`}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
            
            <button 
              onClick={handleDraw} 
              className="btn-draw"
              disabled={isDrawing}
            >
              {isDrawing ? 'Проводится жеребьевка...' : 'Начать жеребьевку'}
            </button>
          </div>
        ) : (
          <div className="draw-result">
            <h3>Результаты жеребьевки</h3>
            <div className="matches-list">
              {drawResult.map((match, idx) => (
                <div key={match.id} className="draw-match">
                  <div className="match-number">Матч {idx + 1}</div>
                  <div className="match-pair">
                    <span className="player">{getPlayerName(match.player1Id)}</span>
                    <span className="vs">VS</span>
                    <span className="player">{getPlayerName(match.player2Id)}</span>
                  </div>
                  <div className="bracket-label">
                    {match.bracketLevel === 0 ? 'Верхняя сетка' : 
                     match.bracketLevel === 1 ? 'Вторая сетка' : 
                     match.bracketLevel === 2 ? 'Третья сетка' :
                     `${match.bracketLevel! + 1}-я сетка`}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="result-buttons">
              <button onClick={resetDraw} className="btn-secondary">
                Провести заново
              </button>
              <button onClick={handleStartRound} className="btn-primary">
                Начать раунд
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DrawView;