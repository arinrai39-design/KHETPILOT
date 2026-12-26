import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { isValidIndianPhone, normalizeIndianPhone } from '../../utils/phone';

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { signUp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidIndianPhone(form.phone)) {
      setError(t('errors.invalidPhone'));
      return;
    }
    if (form.password.length < 8) {
      setError(isHi ? 'पासवर्ड कम से कम 8 अक्षरों का रखें।' : 'Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await signUp({
        fullName: form.fullName,
        phone: normalizeIndianPhone(form.phone),
        email: form.email,
        password: form.password,
        language: i18n.language === 'en' ? 'en' : 'hi'
      });
      showToast(isHi ? 'खाता बन गया! कृपया लॉग इन करें।' : 'Farmer account created! Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(
        err.message === 'SUPABASE_NOT_CONFIGURED'
          ? t('errors.supabaseMissing')
          : err.message
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="kp-card p-6 sm:p-8 shadow-card">
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('common.register')}</h1>
        <p className="text-xs text-kp-muted mt-1">
          {isHi
            ? 'नए खाते केवल किसान (Farmer) भूमिका में बनते हैं। एडमिन/स्टाफ अनुमति सुरक्षित डेटाबेस द्वारा दी जाती है।'
            : 'Public registration creates Farmer accounts only. Privileged roles are assigned securely by Admin.'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="kp-label">{isHi ? 'पूरा नाम' : 'Full Name'}</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="kp-input"
              placeholder={isHi ? 'जैसे: रामलाल पाटीदार' : 'e.g., Ramlal Patidar'}
            />
          </div>
          <div>
            <label className="kp-label">{isHi ? 'मोबाइल नंबर (+91)' : 'Mobile Number (+91)'}</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="kp-input"
              placeholder="9826012345"
            />
          </div>
          <div>
            <label className="kp-label">{isHi ? 'ईमेल' : 'Email'}</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="kp-input"
              placeholder="farmer@example.com"
            />
          </div>
          <div>
            <label className="kp-label">{isHi ? 'पासवर्ड (कम से कम 8 अक्षर)' : 'Password (min 8 chars)'}</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="kp-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="kp-btn-primary w-full py-3">
            {submitting ? t('common.loading') : t('common.register')}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-kp-muted">
          {isHi ? 'पहले से खाता है?' : 'Already have an account?'}{' '}
          <Link to="/login" className="text-kp-brand font-semibold hover:underline">{t('common.login')}</Link>
        </p>
      </div>
    </div>
  );
}
