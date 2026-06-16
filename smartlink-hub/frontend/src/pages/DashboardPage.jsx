import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth, API_BASE } from '../App';

function DashboardPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [selectedBiz, setSelectedBiz] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  useEffect(() => {
    fetch(`${API_BASE}/business/my`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setBusinesses(data);
          if (data.length > 0) setSelectedBiz(data[0]);
        }
      })
      .catch(() => setError('Failed to load businesses'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="text-center py-12 text-gray-500">{t('common.loading')}</div>;

  if (businesses.length === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('business.no_business')}</h2>
        <p className="text-gray-600 mb-6">{t('business.create_first')}</p>
        <Link to="/setup-business" className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-lg font-medium hover:shadow-lg transition inline-block">
          {t('business.create_title')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900">{t('dashboard.title')}</h1>
          <select
            value={selectedBiz?.id || ''}
            onChange={e => setSelectedBiz(businesses.find(b => b.id === parseInt(e.target.value)))}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <Link to="/setup-business" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
            + {t('business.create_title')}
          </Link>
          {selectedBiz && (
            <button
              onClick={() => navigate(`/edit-business/${selectedBiz.id}`)}
              className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition"
            >
              {t('business.edit_title')}
            </button>
          )}
        </div>
      </div>

      {selectedBiz && (
        <>
          <div className="bg-white rounded-xl shadow-md p-4 mb-6 flex flex-wrap gap-2">
            {['overview', 'appointments', 'orders', 'services', 'products', 'customers', 'ai_tools'].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  tab === t ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {t(`dashboard.${t}`)}
              </button>
            ))}
          </div>

          {tab === 'overview' && <OverviewTab businessId={selectedBiz.id} headers={headers} />}
          {tab === 'appointments' && <AppointmentsTab businessId={selectedBiz.id} headers={headers} />}
          {tab === 'orders' && <OrdersTab businessId={selectedBiz.id} headers={headers} />}
          {tab === 'services' && <ServicesTab businessId={selectedBiz.id} headers={headers} />}
          {tab === 'products' && <ProductsTab businessId={selectedBiz.id} headers={headers} />}
          {tab === 'customers' && <CustomersTab businessId={selectedBiz.id} headers={headers} />}
          {tab === 'ai_tools' && <AIToolsTab businessId={selectedBiz.id} business={selectedBiz} headers={headers} />}
        </>
      )}
    </div>
  );
}

