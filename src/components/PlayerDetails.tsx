import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Tournament, Match } from '../types';
import { loadTournament } from '../utils/storage';
import './PlayerDetails.css';

const PlayerDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [player, setPlayer] = useState<any>(null);
  const [groupMatches, setGroupMatches] = useState<Match[]>([]);
  const [playoffMatches, setPlayoffMatches] = useState<Match[]>([]);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded || !id) {
      navigate('/setup');
      return;
    }
    
    const found = loaded.players.find(p => p.id === id);
    if (!found) {
      navigate('/standings');
      return;
    }
    
    setTournament(loaded);
    setPlayer(found);
    
    // Находим групповые матчи игрока
    const groupMatchesList = loaded.groups.flatMap(g => 
      g.matches.filter(m => m.player1Id === id || m.player2Id === id)
    );
    
    // Находим плей-офф матчи игрока
    const playoffMatchesList = loaded.playoffMatches.filter(
      m => m.player1Id === id || m.player2Id === id
    );
    
    setGroupMatches(groupMatchesList);
    setPlayoffMatches(playoffMatchesList);
  }, [id, navigate]);

  const getOpponentName = (match: Match, playerId: string) => {
    const opponentId = match.player1Id === playerId ? match.player2Id : match.player1Id;
    if (!opponentId || opponentId === '') return '—';
    const opponent = tournament?.players.find(p => p.id === opponentId);
    return opponent ? `${opponent.firstName} ${opponent.lastName}` : '—';
  };

  const getPlayerScore = (match: Match, playerId: string) => {
    if (match.player1Score === null || match.player2Score === null) return 'Не сыгран';
    const isPlayer1 = match.player1Id === playerId;
    const score = isPlayer1 ? match.player1Score : match.player2Score;
    const opponentScore = isPlayer1 ? match.player2Score : match.player1Score;
    const safeScore = (score !== null && score !== undefined && !isNaN(score)) ? score : 0;
    const safeOpponentScore = (opponentScore !== null && opponentScore !== undefined && !isNaN(opponentScore)) ? opponentScore : 0;
    return `${safeScore} - ${safeOpponentScore}`;
  };

  const getResult = (match: Match, playerId: string) => {
    if (match.player1Score === null || match.player2Score === null) return '-';
    const isPlayer1 = match.player1Id === playerId;
    const playerScore = isPlayer1 ? match.player1Score : match.player2Score;
    const opponentScore = isPlayer1 ? match.player2Score : match.player1Score;
    
    if (playerScore === null || opponentScore === null) return '-';
    if (playerScore > opponentScore) return 'Победа';
    if (playerScore < opponentScore) return 'Поражение';
    return 'Ничья';
  };

  if (!tournament || !player) return <div className="loading-container">Загрузка...</div>;

  return (
    <div className="player-details-container">
      <div className="player-details-card">
        <button onClick={() => navigate('/standings')} className="back-button">
          ← Назад к таблице
        </button>
        
        <div className="player-header">
          <h2>{player.firstName} {player.lastName}</h2>
          <div className="player-stats">
            <div className="stat">
              <span className="stat-label">Рейтинг:</span>
              <span className="stat-value">{player.rating || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Группа:</span>
              <span className="stat-value">{String.fromCharCode(65 + (player.groupId || 0))}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Очки в группе:</span>
              <span className="stat-value">{player.groupPoints || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Место в группе:</span>
              <span className="stat-value">#{player.groupRank || '-'}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Сетка:</span>
              <span className="stat-value">
                {player.bracketLevel === 0 ? '🏆 Верхняя' : 
                 player.bracketLevel === 1 ? '🥈 Вторая' : 
                 player.bracketLevel === 2 ? '🥉 Третья' :
                 player.bracketLevel === 3 ? '🎯 Четвертая' : '-'}
              </span>
            </div>
          </div>
        </div>
        
        {groupMatches.length > 0 && (
          <>
            <h3>Матчи группового этапа</h3>
            <div className="matches-history">
              <table className="matches-table">
                <thead>
                  <tr>
                    <th>Раунд</th>
                    <th>Соперник</th>
                    <th>Счет</th>
                    <th>Результат</th>
                  </tr>
                </thead>
                <tbody>
                  {groupMatches.map((match, idx) => (
                    <tr key={match.id || idx}>
                      <td>{match.round || 0}</td>
                      <td>{getOpponentName(match, player.id)}</td>
                      <td>{getPlayerScore(match, player.id)}</td>
                      <td className={`result-${getResult(match, player.id) === 'Победа' ? 'win' : getResult(match, player.id) === 'Поражение' ? 'loss' : 'draw'}`}>
                        {getResult(match, player.id)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        
        {playoffMatches.length > 0 && (
          <>
            <h3>Матчи плей-офф</h3>
            <div className="matches-history">
              <table className="matches-table">
                <thead>
                  <tr>
                    <th>Раунд</th>
                    <th>Сетка</th>
                    <th>Соперник</th>
                    <th>Счет</th>
                    <th>Результат</th>
                  </tr>
                </thead>
                <tbody>
                  {playoffMatches.map((match, idx) => (
                    <tr key={match.id || idx}>
                      <td>{match.round || 0}</td>
                      <td>
                        {match.bracketLevel === 0 ? '🏆 Верхняя' : 
                         match.bracketLevel === 1 ? '🥈 Вторая' : 
                         match.bracketLevel === 2 ? '🥉 Третья' :
                         match.bracketLevel === 3 ? '🎯 Четвертая' : '-'}
                      </td>
                      <td>{getOpponentName(match, player.id)}</td>
                      <td>{getPlayerScore(match, player.id)}</td>
                      <td className={`result-${getResult(match, player.id) === 'Победа' ? 'win' : getResult(match, player.id) === 'Поражение' ? 'loss' : 'draw'}`}>
                        {getResult(match, player.id)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PlayerDetails;