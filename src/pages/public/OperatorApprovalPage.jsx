import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock, XCircle, CheckCircle2, RefreshCw, LogOut, Sprout } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { BRAND } from '../../lib/brand';
import BrandLogo from '../../components/common/BrandLogo';
import CallButton from '../../components/common/CallButton';
import { formatDateTime } from '../../utils/format';

/**
 * Dedicated status screen for Operator applicants:
 *  - pending: "Awaiting Admin Approval"
 *  - rejected: Shows rejection status, optional rejection reason, and "Continue as Farmer" button
 *  - approved / role='operator': Automatically navigates to /operator
 */
export default function OperatorApprovalPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, refreshProfile, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const app = user?.operatorApplication;
  const status = user?.role === 'operator' ? 'approved' : (app?.status || 'pending');

  // Auto-redirect immediately if role is already upgraded to operator (or internal roles)
  useEffect(() => {
    if (!user) return;
    if (user.role === 'operator') navigate('/operator', { replace: true });
    else if (user.role === 'admin') navigate('/admin', { replace: true });
    else if (user.role === 'staff') navigate('/staff', { replace: true });
  }, [user, navigate]);

  const handleRefresh = async () => {
    setChecking(true);
    const updated = await refreshProfile();
    setChecking(false);
    if (updated?.role === 'operator') {
      showToast(t('approval.approvedRedirect'));
      navigate('/operator', { replace: true });
    } else if (updated?.operatorApplication?.status === 'rejected') {
      showToast(t('approval.stillRejected'), 'info');
    } else {
      showToast(t('approval.stillPending'), 'info');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const isRejected = status === 'rejected';
  const isApproved = status === 'approved';

  return (
    <div className="max-w-xl mx-auto px-4 py-10 sm:py-16">
      <div className="kp-card overflow-hidden shadow-card">
        {/* Dark green branded header */}
        <div className="kp-hero-banner rounded-none border-0 p-6 sm:p-8 space-y-3">
          <BrandLogo size="sm" variant="light" />
          <div className="flex items-center gap-3 pt-2">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                isRejected
                  ? 'bg-red-500/20 text-red-200 border border-red-400/35'
                  : isApproved
                  ? 'bg-white text-emerald-700'
                  : 'bg-white/15 text-emerald-100 border border-white/30'
              }`}
            >
              {isRejected ? (
                <XCircle className="w-7 h-7" />
              ) : isApproved ? (
                <CheckCircle2 className="w-7 h-7" />
              ) : (
                <Clock className="w-7 h-7" />
              )}
            </div>
            <div>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  isRejected
                    ? 'bg-red-500/25 text-red-100'
                    : isApproved
                    ? 'bg-white text-emerald-700'
                    : 'bg-amber-400/25 text-amber-100'
                }`}
              >
                {isRejected
                  ? t('approval.badgeRejected')
                  : isApproved
                  ? t('approval.badgeApproved')
                  : t('approval.badgePending')}
              </span>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1">
                {isRejected
                  ? t('approval.rejectedTitle')
                  : isApproved
                  ? t('approval.approvedTitle')
                  : t('approval.pendingTitle')}
              </h1>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <p className="text-sm text-kp-muted leading-relaxed">
            {isRejected
              ? t('approval.rejectedBody')
              : isApproved
              ? t('approval.approvedBody')
              : t('approval.pendingBody')}
          </p>

          {/* Applicant Summary */}
          <div className="rounded-xl bg-kp-elevated border border-kp-border p-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-kp-muted">{isHi ? 'आवेदक का नाम' : 'Applicant'}</span>
              <strong className="text-kp-text">{user?.full_name || '—'}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-kp-muted">{isHi ? 'ईमेल' : 'Email'}</span>
              <strong className="text-kp-text truncate">{user?.email || '—'}</strong>
            </div>
            {app?.created_at && (
              <div className="flex justify-between gap-2">
                <span className="text-kp-muted">{t('approval.appliedOn')}</span>
                <strong className="text-kp-text">{formatDateTime(app.created_at, i18n.language)}</strong>
              </div>
            )}
            {app?.reviewed_at && (
              <div className="flex justify-between gap-2">
                <span className="text-kp-muted">{t('approval.reviewedOn')}</span>
                <strong className="text-kp-text">{formatDateTime(app.reviewed_at, i18n.language)}</strong>
              </div>
            )}
          </div>

          {/* Optional Rejection Reason */}
          {isRejected && app?.rejection_reason && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300 space-y-1">
              <p className="font-bold">{t('approval.rejectionReasonLabel')}</p>
              <p className="leading-relaxed">{app.rejection_reason}</p>
            </div>
          )}

          {/* Primary Actions */}
          <div className="flex flex-col gap-3 pt-1">
            {!isRejected && (
              <button
                type="button"
                disabled={checking}
                onClick={handleRefresh}
                className="kp-btn-primary w-full py-3"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? t('common.loading') : t('approval.checkStatusBtn')}</span>
              </button>
            )}

            {isRejected && (
              <button
                type="button"
                onClick={() => navigate('/farmer')}
                className="kp-btn-primary w-full py-3"
              >
                <Sprout className="w-4 h-4" />
                <span>{t('approval.continueAsFarmerBtn')}</span>
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CallButton
                phone={BRAND.officePhone}
                label={t('common.callOffice')}
                variant="secondary"
                size="md"
                className="w-full"
              />
              <button
                type="button"
                onClick={handleLogout}
                className="kp-btn-secondary w-full py-2.5 text-red-600 dark:text-red-400 hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('common.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
