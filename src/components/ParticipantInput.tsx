import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Player, Tournament } from '../types';
import { loadTournament, saveTournament } from '../utils/storage';
import { assignPlayersToGroups, generateGroupMatches } from '../utils/tournamentLogic';
import './ParticipantInput.css';

const ParticipantsInput: React.FC = () => {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) {
      navigate('/setup');
      return;
    }
    setTournament(loaded);
    setPlayers(loaded.players);
  }, [navigate]);

  const handlePlayerChange = (index: number, field: keyof Player, value: string | number) => {
    const updated = [...players];
    updated[index] = { ...updated[index], [field]: value };
    setPlayers(updated);
  };

  const addPlayer = () => {
    if (players.length < (tournament?.totalParticipants || 0)) {
      setPlayers([
        ...players,
        {
          id: Date.now().toString(),
          firstName: '',
          lastName: '',
          rating: 1200,
          groupId: 0,
          groupPoints: 0,
          groupWins: 0,
          groupDraws: 0,
          groupLosses: 0,
          goalsScored: 0,
          goalsConceded: 0,
          groupRank: 0,
          playoffStatus: 'active',
          bracketLevel: 0,
        },
      ]);
    }
  };

  // Генерация случайного имени
  const getRandomFirstName = () => {
    const firstNames = [
      'Иван', 'Александр', 'Дмитрий', 'Максим', 'Сергей', 'Андрей', 'Алексей', 'Владимир',
    ];
    return firstNames[Math.floor(Math.random() * firstNames.length)];
  };

  const getRandomLastName = () => {
    const lastNames = [
      'Иванов', 'Петров', 'Сидоров', 'Смирнов', 'Кузнецов', 'Попов', 'Васильев', 'Соколов',
    ];
    return lastNames[Math.floor(Math.random() * lastNames.length)];
  };

  // Генерация случайного рейтинга (от 1000 до 2500)
  const getRandomRating = () => {
    return Math.floor(Math.random() * 1500) + 1000;
  };

  // Автоматическое заполнение случайными участниками
  const autoFillRandom = () => {
    if (!tournament) return;
    
    const totalNeeded = tournament.totalParticipants;
    const autoPlayers: Player[] = [];
    
    for (let i = 0; i < totalNeeded; i++) {
      autoPlayers.push({
        id: Date.now().toString() + i + Math.random(),
        firstName: getRandomFirstName(),
        lastName: getRandomLastName(),
        rating: getRandomRating(),
        groupId: 0,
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
    }
    
    setPlayers(autoPlayers);
  };

  // Очистка всех участников
  const clearAllPlayers = () => {
    setPlayers([]);
  };

  const handleSubmit = () => {
  if (!tournament) return;
  
  if (players.length !== tournament.totalParticipants) {
    alert(`Нужно добавить ${tournament.totalParticipants} участников (сейчас ${players.length})`);
    return;
  }

  const isValid = players.every(p => p.firstName.trim() && p.lastName.trim());
  if (!isValid) {
    alert('Заполните все имена');
    return;
  }
  
  // Проверка на минимальное количество участников в группе
  const playersPerGroup = tournament.totalParticipants / tournament.numGroups;
  if (playersPerGroup < 2) {
    alert('В каждой группе должно быть минимум 2 участника. Измените настройки турнира.');
    return;
  }

  const playersWithGroups = assignPlayersToGroups(players, tournament.numGroups);
  
  const groups = [];
  for (let g = 0; g < tournament.numGroups; g++) {
    const groupPlayers = playersWithGroups.filter(p => p.groupId === g);
    const groupMatches = generateGroupMatches(groupPlayers, g);
    groups.push({
      id: g,
      name: String.fromCharCode(65 + g),
      players: groupPlayers,
      matches: groupMatches,
      completed: false,
      currentRound: 1
    });
  }
  
  const updatedTournament = { 
    ...tournament, 
    players: playersWithGroups,
    groups,
    currentStage: 'groups' as const,
  };
  saveTournament(updatedTournament);
  navigate('/groups');
};


  const remaining = (tournament?.totalParticipants || 0) - players.length;

  if (!tournament) return <div>Загрузка...</div>;

  return (
    <div className="participants-container">
      <div className="participants-card">
        <h2>Участники</h2>
        <p className="info-text">
          {remaining} участников осталось добавить
        </p>
        
        <div className="auto-fill-buttons">
          <button onClick={autoFillRandom} className="btn-auto">
            🎲 Заполнить случайно
          </button>
          <button onClick={clearAllPlayers} className="btn-clear">
            🗑️ Очистить всё
          </button>
        </div>
        
        <div className="players-list">
          {players.map((player, index) => (
            <div key={player.id} className="player-row">
              <input
                type="text"
                placeholder="First Name"
                value={player.firstName}
                onChange={(e) => handlePlayerChange(index, 'firstName', e.target.value)}
              />
              <input
                type="text"
                placeholder="Last Name"
                value={player.lastName}
                onChange={(e) => handlePlayerChange(index, 'lastName', e.target.value)}
              />
              <input
                type="number"
                placeholder="Rating"
                value={player.rating}
                onChange={(e) => handlePlayerChange(index, 'rating', parseInt(e.target.value))}
                className="rating-input"
              />
            </div>
          ))}
        </div>
        
        {players.length < (tournament?.totalParticipants || 0) && (
          <button onClick={addPlayer} className="btn-secondary">
            + Добавить участника
          </button>
        )}
        
        <button onClick={handleSubmit} className="btn-primary">
          Начать групповой этап
        </button>
      </div>
    </div>
  );
};

export default ParticipantsInput;