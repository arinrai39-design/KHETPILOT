import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, Mail, Sprout, Wrench, ClipboardList, LayoutDashboard, FlaskConical } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import BrandLogo from '../../components/common/BrandLogo';

export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { signIn, enterDemoRole, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const routeForUser = (profile) => {
    const role = profile?.role || 'farmer';
    if (role === 'operator') return '/operator';
    if (role === 'staff') return '/staff';
    if (role === 'admin') return '/admin';
    const appStatus = profile?.operatorApplication?.status;
    if (appStatus === 'pending' || appStatus === 'rejected') return '/operator-status';
    return '/farmer';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const profile = await signIn(email, password);
      const role = profile?.role || 'farmer';
      const target = routeForUser(profile);
      showToast(
        target === '/operator-status'
          ? t('approval.redirectToast')
          : (isHi ? `स्वागत है (${t(`roles.${role}`)})!` : `Signed in as ${t(`roles.${role}`)}!`)
      );
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err.message === 'SUPABASE_NOT_CONFIGURED'
          ? t('errors.supabaseMissing')
          : err.message || t('errors.loginFailed')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoEnter = (role) => {
    const persona = enterDemoRole(role);
    if (persona) {
      showToast(
        isHi ? `डेमो मोड: ${t(`roles.${role}`)}` : `Demo Sandbox: ${t(`roles.${role}`)}`,
        'info'
      );
      navigate(routeForUser(persona));
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-12 gap-8 items-start">
      <div className="md:col-span-6 kp-card p-6 sm:p-8 shadow-card">
        <BrandLogo size="md" showTagline />
        <h1 className="font-display text-2xl font-extrabold text-kp-text mt-6">{t('common.login')}</h1>
        <p className="text-sm text-kp-muted mt-1">
          {isHi ? 'अपने खाते में प्रवेश करें' : 'Sign in to access your KHETPILOT portal'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="kp-label">{isHi ? 'ईमेल पता' : 'Email Address'}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-kp-muted absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="kp-input pl-10"
                placeholder="name@example.com"
              />
            </div>
          </div>
          <div>
            <label className="kp-label">{isHi ? 'पासवर्ड' : 'Password'}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-kp-muted absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="kp-input pl-10"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-kp-brand font-semibold hover:underline">
              {isHi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
            </Link>
            <Link to="/register" className="text-kp-muted hover:text-kp-text font-medium">
              {t('common.register')}
            </Link>
          </div>
          <button type="submit" disabled={submitting} className="kp-btn-primary w-full py-3">
            {submitting ? t('common.loading') : t('common.login')}
          </button>
        </form>
      </div>

      {/* Clearly labeled Demo Sandbox Switcher (shown ONLY when live Supabase env is unset) */}
      <div className="md:col-span-6 space-y-4">
        {!isSupabaseConfigured ? (
          <div className="kp-card p-6 border-amber-500/40 bg-amber-500/5 space-y-4">
            <div className="flex items-start gap-3">
              <FlaskConical className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display font-bold text-base text-kp-text">
                  {isHi ? 'इंटरैक्टिव डेमो पोर्टल चुनें' : 'Explore Interactive Demo Portals'}
                </h2>
                <p className="text-xs text-kp-muted mt-1 leading-relaxed">
                  {isHi
                    ? 'लाइव Supabase अभी जुड़ा नहीं है। नीचे किसी भी भूमिका से पूरा प्लेटफॉर्म तुरंत जाँचें:'
                    : 'Live Supabase credentials are not set in .env yet. Preview any role portal locally with realistic Dharti Agri Rentals data:'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { role: 'farmer', icon: Sprout, desc: isHi ? 'आसान हिंदी मोबाइल UI' : 'Simple Hindi-first mobile UI' },
                { role: 'operator', icon: Wrench, desc: isHi ? 'मीटर, डीज़ल व फोटो मोड' : 'Meters, diesel & field photos' },
                { role: 'staff', icon: ClipboardList, desc: isHi ? 'कॉल, मिस्ड कॉल व बुकिंग' : 'Call desk, intake & queue' },
                { role: 'admin', icon: LayoutDashboard, desc: isHi ? 'कमांड सेंटर, EMI व सब्सिडी' : 'Command center & finance' }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleDemoEnter(item.role)}
                    className="text-left kp-card p-4 hover:border-kp-brand hover:bg-kp-soft transition group"
                  >
                    <Icon className="w-5 h-5 text-kp-brand mb-2" />
                    <p className="font-bold text-sm text-kp-text">{t(`roles.${item.role}`)}</p>
                    <p className="text-[11px] text-kp-muted mt-0.5">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="kp-card p-6 space-y-2">
            <h2 className="font-display font-bold text-base text-kp-text">
              {t('common.liveSupabase')}
            </h2>
            <p className="text-xs text-kp-muted leading-relaxed">
              {isHi
                ? 'यह ऐप आपके सुरक्षित Supabase Auth और PostgreSQL RLS डेटाबेस से जुड़ा है।'
                : 'This instance is authenticated directly against your hosted Supabase Auth & PostgreSQL RLS policies.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
