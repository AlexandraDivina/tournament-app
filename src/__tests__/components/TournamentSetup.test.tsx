import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import TournamentSetup from '../../components/TournamentSetup';

// Мокаем storage
const mockSaveTournament = vi.fn();
const mockLoadTournament = vi.fn(() => null);
const mockClearTournament = vi.fn();

vi.mock('../../utils/storage', () => ({
  saveTournament: (...args: unknown[]) => mockSaveTournament(...args),
  loadTournament: () => mockLoadTournament(),
  clearTournament: () => mockClearTournament(),
}));

// Мокаем useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...(actual as object),
    useNavigate: () => mockNavigate,
  };
});

describe('TournamentSetup Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('должен отображать форму настройки турнира', () => {
    render(
      <BrowserRouter>
        <TournamentSetup />
      </BrowserRouter>
    );
    
    expect(screen.getByText('Настройка турнира')).toBeDefined();
    // Используем getByDisplayValue или getByRole вместо getByLabelText
    expect(screen.getByDisplayValue('')).toBeDefined(); // пустой input
    expect(screen.getByDisplayValue('16')).toBeDefined(); // количество участников
    expect(screen.getByDisplayValue('4')).toBeDefined(); // количество групп
  });

  it('должен обновлять значение названия турнира при вводе', async () => {
    const user = userEvent.setup();
    
    render(
      <BrowserRouter>
        <TournamentSetup />
      </BrowserRouter>
    );
    
    // Находим input по placeholder
    const nameInput = screen.getByPlaceholderText('Введите название');
    await user.type(nameInput, 'Мой турнир');
    
    expect(nameInput).toHaveValue('Мой турнир');
  });

  it('должен показывать информацию о количестве участников в группе', () => {
    render(
      <BrowserRouter>
        <TournamentSetup />
      </BrowserRouter>
    );
    
    expect(screen.getByText(/Участников в группе:/)).toBeDefined();
  });

  it('должен показывать кнопки выбора количества сеток', () => {
    render(
      <BrowserRouter>
        <TournamentSetup />
      </BrowserRouter>
    );
    
    expect(screen.getByText('1 сетка')).toBeDefined();
    expect(screen.getByText('2 сетки')).toBeDefined();
    expect(screen.getByText('3 сетки')).toBeDefined();
    expect(screen.getByText('4 сетки')).toBeDefined();
  });

  it('должен отображать кнопку отправки формы', () => {
    render(
      <BrowserRouter>
        <TournamentSetup />
      </BrowserRouter>
    );
    
    expect(screen.getByText('Далее: Добавить участников')).toBeDefined();
  });
});