function OverviewTab({ businessId, headers }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/appointments/business/${businessId}`, { headers }).then(r => r.json()),
      fetch(`${API_BASE}/orders/business/${businessId}`, { headers }).then(r => r.json()),
      fetch(`${API_BASE}/business/customers/${businessId}`, { headers }).then(r => r.json())
    ]).then(([apps, ords, custs]) => {
      setData({
        pendingApps: Array.isArray(apps) ? apps.filter(a => a.status === 'PENDING').length : 0,
        pendingOrders: Array.isArray(ords) ? ords.filter(o => o.status === 'PENDING').length : 0,
        totalCustomers: Array.isArray(custs) ? custs.length : 0
      });
    });
  }, [businessId, headers]);

  if (!data) return <div className="text-center py-8 text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="text-4xl font-bold text-blue-600 mb-2">{data.pendingApps}</div>
        <div className="text-gray-600">{t('dashboard.pending_appointments')}</div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="text-4xl font-bold text-green-600 mb-2">{data.pendingOrders}</div>
        <div className="text-gray-600">{t('dashboard.pending_orders')}</div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="text-4xl font-bold text-purple-600 mb-2">{data.totalCustomers}</div>
        <div className="text-gray-600">{t('dashboard.total_customers')}</div>
      </div>
    </div>
  );
}

function AppointmentsTab({ businessId, headers }) {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetch(`${API_BASE}/appointments/business/${businessId}`, { headers })
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setAppointments(data); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [businessId, headers]);

  const updateStatus = async (id, status) => {
    await fetch(`${API_BASE}/appointments/${id}/status`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ status })
    });
    load();
  };

  if (loading) return <div className="text-center py-8 text-gray-500">{t('common.loading')}</div>;

  if (appointments.length === 0) return <div className="bg-white p-8 rounded-xl shadow-md text-center text-gray-500">{t('appointments.no_appointments')}</div>;

  const statusColors = { PENDING: 'bg-yellow-100 text-yellow-800', APPROVED: 'bg-green-100 text-green-800', REJECTED: 'bg-red-100 text-red-800', RESCHEDULED: 'bg-blue-100 text-blue-800' };

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3 text-left">{t('appointments.customer_name')}</th>
              <th className="px-4 py-3 text-left">{t('appointments.customer_phone')}</th>
              <th className="px-4 py-3 text-left">{t('appointments.service')}</th>
              <th className="px-4 py-3 text-left">{t('appointments.preferred_time')}</th>
              <th className="px-4 py-3 text-left">{t('appointments.status')}</th>
              <th className="px-4 py-3 text-left">{t('common.action') || 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {appointments.map(a => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{a.customer_name}</td>
                <td className="px-4 py-3">{a.customer_phone}</td>
                <td className="px-4 py-3">{a.service_name || '-'}</td>
                <td className="px-4 py-3">{a.preferred_time}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[a.status] || 'bg-gray-100'}`}>
                    {t(`appointments.${a.status.toLowerCase()}`)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {a.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button onClick={() => updateStatus(a.id, 'APPROVED')} className="px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700">{t('appointments.approve')}</button>
                      <button onClick={() => updateStatus(a.id, 'REJECTED')} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700">{t('appointments.reject')}</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrdersTab({ businessId, headers }) {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetch(`${API_BASE}/orders/business/${businessId}`, { headers })
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setOrders(data); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [businessId, headers]);

  const updateStatus = async (id, status) => {
    await fetch(`${API_BASE}/orders/${id}/status`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ status })
    });
    load();
  };

  if (loading) return <div className="text-center py-8 text-gray-500">{t('common.loading')}</div>;

  if (orders.length === 0) return <div className="bg-white p-8 rounded-xl shadow-md text-center text-gray-500">{t('orders.no_orders')}</div>;

  const statusColors = { PENDING: 'bg-yellow-100 text-yellow-800', CONFIRMED: 'bg-green-100 text-green-800', REJECTED: 'bg-red-100 text-red-800' };

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3 text-left">{t('orders.customer_name')}</th>
              <th className="px-4 py-3 text-left">{t('orders.customer_phone')}</th>
              <th className="px-4 py-3 text-left">{t('orders.product')}</th>
              <th className="px-4 py-3 text-left">{t('orders.quantity')}</th>
              <th className="px-4 py-3 text-left">{t('orders.total')}</th>
              <th className="px-4 py-3 text-left">{t('orders.status')}</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map(o => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{o.customer_name}</td>
                <td className="px-4 py-3">{o.customer_phone}</td>
                <td className="px-4 py-3">{o.product_name}</td>
                <td className="px-4 py-3">{o.quantity}</td>
                <td className="px-4 py-3">${o.total.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[o.status] || 'bg-gray-100'}`}>
                    {t(`orders.${o.status.toLowerCase()}`)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {o.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button onClick={() => updateStatus(o.id, 'CONFIRMED')} className="px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700">{t('orders.confirm')}</button>
                      <button onClick={() => updateStatus(o.id, 'REJECTED')} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700">{t('orders.reject')}</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ServicesTab({ businessId, headers }) {
  const { t } = useTranslation();
  const [services, setServices] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', duration: '30' });

  const load = () => {
    fetch(`${API_BASE}/business/${businessId}/services`, { headers })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setServices(data);
      });
  };

  useEffect(load, [businessId, headers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editing
      ? `${API_BASE}/business/services/${editing}`
      : `${API_BASE}/business/${businessId}/services`;
    const method = editing ? 'PUT' : 'POST';

    await fetch(url, {
      method,
      headers,
      body: JSON.stringify({ ...form, price: parseFloat(form.price) || 0, duration: parseInt(form.duration) || 30 })
    });
    setShowForm(false);
    setEditing(null);
    setForm({ name: '', description: '', price: '', duration: '30' });
    load();
  };

  const handleEdit = (s) => {
    setEditing(s.id);
    setForm({ name: s.name, description: s.description, price: s.price.toString(), duration: s.duration.toString() });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    await fetch(`${API_BASE}/business/services/${id}`, { method: 'DELETE', headers });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{t('services.title')}</h3>
        <button onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ name: '', description: '', price: '', duration: '30' }); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
          + {t('services.add')}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-md mb-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('services.name')}</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('services.price')}</label>
              <input type="number" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('services.duration')}</label>
              <input type="number" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('services.description')}</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" rows="2" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              {editing ? t('services.edit') : t('services.save')}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
              className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50">
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map(s => (
          <div key={s.id} className="bg-white p-5 rounded-xl shadow-md">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-semibold text-gray-900">{s.name}</h4>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(s)} className="text-blue-600 hover:text-blue-800">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button onClick={() => handleDelete(s.id)} className="text-red-600 hover:text-red-800">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
            {s.description && <p className="text-gray-600 text-sm mb-2">{s.description}</p>}
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-blue-600">${s.price.toFixed(2)}</span>
              <span className="text-gray-500">{s.duration} min</span>
            </div>
          </div>
        ))}
        {services.length === 0 && (
          <div className="col-span-full text-center py-8 text-gray-500">{t('services.no_services')}</div>
        )}
      </div>
    </div>
  );
}

function ProductsTab({ businessId, headers }) {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', stock: '0', image: '' });

  const load = () => {
    fetch(`${API_BASE}/business/${businessId}/products`, { headers })
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setProducts(data); });
  };

  useEffect(load, [businessId, headers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editing ? `${API_BASE}/business/products/${editing}` : `${API_BASE}/business/${businessId}/products`;
    const method = editing ? 'PUT' : 'POST';
    await fetch(url, {
      method,
      headers,
      body: JSON.stringify({ ...form, price: parseFloat(form.price) || 0, stock: parseInt(form.stock) || 0 })
    });
    setShowForm(false);
    setEditing(null);
    setForm({ name: '', description: '', price: '', stock: '0', image: '' });
    load();
  };

  const handleEdit = (p) => {
    setEditing(p.id);
    setForm({ name: p.name, description: p.description, price: p.price.toString(), stock: p.stock.toString(), image: p.image });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    await fetch(`${API_BASE}/business/products/${id}`, { method: 'DELETE', headers });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{t('products.title')}</h3>
        <button onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ name: '', description: '', price: '', stock: '0', image: '' }); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
          + {t('products.add')}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-md mb-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.name')}</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.price')}</label>
              <input type="number" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.stock')}</label>
              <input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.image')}</label>
              <input type="text" value={form.image} onChange={e => setForm({ ...form, image: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.description')}</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" rows="2" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              {editing ? t('products.edit') : t('products.save')}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
              className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50">
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map(p => (
          <div key={p.id} className="bg-white p-5 rounded-xl shadow-md">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-semibold text-gray-900">{p.name}</h4>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(p)} className="text-blue-600 hover:text-blue-800">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-800">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
            {p.description && <p className="text-gray-600 text-sm mb-2">{p.description}</p>}
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-green-600">${p.price.toFixed(2)}</span>
              <span className="text-gray-500">{t('products.stock')}: {p.stock}</span>
            </div>
          </div>
        ))}
        {products.length === 0 && (
          <div className="col-span-full text-center py-8 text-gray-500">{t('products.no_products')}</div>
        )}
      </div>
    </div>
  );
}

function CustomersTab({ businessId, headers }) {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/business/customers/${businessId}`, { headers })
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setCustomers(data); })
      .finally(() => setLoading(false));
  }, [businessId, headers]);

  if (loading) return <div className="text-center py-8 text-gray-500">{t('common.loading')}</div>;

  if (customers.length === 0) return <div className="bg-white p-8 rounded-xl shadow-md text-center text-gray-500">{t('dashboard.no_data')}</div>;

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3 text-left">{t('orders.customer_name')}</th>
              <th className="px-4 py-3 text-left">{t('orders.customer_phone')}</th>
              <th className="px-4 py-3 text-left">{t('dashboard.total_customers')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((c, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3">{c.phone}</td>
                <td className="px-4 py-3">{c.total_visits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AIToolsTab({ businessId, business, headers }) {
  const { t } = useTranslation();
  const [descResult, setDescResult] = useState('');
  const [improveText, setImproveText] = useState('');
  const [improvedResult, setImprovedResult] = useState('');
  const [priceResult, setPriceResult] = useState(null);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState('');

  const generateDescription = async () => {
    setLoading('desc');
    try {
      const res = await fetch(`${API_BASE}/ai/generate-description`, {
        method: 'POST', headers,
        body: JSON.stringify({ business_name: business.name, industry: business.industry })
      });
      const data = await res.json();
      setDescResult(data.description);
    } catch (e) { setDescResult('Error generating description'); }
    setLoading('');
  };

  const improveTextHandler = async () => {
    if (!improveText.trim()) return;
    setLoading('improve');
    try {
      const res = await fetch(`${API_BASE}/ai/improve-text`, {
        method: 'POST', headers,
        body: JSON.stringify({ text: improveText, type: 'text' })
      });
      const data = await res.json();
      setImprovedResult(data.improved);
    } catch (e) { setImprovedResult('Error'); }
    setLoading('');
  };

  const suggestPricing = async () => {
    setLoading('price');
    try {
      const res = await fetch(`${API_BASE}/ai/suggest-pricing`, {
        method: 'POST', headers,
        body: JSON.stringify({ industry: business.industry, item_name: 'General Service' })
      });
      const data = await res.json();
      setPriceResult(data);
    } catch (e) { setPriceResult(null); }
    setLoading('');
  };

  const summarizeDashboard = async () => {
    setLoading('summ');
    try {
      const res = await fetch(`${API_BASE}/ai/summarize-requests`, {
        method: 'POST', headers,
        body: JSON.stringify({ business_id: businessId })
      });
      const data = await res.json();
      setSummary(data.summary);
    } catch (e) { setSummary('Error summarizing'); }
    setLoading('');
  };

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="font-semibold text-gray-900 mb-3">{t('ai.generate_description')}</h3>
        <p className="text-sm text-gray-500 mb-3">{t('ai.description_hint')}</p>
        <button onClick={generateDescription} disabled={loading === 'desc'}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
          {loading === 'desc' ? t('ai.generating') : t('ai.generate_description')}
        </button>
        {descResult && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-700">{descResult}</div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="font-semibold text-gray-900 mb-3">{t('ai.improve_text')}</h3>
        <textarea value={improveText} onChange={e => setImproveText(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-blue-500 outline-none" rows="3" placeholder={t('ai.text_hint')} />
        <button onClick={improveTextHandler} disabled={loading === 'improve'}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
          {loading === 'improve' ? t('ai.generating') : t('ai.improve_text')}
        </button>
        {improvedResult && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-700">{improvedResult}</div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="font-semibold text-gray-900 mb-3">{t('ai.suggest_pricing')}</h3>
        <p className="text-sm text-gray-500 mb-3">{t('ai.suggest_hint')}</p>
        <button onClick={suggestPricing} disabled={loading === 'price'}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
          {loading === 'price' ? t('ai.generating') : t('ai.suggest_pricing')}
        </button>
        {priceResult && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm">
            <span className="font-bold text-lg">${priceResult.suggested_price}</span>
            <span className="text-gray-500 ml-2">{priceResult.currency}</span>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="font-semibold text-gray-900 mb-3">{t('ai.summarize')}</h3>
        <button onClick={summarizeDashboard} disabled={loading === 'summ'}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
          {loading === 'summ' ? t('ai.generating') : t('ai.summarize')}
        </button>
        {summary && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-700">{summary}</div>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;
