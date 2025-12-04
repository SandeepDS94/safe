import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import MapView from './components/MapView';
import Chat from './components/Chat';
import Report from './components/Report';
import Login from './components/Login';
import Signup from './components/Signup';

function ProtectedRoute({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div className="flex justify-center items-center h-screen">Loading...</div>;
  if (!session) return <Navigate to="/login" />;
  return children;
}

import EmergencyButton from './components/EmergencyButton';

function MainLayout() {
  const [activeTab, setActiveTab] = useState('home');
  const navigate = useNavigate();

  // Sync activeTab with current route
  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/') setActiveTab('home');
    else if (path === '/map') setActiveTab('map');
    else if (path === '/chat') setActiveTab('chat');
    else if (path === '/report') setActiveTab('report');
  }, []);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'home') navigate('/');
    else navigate(`/${tabId}`);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      <main className="flex-1 overflow-hidden relative pb-16">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/map" element={<MapView />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/report" element={<Report />} />
        </Routes>
        <EmergencyButton />
      </main>
      <Navbar activeTab={activeTab} setActiveTab={handleTabChange} />
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
