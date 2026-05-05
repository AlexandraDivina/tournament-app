import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import './Layout.css';

const Layout: React.FC = () => {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="nav-container">
          <Link to="/" className="nav-brand">
            🏆 Турнир по смешанной системе
          </Link>
          <div className="nav-links">
            <Link to="/setup" className={location.pathname === '/setup' ? 'active' : ''}>
              ⚙️ Настройка
            </Link>
            <Link to="/participants" className={location.pathname === '/participants' ? 'active' : ''}>
              👥 Участники
            </Link>
            <Link to="/groups" className={location.pathname === '/groups' ? 'active' : ''}>
              📊 Группы
            </Link>
            <Link to="/draw" className={location.pathname === '/draw' ? 'active' : ''}>
              🎲 Жеребьевка
            </Link>
            <Link to="/playoff" className={location.pathname === '/playoff' ? 'active' : ''}>
              🏆 Плей-офф
            </Link>
            <Link to="/results" className={location.pathname === '/results' ? 'active' : ''}>
              📋 Результаты
            </Link>
            <Link to="/standings" className={location.pathname === '/standings' ? 'active' : ''}>
              📈 Таблица
            </Link>
          </div>
        </div>
      </nav>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;