import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth, API_BASE } from '../App';

const INDUSTRIES = ['Doctor', 'Salon', 'Restaurant', 'Ecommerce', 'Other'];
const CURRENCIES = ['USD', 'EUR', 'GBP'];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function BusinessSetupPage() {
  const { t, i18n } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: '',
    industry: '',
    description: '',
    currency: 'USD',
    preferred_language: i18n.language,
    working_hours: {}
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  useEffect(() => {
    if (isEdit) {
      fetch(`${API_BASE}/business/${id}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => {
          if (data.id) {
            setForm({
              name: data.name,
              industry: data.industry,
              description: data.description,
              currency: data.currency,
              preferred_language: data.preferred_language,
              working_hours: JSON.parse(data.working_hours || '{}')
            });
          }
        })
        .catch(() => setError('Failed to load business'));
    }
  }, [id, token, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = {
      ...form,
      working_hours: JSON.stringify(form.working_hours)
    };

    try {
      const url = isEdit ? `${API_BASE}/business/${id}` : `${API_BASE}/business`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, { method, headers, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save business');

      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleHoursChange = (day, value) => {
    setForm({
      ...form,
      working_hours: { ...form.working_hours, [day]: value }
    });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white p-8 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {isEdit ? t('business.edit_title') : t('business.create_title')}
        </h2>

        {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('business.name')}</label>
              <input type="text" required value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('business.industry')}</label>
              <select required value={form.industry}
                onChange={e => setForm({ ...form, industry: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">{t('business.select_industry')}</option>
                {INDUSTRIES.map(ind => (
                  <option key={ind} value={ind}>{t(`business.${ind.toLowerCase()}`)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('business.description')}</label>
            <textarea value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" rows="4" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('business.working_hours')}</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {DAYS.map(day => (
                <div key={day}>
                  <label className="block text-xs font-medium text-gray-500 mb-1 capitalize">{day}</label>
                  <input type="text" value={form.working_hours[day] || ''}
                    onChange={e => handleHoursChange(day, e.target.value)}
                    placeholder="09:00-17:00"
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('business.currency')}</label>
              <select value={form.currency}
                onChange={e => setForm({ ...form, currency: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('nav.language')}</label>
              <select value={form.preferred_language}
                onChange={e => setForm({ ...form, preferred_language: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="en">English</option>
                <option value="ar">العربية</option>
                <option value="fr">Français</option>
              </select>
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-lg font-medium hover:shadow-lg transition disabled:opacity-50">
            {loading ? t('common.loading') : (isEdit ? t('business.update') : t('business.save'))}
          </button>
        </form>
      </div>
    </div>
  );
}

export default BusinessSetupPage;
