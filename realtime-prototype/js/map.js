/**
 * LEAFLET MAP VISUALIZER
 * Renders stations, road transfers, and rail connections using OpenStreetMap.
 */

import { SAMPLE_STATIONS } from './data.js';

let activeMap = null;
let currentLayers = [];

export function renderStudentMap(containerId, routeData) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Clean up any existing map instance
  if (activeMap) {
    try {
      activeMap.off();
      activeMap.remove();
    } catch (e) {
      console.warn('Map cleanup notice:', e);
    }
    activeMap = null;
    currentLayers = [];
  }

  if (typeof L === 'undefined') {
    container.innerHTML = `
      <div style="padding: 24px; text-align: center; color: #64748b; font-size: 13px;">
        Loading map layer...
      </div>
    `;
    return;
  }

  activeMap = L.map(containerId, {
    zoomControl: true,
    scrollWheelZoom: false,
    attributionControl: false
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    subdomains: ['a', 'b', 'c']
  }).addTo(activeMap);

  const { fromStation, toStation, choice1, choice3 } = routeData;
  if (!fromStation || !toStation) return;

  const bounds = [];

  // 1. Origin Station
  if (fromStation.lat && fromStation.lng) {
    const originIcon = L.divIcon({
      className: 'custom-map-pin origin-pin',
      html: `<div style="background: #e11d48; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap;">📍 ${fromStation.code}</div>`,
      iconSize: [80, 26],
      iconAnchor: [40, 26]
    });

    const marker = L.marker([fromStation.lat, fromStation.lng], { icon: originIcon })
      .bindPopup(`<b>${fromStation.name}</b><br>No direct train today`);
    marker.addTo(activeMap);
    currentLayers.push(marker);
    bounds.push([fromStation.lat, fromStation.lng]);
  }

  // 2. Choice 1: Nearby Station (e.g. Kollam)
  const nearbyStation = SAMPLE_STATIONS.find(s => s.code === 'QLN') || {
    name: choice1?.stationName || 'Nearby Station',
    lat: (fromStation.lat || 8.73) + 0.15,
    lng: (fromStation.lng || 76.71) - 0.12,
    code: 'QLN'
  };

  if (nearbyStation && nearbyStation.lat) {
    bounds.push([nearbyStation.lat, nearbyStation.lng]);
    const nearbyIcon = L.divIcon({
      className: 'custom-map-pin nearby-pin',
      html: `<div style="background: #16a34a; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap;">🚗 ${nearbyStation.code} (${choice1?.roadTravelFormatted || '36 min taxi'})</div>`,
      iconSize: [110, 26],
      iconAnchor: [55, 26]
    });

    const marker = L.marker([nearbyStation.lat, nearbyStation.lng], { icon: nearbyIcon })
      .bindPopup(`<b>${choice1?.stationName || nearbyStation.name}</b><br>${choice1?.roadTravelFormatted || '36 min taxi'}<br>Train departs at ${choice1?.departureTime || '18:10'}`);
    marker.addTo(activeMap);
    currentLayers.push(marker);

    // Dotted road route
    if (fromStation.lat && fromStation.lng) {
      const roadLine = L.polyline([
        [fromStation.lat, fromStation.lng],
        [nearbyStation.lat, nearbyStation.lng]
      ], {
        color: '#f97316',
        weight: 3,
        dashArray: '5, 8',
        opacity: 0.9
      }).addTo(activeMap);
      currentLayers.push(roadLine);
    }
  }

  // 3. Choice 3: Connecting Hub (e.g. Bengaluru)
  const hubStation = SAMPLE_STATIONS.find(s => s.code === 'SBC') || {
    name: choice3?.hubName || 'Bengaluru Hub',
    lat: 12.9784,
    lng: 77.5694,
    code: 'SBC'
  };

  if (hubStation && hubStation.lat) {
    bounds.push([hubStation.lat, hubStation.lng]);
    const hubIcon = L.divIcon({
      className: 'custom-map-pin hub-pin',
      html: `<div style="background: #8b5cf6; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap;">🔄 Hub: ${hubStation.code}</div>`,
      iconSize: [95, 26],
      iconAnchor: [47, 26]
    });

    const marker = L.marker([hubStation.lat, hubStation.lng], { icon: hubIcon })
      .bindPopup(`<b>Transfer Hub: ${choice3?.hubName || hubStation.name}</b><br>${choice3?.layoverDesc || 'Comfortable layover'}`);
    marker.addTo(activeMap);
    currentLayers.push(marker);
  }

  // 4. Destination Station (e.g. Howrah / Kolkata)
  if (toStation.lat && toStation.lng) {
    bounds.push([toStation.lat, toStation.lng]);
    const destIcon = L.divIcon({
      className: 'custom-map-pin dest-pin',
      html: `<div style="background: #0284c7; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap;">🏁 ${toStation.code}</div>`,
      iconSize: [80, 26],
      iconAnchor: [40, 26]
    });

    const marker = L.marker([toStation.lat, toStation.lng], { icon: destIcon })
      .bindPopup(`<b>Destination: ${toStation.name}</b>`);
    marker.addTo(activeMap);
    currentLayers.push(marker);
  }

  // Rail link line
  if (fromStation.lat && toStation.lat) {
    const railLine = L.polyline([
      [fromStation.lat, fromStation.lng],
      [toStation.lat, toStation.lng]
    ], {
      color: '#0284c7',
      weight: 2,
      dashArray: '4, 6',
      opacity: 0.6
    }).addTo(activeMap);
    currentLayers.push(railLine);
  }

  // View bounds
  if (bounds.length > 0) {
    const fit = () => {
      if (!activeMap) return;
      activeMap.invalidateSize();
      activeMap.fitBounds(bounds, { padding: [25, 25], maxZoom: 8 });
    };
    setTimeout(fit, 100);
    setTimeout(fit, 350);
  }
}
