import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { INDORE_DEFAULT_CENTER } from '../../services/trackingService';

function createTractorIcon(isLive = true, label = '') {
  const ringClass = isLive ? 'kp-marker-pulse' : '';
  const color = isLive ? '#24834A' : '#D97706';
  return L.divIcon({
    className: 'kp-leaflet-icon',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -20],
    html: `
      <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
        ${isLive ? `<span class="${ringClass}" style="position:absolute;inset:2px;border-radius:9999px;background:${color};opacity:0.28;"></span>` : ''}
        <div style="position:relative;width:36px;height:36px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;font-weight:700;">
          🚜
        </div>
        ${label ? `<span style="position:absolute;bottom:-14px;background:#173F2A;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.25);">${label}</span>` : ''}
      </div>
    `
  });
}

function createFieldIcon(color = '#DC2626') {
  return L.divIcon({
    className: 'kp-leaflet-icon',
    iconSize: [34, 34],
    iconAnchor: [17, 30],
    popupAnchor: [0, -28],
    html: `
      <div style="width:32px;height:32px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">
        <span style="transform:rotate(45deg);font-size:13px;">🌾</span>
      </div>
    `
  });
}

/**
 * Reusable Leaflet + OpenStreetMap map component for KhetTrack.
 * Supports:
 *  - Single machine -> farmer field live route tracking
 *  - Multi-machine Admin Live Operations view
 *  - Interactive click-to-pin field coordinate selection
 */
export default function LiveTrackingMap({
  machineLocation = null,
  machineLabel = 'Tractor',
  isLive = true,
  destination = null,
  destinationLabel = 'Field',
  routeCoordinates = [],
  routeIsFallback = false,
  machines = [],
  onSelectLocation = null,
  heightClass = 'h-[360px]',
  className = ''
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const hasFittedRef = useRef(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = machineLocation
      ? [Number(machineLocation.lat), Number(machineLocation.lng)]
      : destination
      ? [Number(destination.lat), Number(destination.lng)]
      : INDORE_DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      hasFittedRef.current = false;
    };
  }, []);

  // Optional click-to-pick listener (for field coordinate picker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onSelectLocation) return;
    const handler = (e) => {
      onSelectLocation({
        lat: Math.round(e.latlng.lat * 1e6) / 1e6,
        lng: Math.round(e.latlng.lng * 1e6) / 1e6
      });
    };
    map.on('click', handler);
    return () => map.off('click', handler);
  }, [onSelectLocation]);

  // Sync markers, route polyline, and bounds
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints = [];

    if (routeCoordinates?.length >= 2) {
      L.polyline(routeCoordinates, {
        color: routeIsFallback ? '#D97706' : '#24834A',
        weight: routeIsFallback ? 3 : 5,
        opacity: 0.85,
        dashArray: routeIsFallback ? '8, 8' : null
      }).addTo(group);
      routeCoordinates.forEach((pt) => boundsPoints.push(pt));
    }

    if (destination && Number.isFinite(Number(destination.lat)) && Number.isFinite(Number(destination.lng))) {
      const destLatLng = [Number(destination.lat), Number(destination.lng)];
      L.marker(destLatLng, { icon: createFieldIcon('#DC2626') })
        .bindPopup(`<strong>${destinationLabel}</strong><br/>${destLatLng[0].toFixed(5)}, ${destLatLng[1].toFixed(5)}`)
        .addTo(group);
      boundsPoints.push(destLatLng);
    }

    if (machineLocation && Number.isFinite(Number(machineLocation.lat)) && Number.isFinite(Number(machineLocation.lng))) {
      const mLatLng = [Number(machineLocation.lat), Number(machineLocation.lng)];
      L.marker(mLatLng, { icon: createTractorIcon(isLive, machineLabel) })
        .bindPopup(`<strong>${machineLabel}</strong><br/>${mLatLng[0].toFixed(5)}, ${mLatLng[1].toFixed(5)}`)
        .addTo(group);
      boundsPoints.push(mLatLng);
    }

    if (machines?.length) {
      machines.forEach((m) => {
        if (!Number.isFinite(Number(m.lat)) || !Number.isFinite(Number(m.lng))) return;
        const pt = [Number(m.lat), Number(m.lng)];
        L.marker(pt, { icon: createTractorIcon(!m.isWarning, m.label || '') })
          .bindPopup(m.popupHtml || `<strong>${m.label}</strong>`)
          .addTo(group);
        boundsPoints.push(pt);
      });
    }

    if (boundsPoints.length >= 2 && !hasFittedRef.current) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [46, 46], maxZoom: 15 });
      hasFittedRef.current = true;
    } else if (boundsPoints.length === 1 && !hasFittedRef.current) {
      map.setView(boundsPoints[0], onSelectLocation ? 14 : 13);
      hasFittedRef.current = true;
    }
  }, [machineLocation, machineLabel, isLive, destination, destinationLabel, routeCoordinates, routeIsFallback, machines, onSelectLocation]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-kp-border z-0 ${className}`}
      aria-label="KhetTrack Live Map"
    />
  );
}
