import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Calculator } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toCanonicalAcres } from '../../utils/units';

export default function VillagesPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { data, updateVillage } = useData();
  const { showToast } = useToast();

  const [convVillageId, setConvVillageId] = useState(data.villages[0]?.id || '');
  const [bighaInput, setBighaInput] = useState('4');
  const convVillage = data.villages.find((v) => v.id === convVillageId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.villages')}</h1>
        <p className="text-xs text-kp-muted mt-0.5">
          {isHi
            ? 'हर गाँव का अपना बीघा-से-एकड़ गुणांक, यात्रा समय और समूह छूट सेट करें।'
            : 'Village-specific bigha-to-acre conversion factors, travel times, and agreed group discounts.'}
        </p>
      </div>

      {/* Interactive Bigha-to-Acre Converter */}
      <div className="kp-card p-5 bg-kp-soft/60 border-kp-brand/30 flex flex-wrap items-end gap-4">
        <div className="flex items-center gap-2 text-kp-primary dark:text-kp-brand font-bold text-sm mr-2">
          <Calculator className="w-5 h-5" />
          <span>{isHi ? 'बीघा → एकड़ कैलकुलेटर' : 'Bigha → Acre Converter'}</span>
        </div>
        <div>
          <label className="kp-label">{t('common.village')}</label>
          <select value={convVillageId} onChange={(e) => setConvVillageId(e.target.value)} className="kp-input py-2">
            {data.villages.map((v) => <option key={v.id} value={v.id}>{isHi ? v.name_hi : v.name}</option>)}
          </select>
        </div>
        <div>
          <label className="kp-label">{t('common.bigha')}</label>
          <input type="number" min="0.1" step="0.5" value={bighaInput} onChange={(e) => setBighaInput(e.target.value)} className="kp-input py-2 w-28" />
        </div>
        <div className="px-4 py-2 rounded-xl bg-kp-surface border border-kp-border text-sm">
          = <strong className="text-kp-brand text-base">{toCanonicalAcres(bighaInput, 'bigha', convVillage?.bigha_to_acre_factor)} {t('common.acre')}</strong>
          <span className="text-xs text-kp-muted ml-2">(× {convVillage?.bigha_to_acre_factor})</span>
        </div>
      </div>

      <div className="kp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">{t('common.village')}</th>
                <th className="px-4 py-3">{isHi ? 'दूरी / समय' : 'Distance / Travel'}</th>
                <th className="px-4 py-3">{isHi ? '1 बीघा = एकड़' : 'Bigha Factor'}</th>
                <th className="px-4 py-3">{isHi ? 'समूह छूट %' : 'Group Discount'}</th>
                <th className="px-4 py-3">{isHi ? 'किसान / खेत' : 'Farmers / Fields'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {data.villages.map((v) => {
                const fCount = data.farmers.filter((f) => f.village_id === v.id).length;
                const flCount = data.fields.filter((fl) => fl.village_id === v.id).length;
                return (
                  <tr key={v.id} className="hover:bg-kp-elevated/40">
                    <td className="px-4 py-3 font-semibold text-kp-text flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-kp-brand" />
                      <span>{isHi ? v.name_hi : v.name}</span>
                      <span className="text-[11px] text-kp-muted font-normal">({v.district})</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-kp-muted">{v.distance_km} km • {v.travel_time_mins} min</td>
                    <td className="px-4 py-3">
                      {user?.role === 'admin' ? (
                        <input
                          type="number"
                          step="0.005"
                          defaultValue={v.bigha_to_acre_factor}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val > 0 && val <= 2 && val !== v.bigha_to_acre_factor) {
                              updateVillage(v.id, { bigha_to_acre_factor: val });
                              showToast(`${v.name}: factor updated to ${val}`);
                            }
                          }}
                          className="kp-input py-1 px-2 w-24 text-xs"
                        />
                      ) : (
                        <span className="text-xs font-semibold">{v.bigha_to_acre_factor}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-kp-brand">{v.group_discount_pct}%</td>
                    <td className="px-4 py-3 text-xs text-kp-muted">{fCount} / {flCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
