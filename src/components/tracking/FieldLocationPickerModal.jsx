import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Crosshair, MapPin } from 'lucide-react';
import Modal from '../common/Modal';
import LiveTrackingMap from './LiveTrackingMap';
import { useToast } from '../../contexts/ToastContext';

/**
 * Interactive map picker for Farmers & Staff to pin exact field GPS coordinates.
 */
export default function FieldLocationPickerModal({ open, onClose, field, onSave }) {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { showToast } = useToast();

  const [coords, setCoords] = useState(
    field?.gps_lat && field?.gps_lng
      ? { lat: Number(field.gps_lat), lng: Number(field.gps_lng) }
      : { lat: 22.9762, lng: 75.8263 }
  );
  const [locating, setLocating] = useState(false);

  const useDeviceGps = () => {
    if (!navigator.geolocation) {
      showToast(isHi ? 'आपके ब्राउज़र में GPS उपलब्ध नहीं है।' : 'Geolocation not supported in this browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Math.round(pos.coords.latitude * 1e6) / 1e6,
          lng: Math.round(pos.coords.longitude * 1e6) / 1e6
        });
        setLocating(false);
        showToast(isHi ? 'वर्तमान स्थान चुना गया।' : 'Current device location selected.');
      },
      () => {
        setLocating(false);
        showToast(
          isHi ? 'GPS अनुमति नहीं मिली। कृपया नक्शे पर क्लिक करके स्थान चुनें।' : 'Location permission denied. Tap directly on the map instead.',
          'error'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${isHi ? 'खेत का स्थान चुनें' : 'Pin Field Location'}${field ? ` — ${field.field_name}` : ''}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <p className="text-xs text-kp-muted">
          {isHi
            ? 'नक्शे पर अपने खेत की जगह पर टैप करें या "मेरा वर्तमान स्थान" बटन दबाएँ।'
            : 'Tap directly on your field on the map, or use your phone GPS to pin coordinates.'}
        </p>

        <LiveTrackingMap
          destination={coords}
          destinationLabel={field?.field_name || (isHi ? 'चुना गया खेत' : 'Selected Field')}
          onSelectLocation={setCoords}
          heightClass="h-[320px]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-kp-elevated px-4 py-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-kp-text">
            <MapPin className="w-4 h-4 text-kp-brand" />
            <span>
              {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
            </span>
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={useDeviceGps}
            className="kp-btn-secondary py-1.5 text-xs"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{locating ? t('common.loading') : (isHi ? 'मेरा वर्तमान स्थान' : 'Use My Location')}</span>
          </button>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="kp-btn-secondary">{t('common.cancel')}</button>
          <button
            type="button"
            onClick={() => {
              onSave?.(coords);
              onClose?.();
            }}
            className="kp-btn-primary"
          >
            {t('common.save')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
