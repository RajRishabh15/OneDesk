import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SettingsProvider } from './context/SettingsContext';
import { DataProvider } from './context/DataContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Notes from './pages/Notes';
import Tasks from './pages/Tasks';
import CalendarPage from './pages/Calendar';
// import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Appearance from './pages/Appearance';
import OdeeSettings from './pages/OdeeSettings';
import FunZone from './pages/FunZone';
import BubblePopGame from './pages/BubblePopGame';
import OneStrokePathGame from './pages/OneStrokePathGame';
import EchoGridGame from './pages/EchoGridGame';
import ReactionSpeedGame from './pages/ReactionSpeedGame';
import Landing from './pages/Landing';



export default function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
            <Route path="/landing" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            <Route
              element={
                <ProtectedRoute>
                  {/* DataProvider lives inside ProtectedRoute so Firestore
                      listeners only attach after authentication is confirmed */}
                  <DataProvider>
                    <AppLayout />
                  </DataProvider>
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/analytics" element={<Navigate to="/" replace />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/settings/appearance" element={<Appearance />} />
              <Route path="/appearance" element={<Appearance />} />
              <Route path="/settings/odee" element={<OdeeSettings />} />
              <Route path="/odee" element={<OdeeSettings />} />
              <Route path="/fun-zone" element={<FunZone />} />
              <Route path="/fun-zone/bubble-pop" element={<BubblePopGame />} />
              <Route path="/fun-zone/one-stroke" element={<OneStrokePathGame />} />
              <Route path="/fun-zone/echo-grid" element={<EchoGridGame />} />
              <Route path="/fun-zone/reaction-speed" element={<ReactionSpeedGame />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <VercelAnalytics />
      </AuthProvider>
    </SettingsProvider>
  </ThemeProvider>
  );
}
