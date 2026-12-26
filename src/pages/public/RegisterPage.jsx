import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sprout, Tractor, CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck, Info } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import BrandLogo from '../../components/common/BrandLogo';
import { isValidIndianPhone, normalizeIndianPhone } from '../../utils/phone';

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { signUp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Step 1: Choose account type ('farmer' | 'operator' ONLY)
  // Admin and Staff are authorized internal accounts and never publicly selectable.
  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState('farmer');

  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const accountOptions = [
    {
      id: 'farmer',
      icon: Sprout,
      title: t('auth.accountFarmerTitle'),
      subtitle: t('auth.accountFarmerDesc'),
      highlights: [
        t('auth.accountFarmerPoint1'),
        t('auth.accountFarmerPoint2'),
        t('auth.accountFarmerPoint3')
      ]
    },
    {
      id: 'operator',
      icon: Tractor,
      title: t('auth.accountOperatorTitle'),
      subtitle: t('auth.accountOperatorDesc'),
      highlights: [
        t('auth.accountOperatorPoint1'),
        t('auth.accountOperatorPoint2'),
        t('auth.accountOperatorPoint3')
      ]
    }
  ];

  const selectedOption = accountOptions.find((o) => o.id === accountType) || accountOptions[0];
  const SelectedIcon = selectedOption.icon;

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
        language: i18n.language === 'en' ? 'en' : 'hi',
        requestedAccountType: accountType
      });

      if (accountType === 'operator') {
        showToast(t('auth.operatorPendingToast'), 'info', 6000);
      } else {
        showToast(isHi ? 'किसान खाता बन गया! कृपया लॉग इन करें।' : 'Farmer account created! Please sign in.');
      }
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

  if (step === 1) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
        <div className="kp-card overflow-hidden shadow-card">
          {/* Dark green branded header strip */}
          <div className="kp-hero-banner rounded-none border-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <BrandLogo size="sm" variant="light" />
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white pt-1">
                {t('auth.chooseAccountType')}
              </h1>
              <p className="text-xs sm:text-sm text-[#D5EADB] max-w-lg">
                {t('auth.chooseAccountSub')}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold text-white self-start sm:self-center shrink-0">
              {isHi ? 'चरण 1 / 2' : 'Step 1 of 2'}
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Selectable Farmer & Operator Cards */}
            <div className="grid sm:grid-cols-2 gap-4">
              {accountOptions.map((opt) => {
                const Icon = opt.icon;
                const active = accountType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAccountType(opt.id)}
                    className={`relative text-left rounded-2xl p-5 border-2 transition-all duration-150 flex flex-col gap-4 focus:outline-none focus:ring-2 focus:ring-emerald-400 ${
                      active
                        ? 'border-[#059669] dark:border-[#10B981] bg-kp-soft shadow-sm -translate-y-0.5'
                        : 'border-kp-border bg-kp-surface hover:border-emerald-400/50 hover:bg-kp-elevated/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition ${
                          active
                            ? 'bg-[#059669] text-white'
                            : 'bg-kp-elevated text-kp-brand'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition shrink-0 ${
                          active
                            ? 'bg-[#059669] border-[#059669] text-white'
                            : 'border-kp-border bg-kp-surface'
                        }`}
                      >
                        {active && <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-extrabold text-kp-text">
                        {opt.title}
                      </h2>
                      <p className="text-xs text-kp-muted mt-1 leading-relaxed">
                        {opt.subtitle}
                      </p>
                    </div>

                    <ul className="space-y-1.5 pt-2 border-t border-kp-border/70">
                      {opt.highlights.map((pt) => (
                        <li key={pt} className="text-xs font-medium text-kp-text flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? 'bg-[#059669] dark:bg-[#10B981]' : 'bg-kp-muted/50'}`} />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {/* Security notice: Admin & Staff are internal only */}
            <div className="rounded-xl bg-kp-elevated border border-kp-border px-4 py-3 flex items-start gap-2.5 text-xs text-kp-muted">
              <ShieldCheck className="w-4 h-4 text-kp-brand shrink-0 mt-0.5" />
              <span>{t('auth.internalRolesNote')}</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs text-kp-muted">
                {isHi ? 'पहले से खाता है?' : 'Already have an account?'}{' '}
                <Link to="/login" className="text-kp-brand font-bold hover:underline">
                  {t('common.login')}
                </Link>
              </p>
              <button
                type="button"
                disabled={!accountType}
                onClick={() => setStep(2)}
                className="kp-btn-primary px-6 py-3 text-sm sm:min-w-[180px]"
              >
                <span>{t('auth.continueBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-12">
      <div className="kp-card p-6 sm:p-8 shadow-card">
        <div className="flex items-center justify-between gap-2 mb-5">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-kp-muted hover:text-kp-text transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('auth.changeAccountType')}</span>
          </button>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-kp-soft text-kp-brand">
            {isHi ? 'चरण 2 / 2' : 'Step 2 of 2'}
          </span>
        </div>

        {/* Selected Account Type Pill */}
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-3 mb-5 border border-emerald-200 dark:border-emerald-700/40">
          <div className="w-9 h-9 rounded-lg bg-[#059669] text-white flex items-center justify-center shrink-0">
            <SelectedIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {t('auth.selectedAccountLabel')}
            </p>
            <p className="font-display font-bold text-sm text-kp-text truncate">{selectedOption.title}</p>
          </div>
        </div>

        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('common.register')}</h1>
        <p className="text-xs text-kp-muted mt-1">
          {t('auth.formSubtitle')}
        </p>

        {accountType === 'operator' && (
          <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t('auth.operatorApprovalNote')}</span>
          </div>
        )}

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
              placeholder={accountType === 'operator' ? 'operator@example.com' : 'farmer@example.com'}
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
