import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { API_BASE } from '../App';

function PublicBusinessPage() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBooking, setShowBooking] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/business/public/${slug}`)
      .then(r => r.json())
      .then(data => {
        if (data.business) setData(data);
        else setError('Business not found');
      })
      .catch(() => setError('Failed to load business'))
      .finally(() => setLoading(false));
  }, [slug]);

  const images = data?.business?.images ? JSON.parse(data.business.images) : [];

  if (loading) return <div className="text-center py-16 text-gray-500">{t('common.loading')}</div>;
  if (error) return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">🔗</div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Business Not Found</h2>
      <p className="text-gray-600 mb-4">The business page you're looking for doesn't exist.</p>
      <Link to="/" className="text-blue-600 font-medium hover:underline">{t('public.back_to_home')}</Link>
    </div>
  );

  const { business, services, products } = data;
  const workingHours = business.working_hours ? JSON.parse(business.working_hours) : {};

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
        {images.length > 0 && (
          <div className="h-64 bg-gray-200 overflow-hidden">
            <img src={images[0]} alt={business.name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">{business.name}</h1>
              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                {business.industry}
              </span>
            </div>
          </div>
          {business.description && (
            <p className="text-gray-600 mb-6 text-lg">{business.description}</p>
          )}

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">{t('public.working_hours')}</h3>
              <div className="space-y-1">
                {Object.entries(workingHours).map(([day, hours]) => (
                  <div key={day} className="flex justify-between text-sm">
                    <span className="capitalize text-gray-600">{day}</span>
                    <span className={hours === 'closed' ? 'text-red-500' : 'text-gray-800'}>
                      {hours || '-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            {services && services.length > 0 && (
              <button onClick={() => { setShowBooking(true); setShowOrder(false); }}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-xl font-medium hover:shadow-lg transition">
                {t('public.book_appointment')}
              </button>
            )}
            {products && products.length > 0 && (
              <button onClick={() => { setShowOrder(true); setShowBooking(false); setSelectedProduct(null); }}
                className="px-6 py-3 border-2 border-blue-600 text-blue-600 rounded-xl font-medium hover:bg-blue-50 transition">
                {t('public.order_now')}
              </button>
            )}
          </div>
        </div>
      </div>

      {services && services.length > 0 && !showBooking && !showOrder && (
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('public.our_services')}</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {services.map(s => (
              <div key={s.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition">
                <h3 className="font-semibold text-gray-900 text-lg">{s.name}</h3>
                {s.description && <p className="text-gray-600 text-sm mt-1">{s.description}</p>}
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xl font-bold text-blue-600">${s.price.toFixed(2)}</span>
                  <span className="text-sm text-gray-500">{s.duration} min</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {products && products.length > 0 && !showBooking && !showOrder && (
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('public.our_products')}</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map(p => (
              <div key={p.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition">
                <h3 className="font-semibold text-gray-900">{p.name}</h3>
                {p.description && <p className="text-gray-600 text-sm mt-1">{p.description}</p>}
                <div className="flex justify-between items-center mt-3">
                  <span className="text-lg font-bold text-green-600">${p.price.toFixed(2)}</span>
                  <button onClick={() => { setSelectedProduct(p); setShowOrder(true); setShowBooking(false); }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition">
                    {t('products.order')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showBooking && <BookingForm slug={slug} services={services} business={business} onClose={() => setShowBooking(false)} />}
      {showOrder && <OrderForm slug={slug} products={products} preselected={selectedProduct} onClose={() => { setShowOrder(false); setSelectedProduct(null); }} />}
    </div>
  );
}

function BookingForm({ slug, services, business, onClose }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ customer_name: '', customer_phone: '', service_id: '', preferred_time: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, business_slug: slug })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit');
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="text-4xl mb-4">✅</div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">{t('appointments.submitted')}</h3>
        <p className="text-gray-600 mb-4">The business owner will review and confirm your appointment.</p>
        <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition">
          {t('common.back')}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{t('appointments.book_title')}</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.customer_name')}</label>
            <input type="text" required value={form.customer_name}
              onChange={e => setForm({ ...form, customer_name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.customer_phone')}</label>
            <input type="tel" required value={form.customer_phone}
              onChange={e => setForm({ ...form, customer_phone: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.select_service')}</label>
            <select value={form.service_id}
              onChange={e => setForm({ ...form, service_id: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">{t('common.optional')}</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name} - ${s.price}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.preferred_time')}</label>
            <input type="datetime-local" required value={form.preferred_time}
              onChange={e => setForm({ ...form, preferred_time: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.message')}</label>
          <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" rows="2" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-lg font-medium hover:shadow-lg transition disabled:opacity-50">
          {loading ? t('common.loading') : t('appointments.submit_btn')}
        </button>
      </form>
    </div>
  );
}

function OrderForm({ slug, products, preselected, onClose }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    product_id: preselected ? preselected.id : '',
    quantity: 1
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedProduct = products.find(p => p.id === parseInt(form.product_id));
  const total = selectedProduct ? selectedProduct.price * form.quantity : 0;

  useEffect(() => {
    if (preselected) setForm(f => ({ ...f, product_id: preselected.id }));
  }, [preselected]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, business_slug: slug, quantity: parseInt(form.quantity) || 1 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit');
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="text-4xl mb-4">🛒</div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">{t('orders.submitted')}</h3>
        <p className="text-gray-600 mb-4">The business owner will review and confirm your order.</p>
        <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition">
          {t('common.back')}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{t('orders.place_title')}</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('orders.customer_name')}</label>
            <input type="text" required value={form.customer_name}
              onChange={e => setForm({ ...form, customer_name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('orders.customer_phone')}</label>
            <input type="tel" required value={form.customer_phone}
              onChange={e => setForm({ ...form, customer_phone: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('orders.product')}</label>
            <select required value={form.product_id}
              onChange={e => setForm({ ...form, product_id: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">{t('common.required')}</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} - ${p.price}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('orders.quantity')}</label>
            <input type="number" min="1" required value={form.quantity}
              onChange={e => setForm({ ...form, quantity: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        {selectedProduct && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex justify-between text-sm text-gray-600">
              <span>{selectedProduct.name} x {form.quantity}</span>
              <span className="font-bold text-lg text-gray-900">${total.toFixed(2)}</span>
            </div>
          </div>
        )}
        <button type="submit" disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-700 text-white rounded-lg font-medium hover:shadow-lg transition disabled:opacity-50">
          {loading ? t('common.loading') : t('orders.submit_btn')}
        </button>
      </form>
    </div>
  );
}

export default PublicBusinessPage;
