// import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import TournamentSetup from './components/TournamentSetup';
import ParticipantsInput from './components/ParticipantInput';
import GroupStage from './components/GroupStage';
import DrawView from './components/DrawView';
import PlayoffBracket from './components/PlayoffBracket';
import RoundResults from './components/RoundResults';
import Standings from './components/Standings';
import PlayerDetails from './components/PlayerDetails';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/setup" replace />} />
          <Route path="setup" element={<TournamentSetup />} />
          <Route path="participants" element={<ParticipantsInput />} />
          <Route path="groups" element={<GroupStage />} />
          <Route path="draw" element={<DrawView />} />
          <Route path="playoff" element={<PlayoffBracket />} />
          <Route path="results" element={<RoundResults />} />
          <Route path="standings" element={<Standings />} />
          <Route path="player/:id" element={<PlayerDetails />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;