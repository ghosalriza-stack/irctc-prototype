/**
 * LEAFLET MAP INTEGRATION
 * Visualizes stations, road transfer legs, and rail routes.
 * Uses OpenStreetMap tiles (no API key required).
 */

import { SAMPLE_STATIONS } from './data.js';

let activeMap = null;
let currentLayers = [];

/**
 * Initialize or update the Leaflet map for the Student / Confident view
 */
export function renderStudentMap(containerId, searchResult, onSelectOption) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // If map already initialized on an old DOM element, tear it down cleanly
  if (activeMap) {
    try {
      activeMap.off();
      activeMap.remove();
    } catch (e) {
      console.warn('Error cleaning up previous map:', e);
    }
    activeMap = null;
    currentLayers = [];
  }

  // Leaflet global L is provided by CDN in index.html
  if (typeof L === 'undefined') {
    container.innerHTML = `
      <div style="padding: 24px; text-align: center; color: #666; font-size: 13px;">
        Map library loading... (OpenStreetMap)
      </div>
    `;
    return;
  }

  activeMap = L.map(containerId, {
    zoomControl: true,
    scrollWheelZoom: false, // Prevents accidental page-scroll trap
    attributionControl: false
  });

  // Add OpenStreetMap tiles
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    subdomains: ['a', 'b', 'c']
  }).addTo(activeMap);

  const { searchedStation, destinationStation, alternatePaths } = searchResult;
  if (!searchedStation || !destinationStation) return;

  const bounds = [];

  // 1. Searched Station Marker
  if (searchedStation.lat && searchedStation.lng) {
    const originIcon = L.divIcon({
      className: 'custom-map-pin origin-pin',
      html: `<div class="pin-badge pin-origin">📍 ${searchedStation.code}</div>`,
      iconSize: [80, 30],
      iconAnchor: [40, 30]
    });

    const originMarker = L.marker([searchedStation.lat, searchedStation.lng], { icon: originIcon })
      .bindPopup(`<b>Searched Station: ${searchedStation.name}</b><br>No direct trains today`);
    originMarker.addTo(activeMap);
    currentLayers.push(originMarker);
    bounds.push([searchedStation.lat, searchedStation.lng]);
  }

  // 2. Nearby Stations Markers & Road Connections
  if (alternatePaths && alternatePaths.nearbyStations) {
    alternatePaths.nearbyStations.forEach(opt => {
      const st = SAMPLE_STATIONS.find(s => s.code === opt.nearbyStationCode);
      if (st && st.lat && st.lng) {
        bounds.push([st.lat, st.lng]);

        const nearbyIcon = L.divIcon({
          className: 'custom-map-pin nearby-pin',
          html: `<div class="pin-badge pin-nearby">🚗 ${st.code} (${opt.roadTravelFormatted})</div>`,
          iconSize: [110, 30],
          iconAnchor: [55, 30]
        });

        const marker = L.marker([st.lat, st.lng], { icon: nearbyIcon })
          .bindPopup(`
            <div style="font-size: 12px; line-height: 1.4;">
              <strong>${st.name}</strong><br>
              ${opt.roadTravelFormatted} from ${searchedStation.name} (~${opt.roadDistanceKm} km)<br>
              <strong>Train:</strong> ${opt.trainName} at ${opt.departureTime}
            </div>
          `);
        marker.addTo(activeMap);
        currentLayers.push(marker);

        // Draw dotted line representing road transfer
        if (searchedStation.lat && searchedStation.lng) {
          const roadLine = L.polyline([
            [searchedStation.lat, searchedStation.lng],
            [st.lat, st.lng]
          ], {
            color: '#ff5722',
            weight: 3,
            dashArray: '5, 8',
            opacity: 0.85
          }).addTo(activeMap);
          currentLayers.push(roadLine);
        }
      }
    });
  }

  // 3. Hub Station for Connecting Routes (e.g. Bengaluru SBC)
  if (alternatePaths && alternatePaths.connectingRoutes) {
    alternatePaths.connectingRoutes.forEach(conn => {
      const hub = SAMPLE_STATIONS.find(s => s.code === conn.hubCode);
      if (hub && hub.lat && hub.lng) {
        bounds.push([hub.lat, hub.lng]);

        const hubIcon = L.divIcon({
          className: 'custom-map-pin hub-pin',
          html: `<div class="pin-badge pin-hub">🔄 Hub: ${hub.code}</div>`,
          iconSize: [95, 30],
          iconAnchor: [47, 30]
        });

        const marker = L.marker([hub.lat, hub.lng], { icon: hubIcon })
          .bindPopup(`
            <div style="font-size: 12px; line-height: 1.4;">
              <strong>Transfer Hub: ${hub.name}</strong><br>
              ${conn.layoverDesc} (${conn.layoverTag})
            </div>
          `);
        marker.addTo(activeMap);
        currentLayers.push(marker);
      }
    });
  }

  // 4. Destination Station Marker
  if (destinationStation.lat && destinationStation.lng) {
    bounds.push([destinationStation.lat, destinationStation.lng]);

    const destIcon = L.divIcon({
      className: 'custom-map-pin dest-pin',
      html: `<div class="pin-badge pin-dest">🏁 ${destinationStation.code}</div>`,
      iconSize: [80, 30],
      iconAnchor: [40, 30]
    });

    const marker = L.marker([destinationStation.lat, destinationStation.lng], { icon: destIcon })
      .bindPopup(`<b>Destination: ${destinationStation.name}</b>`);
    marker.addTo(activeMap);
    currentLayers.push(marker);
  }

  // Draw overall rail trajectory if both origin and destination exist
  if (searchedStation.lat && searchedStation.lng && destinationStation.lat && destinationStation.lng) {
    const routeTrajectory = L.polyline([
      [searchedStation.lat, searchedStation.lng],
      [destinationStation.lat, destinationStation.lng]
    ], {
      color: '#1565c0',
      weight: 2,
      dashArray: '4, 6',
      opacity: 0.6
    }).addTo(activeMap);
    currentLayers.push(routeTrajectory);
  }

  // Fit bounds nicely with reliable resize invalidation
  if (bounds.length > 0) {
    const adjustView = () => {
      if (!activeMap) return;
      activeMap.invalidateSize();
      if (bounds.length === 1) {
        activeMap.setView(bounds[0], 9);
      } else {
        activeMap.fitBounds(bounds, { padding: [30, 30], maxZoom: 8 });
      }
    };

    setTimeout(adjustView, 100);
    setTimeout(adjustView, 350);
  }
}
