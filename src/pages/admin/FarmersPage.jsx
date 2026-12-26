import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, UserPlus } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import CallButton from '../../components/common/CallButton';
import WhatsAppButton from '../../components/common/WhatsAppButton';
import Modal from '../../components/common/Modal';
import { buildPaymentReminderMessage, formatPhoneDisplay, isValidIndianPhone, normalizeIndianPhone } from '../../utils/phone';
import { formatINR } from '../../utils/format';

export default function FarmersPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, addFarmer, getFarmerBalance } = useData();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [villageFilter, setVillageFilter] = useState('all');
  const [openAdd, setOpenAdd] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [form, setForm] = useState({ full_name: '', phone: '', village_id: data.villages[0]?.id || '', address: '', notes: '' });

  const filtered = data.farmers.filter((f) => {
    const matchQ = !query || f.full_name.toLowerCase().includes(query.toLowerCase()) || f.phone.includes(query);
    const matchV = villageFilter === 'all' || f.village_id === villageFilter;
    return matchQ && matchV;
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!isValidIndianPhone(form.phone)) {
      showToast(t('errors.invalidPhone'), 'error');
      return;
    }
    const normalized = normalizeIndianPhone(form.phone);
    if (data.farmers.some((f) => f.phone === normalized)) {
      showToast(isHi ? 'यह मोबाइल नंबर पहले से दर्ज है!' : 'Duplicate farmer phone number.', 'error');
      return;
    }
    addFarmer({ ...form, phone: normalized });
    showToast(isHi ? 'नया किसान पंजीकृत हुआ!' : 'Farmer registered successfully!');
    setOpenAdd(false);
    setForm({ full_name: '', phone: '', village_id: data.villages[0]?.id || '', address: '', notes: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.farmers')} (360°)</h1>
          <p className="text-xs text-kp-muted mt-0.5">{data.farmers.length} {isHi ? 'किसान रिकॉर्ड (1,200+ स्केल तैयार)' : 'registered profiles'}</p>
        </div>
        <button type="button" onClick={() => setOpenAdd(true)} className="kp-btn-primary">
          <UserPlus className="w-4 h-4" />
          <span>{t('common.add')}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-kp-muted absolute left-3.5 top-3" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('common.search')} className="kp-input pl-10" />
        </div>
        <select value={villageFilter} onChange={(e) => setVillageFilter(e.target.value)} className="kp-input w-auto min-w-[160px]">
          <option value="all">{t('common.all')} {t('common.village')}</option>
          {data.villages.map((v) => <option key={v.id} value={v.id}>{isHi ? v.name_hi : v.name}</option>)}
        </select>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((f) => {
          const village = data.villages.find((v) => v.id === f.village_id);
          const bal = getFarmerBalance(f.id);
          const flds = data.fields.filter((fl) => fl.farmer_id === f.id);
          return (
            <div key={f.id} className="kp-card p-5 space-y-3 hover:border-kp-brand/50 cursor-pointer" onClick={() => setSelectedFarmer(f)}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-kp-brand">{f.farmer_code}</p>
                  <h2 className="font-display font-bold text-base text-kp-text">{f.full_name}</h2>
                  <p className="text-xs text-kp-muted">{isHi ? village?.name_hi : village?.name} • {formatPhoneDisplay(f.phone)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-kp-muted">{t('farmer.outstandingBalance')}</p>
                  <p className={`font-display font-extrabold text-sm ${bal > 0 ? 'text-red-600 dark:text-red-400' : 'text-kp-brand'}`}>{formatINR(bal)}</p>
                </div>
              </div>
              <p className="text-xs text-kp-muted">{flds.length} {isHi ? 'खेत दर्ज' : 'saved fields'} • {flds.reduce((s, x) => s + Number(x.area_acres || 0), 0).toFixed(2)} {t('common.acre')}</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-kp-border">
                <CallButton phone={f.phone} label={t('common.callNow')} size="sm" />
                <WhatsAppButton
                  phone={f.phone}
                  message={buildPaymentReminderMessage({ farmerName: f.full_name, balance: bal, village: village?.name_hi })}
                  size="sm"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Farmer Modal */}
      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title={isHi ? 'नया किसान जोड़ें' : 'Register New Farmer'}>
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="kp-label">{isHi ? 'पूरा नाम' : 'Full Name'}</label>
            <input required className="kp-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="kp-label">{isHi ? 'मोबाइल (+91)' : 'Mobile (+91)'}</label>
            <input required type="tel" className="kp-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="kp-label">{t('common.village')}</label>
            <select className="kp-input" value={form.village_id} onChange={(e) => setForm({ ...form, village_id: e.target.value })}>
              {data.villages.map((v) => <option key={v.id} value={v.id}>{isHi ? v.name_hi : v.name}</option>)}
            </select>
          </div>
          <div>
            <label className="kp-label">{isHi ? 'पता' : 'Address'}</label>
            <input className="kp-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <button type="submit" className="kp-btn-primary w-full py-3">{t('common.save')}</button>
        </form>
      </Modal>

      {/* Farmer 360 Detail Modal */}
      <Modal open={Boolean(selectedFarmer)} onClose={() => setSelectedFarmer(null)} title={selectedFarmer?.full_name || 'Farmer 360'} maxWidth="max-w-xl">
        {selectedFarmer && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <CallButton phone={selectedFarmer.phone} label={t('common.callFarmer')} showNumber size="md" />
              <WhatsAppButton phone={selectedFarmer.phone} label={t('common.whatsapp')} size="md" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-kp-muted uppercase mb-2">{isHi ? 'दर्ज खेत' : 'Saved Fields'}</h4>
              {data.fields.filter((fl) => fl.farmer_id === selectedFarmer.id).map((fl) => (
                <div key={fl.id} className="rounded-xl bg-kp-elevated p-3 mb-2 text-xs flex justify-between">
                  <strong>{fl.field_name}</strong>
                  <span>{fl.reported_area} {fl.reported_unit} ({fl.area_acres} ac)</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="font-bold text-xs text-kp-muted uppercase mb-2">{isHi ? 'डिजिटल खाता (Digital Khata)' : 'Recent Ledger'}</h4>
              {data.farmer_ledger.filter((l) => l.farmer_id === selectedFarmer.id).slice(0, 6).map((l) => (
                <div key={l.id} className="flex justify-between py-2 border-b border-kp-border text-xs">
                  <span>{isHi ? l.description_hi : l.description_en}</span>
                  <strong className={l.debit > 0 ? 'text-red-600' : 'text-emerald-600'}>
                    {l.debit > 0 ? `+${formatINR(l.debit)}` : `−${formatINR(l.credit)}`}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
