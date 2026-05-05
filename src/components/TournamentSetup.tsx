import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { TournamentSetupData, Tournament } from '../types';
import { saveTournament, clearTournament, loadTournament } from '../utils/storage';
import './TournamentSetup.css';

const TournamentSetup: React.FC = () => {
  const navigate = useNavigate();
  const [existingTournament, setExistingTournament] = useState<Tournament | null>(null);
  const [formData, setFormData] = useState<TournamentSetupData>({
    name: '',
    totalParticipants: 16,
    numGroups: 4,
    bracketsCount: 2,
    spotsPerBracket: [1, 1],
  });

  useEffect(() => {
    const loaded = loadTournament();
    if (loaded && loaded.currentStage !== 'setup') {
      setExistingTournament(loaded);
    }
  }, []);

  const playersPerGroup = formData.totalParticipants / formData.numGroups;
  const totalPlayoffPlayers = formData.spotsPerBracket.reduce((a, b) => a + b, 0) * formData.numGroups;

  const handleBracketsCountChange = (count: number) => {
    const newSpots = Array(count).fill(1);
    setFormData({
      ...formData,
      bracketsCount: count,
      spotsPerBracket: newSpots,
    });
  };

  const handleSpotChange = (index: number, value: number) => {
    const newSpots = [...formData.spotsPerBracket];
    newSpots[index] = value;
    setFormData({ ...formData, spotsPerBracket: newSpots });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.totalParticipants % formData.numGroups !== 0) {
      alert('Количество участников должно делиться на количество групп');
      return;
    }
    
    if (playersPerGroup < 2) {
      alert('В каждой группе минимум 2 участника');
      return;
    }
    
    const totalSpots = formData.spotsPerBracket.reduce((a, b) => a + b, 0);
    if (totalSpots > playersPerGroup) {
      alert(`Сумма мест в сетках (${totalSpots}) не может превышать количество участников в группе (${playersPerGroup})`);
      return;
    }
    
    const tournament: Tournament = {
      id: Date.now().toString(),
      name: formData.name,
      totalParticipants: formData.totalParticipants,
      numGroups: formData.numGroups,
      playersPerGroup: playersPerGroup,
      spotsPerBracket: formData.spotsPerBracket,
      currentStage: 'setup',
      currentGroupRound: 1,
      currentPlayoffRound: 1,
      groups: [],
      playoffMatches: [],
      players: [],
      roundResults: [],
      createdAt: Date.now(),
    };
    
    clearTournament();
    saveTournament(tournament);
    navigate('/participants');
  };

  const continueTournament = () => {
    if (existingTournament) {
      if (existingTournament.currentStage === 'groups') {
        navigate('/groups');
      } else if (existingTournament.currentStage === 'playoff') {
        navigate('/draw');
      } else if (existingTournament.currentStage === 'finished') {
        navigate('/standings');
      }
    }
  };

  const startNewTournament = () => {
    clearTournament();
    setExistingTournament(null);
    setFormData({
      name: '',
      totalParticipants: 16,
      numGroups: 4,
      bracketsCount: 2,
      spotsPerBracket: [1, 1],
    });
  };

  if (existingTournament && existingTournament.currentStage !== 'setup') {
    return (
      <div className="setup-container">
        <div className="setup-card">
          <h2>🏆 {existingTournament.name}</h2>
          <div className="info-box">
            <p><strong>Текущий этап:</strong> {
              existingTournament.currentStage === 'groups' ? 'Групповой этап' :
              existingTournament.currentStage === 'playoff' ? 'Плей-офф' : 'Турнир завершен'
            }</p>
            <p><strong>Участников:</strong> {existingTournament.totalParticipants}</p>
            <p><strong>Групп:</strong> {existingTournament.numGroups}</p>
          </div>
          <div className="continue-buttons">
            <button onClick={continueTournament} className="btn-continue">
              ▶ Продолжить турнир
            </button>
            <button onClick={startNewTournament} className="btn-new">
              ✨ Создать новый турнир
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="setup-container">
      <div className="setup-card">
        <h2>Настройка турнира</h2>
        <p className="subtitle">Смешанная система: группа + плей-офф</p>
        
        <div className="info-box">
          <h4>Как это работает?</h4>
          <p>1. Участники делятся на группы и играют круговой турнир</p>
          <p>2. Лучшие игроки попадают в верхнюю сетку, следующие - во вторую и т.д.</p>
          <p>3. В каждой сетке - игры на выбывание</p>
          <p>4. Перед каждым туром проводится жеребьевка</p>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Название турнира</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="Введите название"
            />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label>Всего участников</label>
              <input
                type="number"
                min="4"
                max="64"
                step="2"
                value={formData.totalParticipants}
                onChange={(e) => setFormData({ ...formData, totalParticipants: parseInt(e.target.value) })}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Количество групп</label>
              <input
                type="number"
                min="1"
                max="16"
                value={formData.numGroups}
                onChange={(e) => setFormData({ ...formData, numGroups: parseInt(e.target.value) })}
                required
              />
            </div>
          </div>
          
          <div className="info-text">
            📊 Участников в группе: <strong>{playersPerGroup}</strong>
          </div>
          
          <div className="form-group">
            <label>Количество сеток в плей-офф</label>
            <div className="brackets-count-buttons">
              {[1, 2, 3, 4].map(count => (
                <button
                  key={count}
                  type="button"
                  className={`count-btn ${formData.bracketsCount === count ? 'active' : ''}`}
                  onClick={() => handleBracketsCountChange(count)}
                >
                  {count} {count === 1 ? 'сетка' : count < 5 ? 'сетки' : 'сеток'}
                </button>
              ))}
            </div>
          </div>
          
          <div className="form-group">
            <label>Сколько мест в каждой сетке (из группы)</label>
            <div className="spots-inputs">
              {formData.spotsPerBracket.map((spots, idx) => (
                <div key={idx} className="spot-input">
                  <label>
                    {idx === 0 ? '🥇 Верхняя' : idx === 1 ? '🥈 Вторая' : `🥉 ${idx + 1}-я`}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={Math.min(4, playersPerGroup)}
                    value={spots}
                    onChange={(e) => handleSpotChange(idx, parseInt(e.target.value))}
                  />
                </div>
              ))}
            </div>
          </div>
          
          <div className="info-text highlight">
            🎯 В плей-офф попадут: <strong>{totalPlayoffPlayers}</strong> игроков
            <br/>
            <span className="small">
              Из каждой группы: {formData.spotsPerBracket.map((s, i) => 
                `${s} ${i === 0 ? 'в верхнюю' : i === 1 ? 'во вторую' : `в ${i+1}-ю`}`
              ).join(', ')}
            </span>
          </div>
          
          <button type="submit" className="btn-primary">
            Далее: Добавить участников
          </button>
        </form>
      </div>
    </div>
  );
};

export default TournamentSetup;