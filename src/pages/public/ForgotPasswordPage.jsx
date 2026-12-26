import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { getAuthErrorMessage } from '../../utils/authErrors';

export default function ForgotPasswordPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const submit = async (e) => {
    e.preventDefault();
    if (submitting || cooldown > 0) return;
    setErr('');
    setMsg('');
    setSubmitting(true);
    try {
      await resetPassword(email);
      setMsg(isHi ? 'रीसेट लिंक आपके ईमेल पर भेज दिया गया है।' : 'Password reset link sent to your email.');
      setCooldown(60);
    } catch (error) {
      setErr(getAuthErrorMessage(error, t));
      const lower = String(error?.message || '').toLowerCase();
      if (lower.includes('rate limit') || lower.includes('too many')) {
        setCooldown(60);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="kp-card p-6 sm:p-8 shadow-card">
        <h1 className="font-display text-2xl font-extrabold text-kp-text">
          {isHi ? 'पासवर्ड रीसेट करें' : 'Reset Password'}
        </h1>
        {msg && <div className="mt-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-700 dark:text-emerald-300">{msg}</div>}
        {err && <div className="mt-4 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">{err}</div>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label className="kp-label">{isHi ? 'पंजीकृत ईमेल' : 'Registered Email'}</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="kp-input" />
          </div>
          <button type="submit" disabled={submitting || cooldown > 0} className="kp-btn-primary w-full py-3">
            {cooldown > 0
              ? (isHi ? `पुनः प्रयास (${cooldown}s)` : `Wait ${cooldown}s to resend`)
              : submitting
                ? t('common.loading')
                : (isHi ? 'रीसेट लिंक भेजें' : 'Send Reset Link')}
          </button>
        </form>
        <Link to="/login" className="block text-center mt-5 text-xs font-semibold text-kp-brand hover:underline">
          ← {t('common.login')}
        </Link>
      </div>
    </div>
  );
}
