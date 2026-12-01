/**
 * LEAFLET MAP VISUALIZER WITH EXPLICIT DISTANCE CALLOUTS
 * Visualizes road transfers (e.g. Pune to Mumbai: 148 km, 3h 17m)
 * and rail connection paths using OpenStreetMap.
 */

import { SAMPLE_STATIONS, getNearbyDistanceDetails, getLogicalNearbyStationCode, getStationByCode } from './data.js';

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
      html: `<div style="background: #e11d48; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap;">📍 ${fromStation.code} (${fromStation.city || fromStation.name})</div>`,
      iconSize: [110, 26],
      iconAnchor: [55, 26]
    });

    const marker = L.marker([fromStation.lat, fromStation.lng], { icon: originIcon })
      .bindPopup(`<b>Searched: ${fromStation.name}</b><br>0 direct trains found today`);
    marker.addTo(activeMap);
    currentLayers.push(marker);
    bounds.push([fromStation.lat, fromStation.lng]);
  }

  // 2. Choice 1: Nearby Station (Accurately matched to choice1 or logical neighbor)
  let nearbyStation = null;
  if (choice1 && choice1.stationName) {
    const sName = choice1.stationName.toLowerCase();
    nearbyStation = SAMPLE_STATIONS.find(s =>
      sName.includes(s.city.toLowerCase()) ||
      sName.includes(s.name.toLowerCase()) ||
      sName.includes(s.code.toLowerCase())
    );
  }
  if (!nearbyStation) {
    const defaultNearbyCode = getLogicalNearbyStationCode(fromStation.code);
    nearbyStation = getStationByCode(defaultNearbyCode);
  }

  const distanceDetails = getNearbyDistanceDetails(fromStation.code, nearbyStation.code);

  if (nearbyStation && nearbyStation.lat) {
    bounds.push([nearbyStation.lat, nearbyStation.lng]);

    const distLabel = `${distanceDetails.distanceKm} km • ${distanceDetails.travelTimeFormatted}`;
    const nearbyIcon = L.divIcon({
      className: 'custom-map-pin nearby-pin',
      html: `<div style="background: #16a34a; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 10px; border-radius: 9999px; box-shadow: 0 2px 8px rgba(0,0,0,0.35); white-space: nowrap;">🚗 ${nearbyStation.code} (${distLabel})</div>`,
      iconSize: [140, 26],
      iconAnchor: [70, 26]
    });

    const marker = L.marker([nearbyStation.lat, nearbyStation.lng], { icon: nearbyIcon })
      .bindPopup(`
        <div style="font-size: 12px; line-height: 1.45;">
          <strong>${nearbyStation.name}</strong><br>
          <span style="color: #16a34a; font-weight: 700;">📍 Distance: ${distanceDetails.distanceKm} km from ${fromStation.name}</span><br>
          <span>🚗 Travel time: ${distanceDetails.travelTimeFormatted} (${distanceDetails.routeVia})</span><br>
          <strong>Train:</strong> ${choice1?.trainName || 'Express'} leaves at ${choice1?.departureTime || '17:15'}
        </div>
      `);
    marker.addTo(activeMap);
    currentLayers.push(marker);

    // Explicit Road Transfer Dotted Line
    if (fromStation.lat && fromStation.lng) {
      const roadLine = L.polyline([
        [fromStation.lat, fromStation.lng],
        [nearbyStation.lat, nearbyStation.lng]
      ], {
        color: '#f97316',
        weight: 4,
        dashArray: '6, 8',
        opacity: 0.95
      }).addTo(activeMap);
      currentLayers.push(roadLine);

      roadLine.bindTooltip(`🚗 ${distanceDetails.distanceKm} km (${distanceDetails.travelTimeFormatted})`, {
        permanent: true,
        direction: 'center',
        className: 'road-dist-tooltip'
      });
    }
  }

  // 3. Choice 3: Transfer Hub (e.g. Nagpur or Bengaluru)
  let hubStation = null;
  if (choice3 && choice3.hubName) {
    const hName = choice3.hubName.toLowerCase();
    hubStation = SAMPLE_STATIONS.find(s =>
      hName.includes(s.city.toLowerCase()) ||
      hName.includes(s.name.toLowerCase()) ||
      hName.includes(s.code.toLowerCase())
    );
  }
  if (!hubStation) {
    const defaultHubCode = fromStation.code === 'PUNE' ? 'NGP' : 'SBC';
    hubStation = getStationByCode(defaultHubCode);
  }

  if (hubStation && hubStation.lat) {
    bounds.push([hubStation.lat, hubStation.lng]);
    const hubIcon = L.divIcon({
      className: 'custom-map-pin hub-pin',
      html: `<div style="background: #8b5cf6; color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 9999px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap;">🔄 Hub: ${hubStation.code}</div>`,
      iconSize: [95, 26],
      iconAnchor: [47, 26]
    });

    const marker = L.marker([hubStation.lat, hubStation.lng], { icon: hubIcon })
      .bindPopup(`<b>Transfer Hub: ${hubStation.name}</b><br>${choice3?.layoverDesc || 'Comfortable layover'}`);
    marker.addTo(activeMap);
    currentLayers.push(marker);
  }

  // 4. Destination Station (e.g. Howrah / Sealdah)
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

  // Rail trajectory lines
  if (nearbyStation && nearbyStation.lat && toStation.lat) {
    const railLine1 = L.polyline([
      [nearbyStation.lat, nearbyStation.lng],
      [toStation.lat, toStation.lng]
    ], {
      color: '#0284c7',
      weight: 2,
      dashArray: '4, 6',
      opacity: 0.65
    }).addTo(activeMap);
    currentLayers.push(railLine1);
  }

  // Fit bounds nicely
  if (bounds.length > 0) {
    const fit = () => {
      if (!activeMap) return;
      activeMap.invalidateSize();
      activeMap.fitBounds(bounds, { padding: [35, 35], maxZoom: 8 });
    };
    setTimeout(fit, 100);
    setTimeout(fit, 350);
  }
}
