import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck, Users, RefreshCw, Info, Clock, CheckCircle2, XCircle, Tractor
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import CallButton from '../../components/common/CallButton';
import Modal from '../../components/common/Modal';
import { formatDateTime } from '../../utils/format';

/**
 * Admin-only Team, Role & Operator Application Approval Management.
 * Uses Supabase RLS + trigger `trg_prevent_role_self_escalation` +
 * `public.review_operator_application(...)` RPC.
 */
export default function TeamManagementPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data } = useData();
  const { showToast } = useToast();

  const [profiles, setProfiles] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadAll = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    const [profRes, appRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, role, full_name, phone, preferred_language, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('operator_applications')
        .select('*')
        .order('created_at', { ascending: false })
    ]);

    if (profRes.error) {
      showToast(profRes.error.message, 'error');
    } else {
      setProfiles(profRes.data || []);
    }

    if (!appRes.error) {
      setApplications(appRes.data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const changeRole = async (profileId, newRole) => {
    if (!isSupabaseConfigured || !supabase) {
      showToast(isHi ? 'भूमिका बदलने के लिए लाइव Supabase आवश्यक है।' : 'Connect live Supabase to modify roles.', 'info');
      return;
    }
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', profileId);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === profileId ? { ...p, role: newRole } : p)));
    showToast(isHi ? `भूमिका अपडेट हुई: ${t(`roles.${newRole}`)}` : `Role updated to ${newRole}`);
  };

  const reviewApplication = async (applicationId, decision, reason = null) => {
    if (!isSupabaseConfigured || !supabase) return;
    if (decision === 'approved') {
      const targetApp = applications.find((a) => a.id === applicationId);
      const hasPhone = Boolean(targetApp?.phone && String(targetApp.phone).trim());
      if (!hasPhone) {
        showToast(t('approval.missingPhoneError'), 'error', 5000);
        return;
      }
    }
    setBusyId(applicationId);
    const { error } = await supabase.rpc('review_operator_application', {
      p_application_id: applicationId,
      p_decision: decision,
      p_reason: reason || null
    });
    setBusyId(null);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    showToast(
      decision === 'approved' ? t('approval.adminApprovedToast') : t('approval.adminRejectedToast'),
      decision === 'approved' ? 'success' : 'info'
    );
    setRejectTarget(null);
    setRejectReason('');
    loadAll();
  };

  const pendingApps = applications.filter((a) => a.status === 'pending');
  const reviewedApps = applications.filter((a) => a.status !== 'pending');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-kp-brand" />
            <span>{isHi ? 'टीम और भूमिका प्रबंधन (Admin Only)' : 'Team & Role Management'}</span>
          </h1>
          <p className="text-xs text-kp-muted mt-0.5">
            {isHi
              ? 'लंबित ऑपरेटर आवेदन स्वीकृत/अस्वीकृत करें। एडमिन व स्टाफ भूमिकाएँ केवल यहीं से दी जाती हैं।'
              : 'Review pending Operator applications and manage roles. Admin and Staff remain internal authorized roles.'}
          </p>
        </div>
        {isSupabaseConfigured && (
          <button type="button" onClick={loadAll} className="kp-btn-secondary text-xs">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{isHi ? 'रीफ्रेश' : 'Refresh'}</span>
          </button>
        )}
      </div>

      {/* Pending Operator Applications Section */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-kp-border flex items-center justify-between gap-2 bg-kp-elevated/40">
          <h2 className="font-display font-bold text-base text-kp-text flex items-center gap-2">
            <Tractor className="w-4 h-4 text-kp-brand" />
            <span>{t('approval.adminSectionTitle')}</span>
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-700/40">
            {pendingApps.length} {t('approval.pendingCountLabel')}
          </span>
        </div>

        {!isSupabaseConfigured ? (
          <div className="p-5 text-xs text-kp-muted flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>Connect live Supabase and run migration <code>20261226000008_operator_approval.sql</code> to review real Operator applications.</span>
          </div>
        ) : pendingApps.length === 0 ? (
          <div className="p-6 text-center text-xs text-kp-muted flex flex-col items-center gap-1.5">
            <Clock className="w-5 h-5 text-kp-muted/70" />
            <span>{t('approval.noPendingApps')}</span>
          </div>
        ) : (
          <div className="divide-y divide-kp-border">
            {pendingApps.map((app) => (
              <div key={app.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-bold text-sm text-kp-text">{app.full_name || 'Applicant'}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      {t('approval.badgePending')}
                    </span>
                  </div>
                  <p className="text-xs text-kp-muted">
                    {app.email || '—'} • {app.phone || '—'}
                  </p>
                  <p className="text-[11px] text-kp-muted">
                    {t('approval.appliedOn')}: {formatDateTime(app.created_at, i18n.language)}
                  </p>
                  {!(app.phone && String(app.phone).trim()) && (
                    <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                      {t('approval.missingPhoneError')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {app.phone && <CallButton phone={app.phone} label="" size="sm" variant="secondary" />}
                  <button
                    type="button"
                    disabled={busyId === app.id || !(app.phone && String(app.phone).trim())}
                    title={!(app.phone && String(app.phone).trim()) ? t('approval.missingPhoneError') : ''}
                    onClick={() => reviewApplication(app.id, 'approved')}
                    className="kp-btn-primary text-xs py-2 px-3.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t('approval.approveBtn')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === app.id}
                    onClick={() => {
                      setRejectTarget(app);
                      setRejectReason('');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20 transition"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t('approval.rejectBtn')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {reviewedApps.length > 0 && (
          <div className="border-t border-kp-border px-5 py-3 bg-kp-elevated/25">
            <p className="text-[11px] font-bold uppercase tracking-wider text-kp-muted mb-2">
              {t('approval.recentReviewedLabel')}
            </p>
            <div className="space-y-1.5">
              {reviewedApps.slice(0, 5).map((app) => (
                <div key={app.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-kp-text">
                    {app.full_name} <span className="text-kp-muted">({app.email || '—'})</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      app.status === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-red-500/15 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {app.status === 'approved' ? t('approval.badgeApproved') : t('approval.badgeRejected')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Supabase Auth Profiles */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-kp-border flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-kp-text flex items-center gap-2">
            <Users className="w-4 h-4 text-kp-brand" />
            <span>{isHi ? 'पंजीकृत उपयोगकर्ता खाते (Supabase Profiles)' : 'Registered User Profiles'}</span>
          </h2>
        </div>

        {!isSupabaseConfigured ? (
          <div className="p-6 text-xs text-kp-muted flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>Live Supabase is not configured in this environment. Connect Supabase to manage real user roles.</span>
          </div>
        ) : profiles.length === 0 ? (
          <div className="p-8 text-center text-sm text-kp-muted">
            {loading ? t('common.loading') : (isHi ? 'कोई प्रोफ़ाइल नहीं मिली (एडमिन अनुमति जाँचें)।' : 'No profiles visible (verify your account has admin role).')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-kp-elevated text-kp-muted text-xs">
                <tr>
                  <th className="px-4 py-3">{isHi ? 'नाम' : 'Name'}</th>
                  <th className="px-4 py-3">{isHi ? 'मोबाइल' : 'Phone'}</th>
                  <th className="px-4 py-3">{isHi ? 'वर्तमान भूमिका' : 'Role'}</th>
                  <th className="px-4 py-3">{isHi ? 'भूमिका बदलें' : 'Assign Role'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kp-border">
                {profiles.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-kp-text">{p.full_name || '—'}</td>
                    <td className="px-4 py-3 text-xs text-kp-muted">{p.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-kp-soft text-kp-brand">
                        {t(`roles.${p.role}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={p.role}
                        onChange={(e) => changeRole(p.id, e.target.value)}
                        className="kp-input w-auto py-1.5 text-xs"
                      >
                        <option value="farmer">Farmer</option>
                        <option value="operator">Operator</option>
                        <option value="staff">Office Staff</option>
                        <option value="admin">Admin / Owner</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Operators Roster */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-kp-border">
          <h2 className="font-display font-bold text-base text-kp-text">
            {isHi ? 'ऑपरेटर निर्देशिका' : 'Operator Roster'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">{isHi ? 'नाम' : 'Name'}</th>
                <th className="px-4 py-3">{isHi ? 'कौशल' : 'Skills'}</th>
                <th className="px-4 py-3">{isHi ? 'संपर्क' : 'Contact'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {data.operators.map((op) => (
                <tr key={op.id}>
                  <td className="px-4 py-3 text-xs font-bold text-kp-brand">{op.operator_code}</td>
                  <td className="px-4 py-3 font-semibold text-kp-text">{op.full_name}</td>
                  <td className="px-4 py-3 text-xs text-kp-muted">{(op.skills || []).join(', ')}</td>
                  <td className="px-4 py-3">
                    <CallButton phone={op.phone} label={t('common.callOperator')} size="sm" variant="secondary" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Reason Modal (optional reason) */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={t('approval.rejectModalTitle')}
      >
        {rejectTarget && (
          <div className="space-y-4">
            <p className="text-sm text-kp-text">
              <strong>{rejectTarget.full_name}</strong> ({rejectTarget.email || '—'})
            </p>
            <div>
              <label className="kp-label">{t('approval.rejectionReasonLabel')}</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('approval.rejectReasonPlaceholder')}
                className="kp-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="kp-btn-secondary text-xs">
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={busyId === rejectTarget.id}
                onClick={() => reviewApplication(rejectTarget.id, 'rejected', rejectReason)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition"
              >
                <XCircle className="w-4 h-4" />
                <span>{t('approval.confirmRejectBtn')}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
