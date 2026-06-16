import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../App';

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const { updateLanguage } = useAuth();
  const [open, setOpen] = useState(false);

  const languages = [
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'ar', label: 'العربية', flag: '🇸🇦' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' }
  ];

  const current = languages.find(l => l.code === i18n.language) || languages[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-white/20 transition"
      >
        <span>{current.flag}</span>
        <span className="hidden md:inline">{current.code.toUpperCase()}</span>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 bg-white rounded-lg shadow-lg z-20 py-1 w-40">
            {languages.map(lang => (
              <button
                key={lang.code}
                onClick={() => { updateLanguage(lang.code); setOpen(false); }}
                className={`w-full text-left px-4 py-2 flex items-center gap-2 hover:bg-gray-100 ${
                  i18n.language === lang.code ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                }`}
              >
                <span>{lang.flag}</span>
                <span>{lang.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="hidden sm:inline">{t('app.name')}</span>
          </Link>

          <div className="hidden md:flex items-center gap-4">
            <Link to="/" className="px-3 py-2 rounded-lg hover:bg-white/20 transition">{t('nav.home')}</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="px-3 py-2 rounded-lg hover:bg-white/20 transition">{t('nav.dashboard')}</Link>
                <span className="text-white/70">|</span>
                <span className="text-white/80">{user.name}</span>
                <button onClick={handleLogout} className="px-3 py-2 rounded-lg hover:bg-white/20 transition">{t('nav.logout')}</button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-3 py-2 rounded-lg hover:bg-white/20 transition">{t('nav.login')}</Link>
                <Link to="/register" className="px-4 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition">{t('nav.register')}</Link>
              </>
            )}
            <LanguageSwitcher />
          </div>

          <div className="md:hidden flex items-center gap-2">
            <LanguageSwitcher />
            <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Link to="/" className="block px-3 py-2 rounded-lg hover:bg-white/20 transition" onClick={() => setMobileOpen(false)}>{t('nav.home')}</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="block px-3 py-2 rounded-lg hover:bg-white/20 transition" onClick={() => setMobileOpen(false)}>{t('nav.dashboard')}</Link>
                <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="block w-full text-left px-3 py-2 rounded-lg hover:bg-white/20 transition">{t('nav.logout')}</button>
              </>
            ) : (
              <>
                <Link to="/login" className="block px-3 py-2 rounded-lg hover:bg-white/20 transition" onClick={() => setMobileOpen(false)}>{t('nav.login')}</Link>
                <Link to="/register" className="block px-3 py-2 rounded-lg hover:bg-white/20 transition" onClick={() => setMobileOpen(false)}>{t('nav.register')}</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
