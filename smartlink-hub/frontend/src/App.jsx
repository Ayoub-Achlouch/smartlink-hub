import React, { useState, useEffect, createContext, useContext } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './index.css';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BusinessSetupPage from './pages/BusinessSetupPage';
import PublicBusinessPage from './pages/PublicBusinessPage';

export const API_BASE = 'http://localhost:5000/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { i18n } = useTranslation();

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(data => {
          if (data.id) {
            setUser(data);
            if (data.preferred_language) {
              i18n.changeLanguage(data.preferred_language);
              localStorage.setItem('i18nextLng', data.preferred_language);
            }
          } else {
            localStorage.removeItem('token');
            setToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('token');
          setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token, i18n]);

  const login = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
    if (userData.preferred_language) {
      i18n.changeLanguage(userData.preferred_language);
      localStorage.setItem('i18nextLng', userData.preferred_language);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const updateLanguage = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('i18nextLng', lang);
    if (token) {
      fetch(`${API_BASE}/auth/language`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ language: lang })
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  const dir = i18n.language === 'ar' ? 'rtl' : 'ltr';

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateLanguage }}>
      <div dir={dir} className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={token ? <Navigate to="/dashboard" /> : <LoginPage />} />
            <Route path="/register" element={token ? <Navigate to="/dashboard" /> : <RegisterPage />} />
            <Route path="/dashboard" element={token ? <DashboardPage /> : <Navigate to="/login" />} />
            <Route path="/setup-business" element={token ? <BusinessSetupPage /> : <Navigate to="/login" />} />
            <Route path="/edit-business/:id" element={token ? <BusinessSetupPage /> : <Navigate to="/login" />} />
            <Route path="/:slug" element={<PublicBusinessPage />} />
          </Routes>
        </main>
      </div>
    </AuthContext.Provider>
  );
}

export default App;
