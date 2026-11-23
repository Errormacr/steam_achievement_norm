import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import App from './pages/main_window';
import GamePage from './pages/GamePage';
import Games from './pages/Games';
import AchPage from './pages/AchievementsPage';
import StatsPage from './pages/StatsPage';
import Layout from './components/Layout';
import { SocketProvider } from './features/SocketProvider';

import './index.css';
import './styles/scss/AchievementHover.scss';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#75c9f5', contrastText: '#0d1b24' },
    background: { default: '#0e141b', paper: '#172330' },
    text: { primary: '#f0f5fa', secondary: '#a8b9c9' },
    divider: '#2c3e50',
    success: { main: '#83e5ba' }
  },
  typography: {
    fontFamily: 'var(--ui-font)',
    fontWeightMedium: 600
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: { styleOverrides: { root: { textTransform: 'none' } } }
  }
});

const rootElement = document.getElementById('root');
const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter;

if (!rootElement) {
  throw new Error('Root element #root was not found in index.html');
}

ReactDOM.createRoot(rootElement).render(
  <ThemeProvider theme={darkTheme}>
    <CssBaseline />
    <SocketProvider>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<App />} />
            <Route path="/GamePage/:appid/:backWindow" element={<GamePage />} />
            <Route path="/Games" element={<Games />} />
            <Route path="/Achievements/:minPercent/:maxPercent/:date/:backWindow/:gameAppid" element={<AchPage />} />
            <Route path="/Stats/:gameAppid" element={<StatsPage />} />
          </Route>
        </Routes>
      </Router>
    </SocketProvider>
  </ThemeProvider>
);

postMessage({ payload: 'removeLoading' }, '*');
