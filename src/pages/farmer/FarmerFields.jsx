import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Plus, Crosshair } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { toCanonicalAcres } from '../../utils/units';
import FieldLocationPickerModal from '../../components/tracking/FieldLocationPickerModal';

export default function FarmerFields() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, addField, updateFieldLocation } = useData();
  const { showToast } = useToast();

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const farmer = farmerId ? data.farmers.find((f) => f.id === farmerId) : null;
  const village = data.villages.find((v) => v.id === (farmer?.village_id || user?.village_id)) || data.villages[0];
  const myFields = farmerId ? data.fields.filter((f) => f.farmer_id === farmerId) : [];

  const [form, setForm] = useState({ field_name: '', reported_area: '', reported_unit: 'bigha', current_crop: 'Soybean' });
  const [adding, setAdding] = useState(false);
  const [pinTarget, setPinTarget] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    const area = Number(form.reported_area);
    if (!form.field_name.trim() || !area || area <= 0) {
      showToast(t('errors.invalidArea'), 'error');
      return;
    }
    try {
      await addField({
        farmer_id: farmerId,
        village_id: village?.id,
        field_name: form.field_name.trim(),
        reported_area: area,
        reported_unit: form.reported_unit,
        current_crop: form.current_crop
      });
      setForm({ field_name: '', reported_area: '', reported_unit: 'bigha', current_crop: 'Soybean' });
      setAdding(false);
      showToast(isHi ? 'खेत जोड़ दिया गया!' : 'Field added successfully!');
    } catch (err) {
      showToast(err.message || t('errors.requiredField'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-extrabold text-kp-text">{t('nav.myFields')}</h1>
        <button type="button" onClick={() => setAdding((v) => !v)} className="kp-btn-primary text-xs py-2">
          <Plus className="w-4 h-4" />
          <span>{t('farmer.addNewField')}</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={save} className="kp-card p-4 space-y-3">
          <input
            type="text"
            required
            placeholder={t('farmer.fieldName')}
            value={form.field_name}
            onChange={(e) => setForm({ ...form, field_name: e.target.value })}
            className="kp-input"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0.1"
              step="0.1"
              required
              placeholder={t('farmer.areaValue')}
              value={form.reported_area}
              onChange={(e) => setForm({ ...form, reported_area: e.target.value })}
              className="kp-input"
            />
            <select
              value={form.reported_unit}
              onChange={(e) => setForm({ ...form, reported_unit: e.target.value })}
              className="kp-input"
            >
              <option value="bigha">{t('common.bigha')}</option>
              <option value="acre">{t('common.acre')}</option>
            </select>
          </div>
          {form.reported_area && (
            <p className="text-xs text-kp-muted">
              {t('farmer.convertedAcres')}: <strong>{toCanonicalAcres(form.reported_area, form.reported_unit, village?.bigha_to_acre_factor)} {t('common.acre')}</strong> (1 {t('common.bigha')} = {village?.bigha_to_acre_factor} {t('common.acre')} in {isHi ? village?.name_hi : village?.name})
            </p>
          )}
          <button type="submit" className="kp-btn-primary w-full py-3">{t('common.save')}</button>
        </form>
      )}

      <div className="space-y-3">
        {myFields.length === 0 ? (
          <div className="kp-card p-6 text-center text-sm text-kp-muted">{t('farmer.noFields')}</div>
        ) : (
          myFields.map((fld) => (
            <div key={fld.id} className="kp-card p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-base text-kp-text">{fld.field_name}</p>
                <p className="text-xs text-kp-muted mt-0.5">
                  {fld.reported_area} {t(`common.${fld.reported_unit}`)} → <strong>{fld.area_acres} {t('common.acre')}</strong> • {fld.current_crop}
                </p>
                <p className="text-[11px] text-kp-muted mt-1">
                  {fld.gps_lat && fld.gps_lng
                    ? `GPS: ${Number(fld.gps_lat).toFixed(4)}, ${Number(fld.gps_lng).toFixed(4)}`
                    : (isHi ? 'GPS स्थान अभी सेट नहीं है' : 'GPS pin not set yet')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPinTarget(fld)}
                className="kp-btn-secondary text-xs py-2 px-3 shrink-0"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('khettrack.pinFieldLocation')}</span>
              </button>
            </div>
          ))
        )}
      </div>

      <FieldLocationPickerModal
        open={Boolean(pinTarget)}
        onClose={() => setPinTarget(null)}
        field={pinTarget}
        onSave={(coords) => {
          updateFieldLocation(pinTarget.id, coords);
          showToast(isHi ? 'खेत का GPS स्थान सहेजा गया!' : 'Field GPS location saved!');
        }}
      />
    </div>
  );
}
