import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Tractor, ArrowLeft, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { BRAND } from '../../lib/brand';
import { formatINR, todayISO } from '../../utils/format';
import { toCanonicalAcres } from '../../utils/units';
import CallButton from '../../components/common/CallButton';

export default function FarmerBook() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, createBooking, addField } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const farmer = farmerId ? data.farmers.find((f) => f.id === farmerId) : null;
  const myFields = farmerId ? data.fields.filter((fld) => fld.farmer_id === farmerId) : [];
  const village = data.villages.find((v) => v.id === (farmer?.village_id || user?.village_id)) || data.villages[0];

  const [step, setStep] = useState(1);
  const [machineTypeId, setMachineTypeId] = useState('');
  const [fieldId, setFieldId] = useState(myFields[0]?.id || '');
  const [crop, setCrop] = useState('Soybean');
  const [preferredDate, setPreferredDate] = useState(todayISO());
  const [estimatedHours, setEstimatedHours] = useState(3);
  const [showNewField, setShowNewField] = useState(myFields.length === 0);
  const [newField, setNewField] = useState({ field_name: '', reported_area: '', reported_unit: 'bigha' });
  const [submittedBooking, setSubmittedBooking] = useState(null);

  const selectedMachine = data.machine_types.find((m) => m.id === machineTypeId);
  const selectedField = data.fields.find((f) => f.id === fieldId);

  const handleSaveNewField = async () => {
    const area = Number(newField.reported_area);
    if (!newField.field_name.trim() || !area || area <= 0) {
      showToast(t('errors.invalidArea'), 'error');
      return;
    }
    try {
      const created = await addField({
        farmer_id: farmerId,
        village_id: village?.id,
        field_name: newField.field_name.trim(),
        reported_area: area,
        reported_unit: newField.reported_unit,
        current_crop: crop
      });
      if (created) {
        setFieldId(created.id);
        setShowNewField(false);
        showToast(isHi ? 'नया खेत सहेजा गया!' : 'New field saved!');
      }
    } catch (err) {
      showToast(err.message || t('errors.requiredField'), 'error');
    }
  };

  const handleConfirm = async () => {
    const units = selectedMachine?.billing_unit === 'hour'
      ? Number(estimatedHours || 2)
      : Number(selectedField?.area_acres || 2);
    try {
      const created = await createBooking({
        farmer_id: farmerId,
        farmer_name: farmer?.full_name || user?.full_name,
        farmer_phone: farmer?.phone || user?.phone,
        village_id: selectedField?.village_id || village?.id,
        field_id: selectedField?.id || null,
        machine_type_id: machineTypeId,
        crop,
        preferred_date: preferredDate,
        estimated_units: units,
        source: 'website',
        status: 'new'
      });
      setSubmittedBooking(created);
    } catch (err) {
      showToast(err.message || t('errors.requiredField'), 'error');
    }
  };

  if (submittedBooking) {
    return (
      <div className="kp-card p-6 text-center space-y-5 shadow-card">
        <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('farmer.bookingSuccessTitle')}</h1>
        <p className="text-sm text-kp-muted leading-relaxed">{t('farmer.bookingSuccessBody')}</p>
        <div className="rounded-xl bg-kp-soft p-4 text-left text-sm space-y-1.5">
          <p><strong>{isHi ? 'बुकिंग कोड:' : 'Booking Code:'}</strong> {submittedBooking.booking_code}</p>
          <p><strong>{isHi ? 'मशीन:' : 'Machine:'}</strong> {isHi ? selectedMachine?.name_hi : selectedMachine?.name_en}</p>
          <p><strong>{t('farmer.preferredDate')}:</strong> {preferredDate}</p>
          <p><strong>{isHi ? 'अनुमानित राशि:' : 'Estimated Amount:'}</strong> {formatINR(submittedBooking.estimated_amount)}</p>
        </div>
        <div className="flex flex-col gap-3">
          <button type="button" onClick={() => navigate('/farmer/bookings')} className="kp-btn-primary py-3.5 text-base min-h-[52px]">
            {t('nav.myBookings')}
          </button>
          <CallButton phone={BRAND.officePhone} label={t('farmer.callForHelp')} variant="secondary" size="lg" className="w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-kp-brand">{isHi ? `चरण ${step} / 5` : `Step ${step} of 5`}</p>
          <h1 className="font-display text-xl font-extrabold text-kp-text">
            {t(`farmer.bookStep${step}`)}
          </h1>
        </div>
        <CallButton phone={BRAND.officePhone} label={isHi ? 'मदद' : 'Help'} variant="secondary" size="sm" />
      </div>

      {/* Progress Bar */}
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className={`h-2 rounded-full transition ${n <= step ? 'bg-kp-brand' : 'bg-kp-border'}`} />
        ))}
      </div>

      <div className="kp-card p-5 space-y-4">
        {step === 1 && (
          <div className="space-y-3">
            {data.machine_types.map((mt) => (
              <button
                key={mt.id}
                type="button"
                onClick={() => setMachineTypeId(mt.id)}
                className={`w-full text-left rounded-2xl p-4 border-2 flex items-center gap-4 transition min-h-[76px] ${
                  machineTypeId === mt.id ? 'border-kp-brand bg-kp-soft' : 'border-kp-border bg-kp-surface'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-kp-brand/15 text-kp-brand flex items-center justify-center shrink-0">
                  <Tractor className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-base text-kp-text">{isHi ? mt.name_hi : mt.name_en}</p>
                  <p className="text-xs text-kp-muted mt-0.5">{isHi ? mt.inclusions_hi : mt.inclusions_en}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display font-extrabold text-kp-brand">{formatINR(mt.rate_amount)}</p>
                  <p className="text-[11px] text-kp-muted">/ {mt.billing_unit === 'hour' ? t('common.hour') : t('common.acre')}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            {myFields.map((fld) => (
              <button
                key={fld.id}
                type="button"
                onClick={() => { setFieldId(fld.id); setShowNewField(false); }}
                className={`w-full text-left rounded-2xl p-4 border-2 transition ${
                  fieldId === fld.id && !showNewField ? 'border-kp-brand bg-kp-soft' : 'border-kp-border'
                }`}
              >
                <p className="font-bold text-base text-kp-text">{fld.field_name}</p>
                <p className="text-xs text-kp-muted mt-0.5">
                  {fld.reported_area} {t(`common.${fld.reported_unit}`)} ({fld.area_acres} {t('common.acre')})
                </p>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowNewField((v) => !v)}
              className="kp-btn-secondary w-full py-3"
            >
              <Plus className="w-4 h-4" />
              <span>{t('farmer.addNewField')}</span>
            </button>

            {showNewField && (
              <div className="rounded-xl bg-kp-elevated p-4 space-y-3 border border-kp-border">
                <input
                  type="text"
                  placeholder={t('farmer.fieldName')}
                  value={newField.field_name}
                  onChange={(e) => setNewField({ ...newField, field_name: e.target.value })}
                  className="kp-input"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    placeholder={t('farmer.areaValue')}
                    value={newField.reported_area}
                    onChange={(e) => setNewField({ ...newField, reported_area: e.target.value })}
                    className="kp-input"
                  />
                  <select
                    value={newField.reported_unit}
                    onChange={(e) => setNewField({ ...newField, reported_unit: e.target.value })}
                    className="kp-input"
                  >
                    <option value="bigha">{t('common.bigha')}</option>
                    <option value="acre">{t('common.acre')}</option>
                  </select>
                </div>
                {newField.reported_area && (
                  <p className="text-xs text-kp-muted">
                    {t('farmer.convertedAcres')}: <strong>{toCanonicalAcres(newField.reported_area, newField.reported_unit, village?.bigha_to_acre_factor)}</strong> {t('common.acre')}
                  </p>
                )}
                <button type="button" onClick={handleSaveNewField} className="kp-btn-primary w-full py-2.5">
                  {t('common.save')}
                </button>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'Soybean', label: t('farmer.soybean') },
              { id: 'Wheat', label: t('farmer.wheat') },
              { id: 'Gram', label: t('farmer.gram') },
              { id: 'Maize', label: t('farmer.maize') }
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCrop(c.id)}
                className={`rounded-2xl p-5 font-bold text-lg border-2 min-h-[76px] transition ${
                  crop === c.id ? 'border-kp-brand bg-kp-soft text-kp-primary dark:text-kp-brand' : 'border-kp-border text-kp-text'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div>
              <label className="kp-label">{t('farmer.preferredDate')}</label>
              <input
                type="date"
                min={todayISO()}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="kp-input text-base py-3"
              />
            </div>
            {selectedMachine?.billing_unit === 'hour' && (
              <div>
                <label className="kp-label">{isHi ? 'अनुमानित घंटे' : 'Estimated Hours'}</label>
                <input
                  type="number"
                  min="1"
                  max="16"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                  className="kp-input text-base py-3"
                />
              </div>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-kp-soft p-4 space-y-2 border border-kp-brand/20">
              <div className="flex justify-between"><span className="text-kp-muted">{isHi ? 'मशीन:' : 'Machine:'}</span><strong>{isHi ? selectedMachine?.name_hi : selectedMachine?.name_en}</strong></div>
              <div className="flex justify-between"><span className="text-kp-muted">{isHi ? 'खेत:' : 'Field:'}</span><strong>{selectedField?.field_name || village?.name}</strong></div>
              <div className="flex justify-between"><span className="text-kp-muted">{t('common.crop')}:</span><strong>{crop}</strong></div>
              <div className="flex justify-between"><span className="text-kp-muted">{t('farmer.preferredDate')}:</span><strong>{preferredDate}</strong></div>
              <div className="flex justify-between pt-2 border-t border-kp-border">
                <span className="font-bold">{isHi ? 'दर:' : 'Rate:'}</span>
                <strong className="text-kp-brand">
                  {formatINR(selectedMachine?.rate_amount)} / {selectedMachine?.billing_unit === 'hour' ? t('common.hour') : t('common.acre')}
                </strong>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        {step > 1 && (
          <button type="button" onClick={() => setStep((s) => s - 1)} className="kp-btn-secondary py-3.5 px-5 min-h-[52px]">
            <ArrowLeft className="w-4 h-4" />
            <span>{t('common.back')}</span>
          </button>
        )}
        {step < 5 ? (
          <button
            type="button"
            disabled={(step === 1 && !machineTypeId) || (step === 2 && !fieldId && myFields.length > 0)}
            onClick={() => setStep((s) => s + 1)}
            className="kp-btn-primary flex-1 py-3.5 text-base min-h-[52px]"
          >
            {t('common.next')}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleConfirm}
            className="kp-btn-primary flex-1 py-3.5 text-base min-h-[52px]"
          >
            {t('farmer.confirmBookingBtn')}
          </button>
        )}
      </div>
    </div>
  );
}
