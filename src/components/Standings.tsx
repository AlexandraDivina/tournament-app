import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Tournament, Player } from '../types';
import { loadTournament, clearTournament } from '../utils/storage';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import './Standings.css';

const columnHelper = createColumnHelper<Player>();

// Функция для определения итогового места игрока
const getFinalPlace = (player: Player, allPlayers: Player[]): number => {
  // Чемпион
  if (player.playoffStatus === 'winner') return 1;
  
  // Сортируем игроков по правилам
  const sorted = [...allPlayers].sort((a, b) => {
    // Сначала чемпион
    if (a.playoffStatus === 'winner') return -1;
    if (b.playoffStatus === 'winner') return 1;
    
    // Потом по сеткам (чем меньше уровень сетки, тем выше место)
    if (a.bracketLevel !== b.bracketLevel) {
      return (a.bracketLevel || 99) - (b.bracketLevel || 99);
    }
    
    // Внутри одной сетки - активные выше, потом выбывшие
    if (a.playoffStatus !== b.playoffStatus) {
      return a.playoffStatus === 'active' ? -1 : 1;
    }
    
    // Затем по месту в группе
    return (a.groupRank || 99) - (b.groupRank || 99);
  });
  
  const index = sorted.findIndex(p => p.id === player.id);
  return index + 1;
};

const columns = [
  columnHelper.accessor('id', {
    header: 'Место',
    cell: (info) => {
      const player = info.row.original;
      const allPlayers = info.table.getCoreRowModel().rows.map(r => r.original);
      const place = getFinalPlace(player, allPlayers);
      
      if (place === 1) return '🥇 1 место';
      if (place === 2) return '🥈 2 место';
      if (place === 3) return '🥉 3 место';
      return `${place} место`;
    },
  }),
  columnHelper.accessor(row => `${row.firstName} ${row.lastName}`, {
    id: 'name',
    header: 'Игрок',
  }),
  columnHelper.accessor('rating', {
    header: 'Рейтинг',
  }),
  columnHelper.accessor('groupId', {
    header: 'Группа',
    cell: (info) => String.fromCharCode(65 + info.getValue()),
  }),
  columnHelper.accessor('groupPoints', {
  header: 'Очки в группе',
  cell: (info) => {
    const value = info.getValue();
    return value !== undefined && value !== null ? value.toFixed(1) : '0';
  },
}),

columnHelper.accessor('groupRank', {
  header: 'Место в группе',
  cell: (info) => {
    const rank = info.getValue();
    return rank ? `${rank} место` : '-';
  },
}),
  columnHelper.accessor('bracketLevel', {
    header: 'Сетка',
    cell: (info) => {
      const level = info.getValue();
      if (level === 0) return '🏆 Верхняя';
      if (level === 1) return '🥈 Вторая';
      if (level === 2) return '🥉 Третья';
      return '-';
    },
  }),
columnHelper.accessor('playoffStatus', {
  header: 'Статус',
  cell: (info) => {
    const status = info.getValue();
    const player = info.row.original;
    
    if (status === 'winner') return '🏆 Чемпион';
    
    // Если игрок попал в плей-офф (bracketLevel !== undefined)
    if (player.bracketLevel !== undefined && player.bracketLevel !== null) {
      if (status === 'active') return '🎯 В плей-офф';
      if (status === 'eliminated') return '❌ Выбыл';
    }
    
    // Не попал в плей-офф
    return '❌ Не попал';
  },
}),
];

const Standings: React.FC = () => {
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) {
      navigate('/setup');
      return;
    }
    
    // Сортируем игроков для отображения
    const sorted = [...loaded.players].sort((a, b) => {
      if (a.playoffStatus === 'winner') return -1;
      if (b.playoffStatus === 'winner') return 1;
      if (a.bracketLevel !== b.bracketLevel) {
        return (a.bracketLevel || 99) - (b.bracketLevel || 99);
      }
      if (a.playoffStatus !== b.playoffStatus) {
        return a.playoffStatus === 'active' ? -1 : 1;
      }
      return (a.groupRank || 99) - (b.groupRank || 99);
    });
    
    setTournament(loaded);
    setPlayers(sorted);
  }, [navigate]);

  const handleNewTournament = () => {
    clearTournament();
    navigate('/setup');
  };

  const table = useReactTable({
    data: players,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (!tournament) return <div>Загрузка...</div>;

  return (
    <div className="standings-container">
      <div className="standings-card">
        <h2>Итоговая таблица</h2>
        <h3>{tournament.name}</h3>
        
        <div className="summary-stats">
          <div className="stat-box">
            <span className="stat-label">Участников</span>
            <span className="stat-value">{tournament.totalParticipants}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Групп</span>
            <span className="stat-value">{tournament.numGroups}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">В плей-офф</span>
            <span className="stat-value">{tournament.spotsPerBracket.reduce((a, b) => a + b, 0) * tournament.numGroups}</span>
          </div>
        </div>
        
        <div className="table-wrapper">
          <table className="standings-table">
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id} onClick={() => navigate(`/player/${row.original.id}`)}>
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <button onClick={handleNewTournament} className="btn-primary">
          Новый турнир
        </button>
      </div>
    </div>
  );
};

export default Standings;