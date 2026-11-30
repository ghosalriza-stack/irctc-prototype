/**
 * MAIN APP CONTROLLER
 * Orchestrates screens, user personas, search execution,
 * Generative UI adaptations, and presentation demo controls.
 */

import { SAMPLE_STATIONS, SAMPLE_TRAINS } from './data.js';
import {
  executeTrainSearch,
  findDirectTrains,
  formatDateISO,
  formatDateReadable,
  formatDayOnly
} from './alternate-paths.js';
import { renderStudentMap } from './map.js';
import { speakText, stopSpeaking, isCurrentlySpeaking } from './speech.js';
import {
  getStoredApiKey,
  saveApiKey,
  generateAdaptiveUI
} from './ai-gemini.js';

// Application State
const state = {
  currentScreen: 'screen-home',
  persona: 'STUDENT_USER', // 'STUDENT_USER' or 'OLDER_USER'
  useAiLayer: false,
  studentSortMode: 'RECOMMENDED', // 'RECOMMENDED', 'CHEAPEST', 'EARLIEST', 'FASTEST'
  searchParams: {
    fromStation: 'VAK',
    toStation: 'HWH',
    dateObj: new Date('2026-11-04T10:00:00'), // Wednesday 4 Nov 2026
    selectedClass: 'ALL',
    quota: 'GENERAL'
  },
  searchResult: null,
  selectedBookingOption: null,
  geminiOutput: null
};

// Initialize App on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  initStationDropdowns();
  initDateChips();
  initEventListeners();
  checkApiKeyStatus();

  // Show Onboarding question on first load
  const hasOnboarded = sessionStorage.getItem('irctc_onboarded');
  if (!hasOnboarded) {
    openModal('onboarding-modal');
  }

  // Set initial screen
  navigateTo('screen-home');
});

/**
 * Populate From and To station dropdowns
 */
function initStationDropdowns() {
  const fromSelect = document.getElementById('search-from-station');
  const toSelect = document.getElementById('search-to-station');
  if (!fromSelect || !toSelect) return;

  fromSelect.innerHTML = '';
  toSelect.innerHTML = '';

  SAMPLE_STATIONS.forEach(st => {
    const opt1 = document.createElement('option');
    opt1.value = st.code;
    opt1.textContent = `${st.code} - ${st.name} (${st.city})`;
    fromSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = st.code;
    opt2.textContent = `${st.code} - ${st.name} (${st.city})`;
    toSelect.appendChild(opt2);
  });

  fromSelect.value = state.searchParams.fromStation;
  toSelect.value = state.searchParams.toStation;
}

/**
 * Generate next 7 days date chips
 */
function initDateChips() {
  const container = document.getElementById('date-chips-row');
  if (!container) return;
  container.innerHTML = '';

  const baseDate = new Date('2026-11-02T10:00:00'); // Baseline date
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < 7; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);

    const chip = document.createElement('div');
    chip.className = `date-chip ${i === 2 ? 'active' : ''}`; // Default to Nov 4 (Wednesday)
    chip.dataset.dateIso = formatDateISO(d);

    chip.innerHTML = `
      <div class="date-chip-date">${d.getDate()} ${monthNames[d.getMonth()]}</div>
      <div class="date-chip-day">${dayNames[d.getDay()]}</div>
    `;

    chip.addEventListener('click', () => {
      document.querySelectorAll('.date-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.searchParams.dateObj = d;
      updateSearchDateDisplay(d);
    });

    container.appendChild(chip);
  }

  updateSearchDateDisplay(state.searchParams.dateObj);
}

function updateSearchDateDisplay(dateObj) {
  const display = document.getElementById('search-date-display');
  if (display) {
    display.textContent = formatDateReadable(dateObj);
  }
}

/**
 * Screen Navigation Router
 */
export function navigateTo(screenId) {
  stopSpeaking(); // Stop any speech synthesis on page transition
  state.currentScreen = screenId;

  document.querySelectorAll('.app-screen').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
  }

  // Update header timestamp
  const now = new Date();
  const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
  document.querySelectorAll('.current-timestamp-span').forEach(el => {
    el.textContent = `2-NOV-2026 [${timeStr}]`;
  });

  // Scroll to top
  const viewport = document.querySelector('.app-viewport');
  if (viewport) viewport.scrollTop = 0;
}

/**
 * Attach UI event listeners
 */
function initEventListeners() {
  // Service Grid: "Train" click
  const trainServiceBtn = document.getElementById('service-train-btn');
  if (trainServiceBtn) {
    trainServiceBtn.addEventListener('click', () => navigateTo('screen-search'));
  }

  // Header Back Buttons
  document.getElementById('back-from-search')?.addEventListener('click', () => navigateTo('screen-home'));
  document.getElementById('back-from-results')?.addEventListener('click', () => navigateTo('screen-search'));
  document.getElementById('back-from-booking')?.addEventListener('click', () => navigateTo('screen-results'));

  // Swap Stations button
  document.getElementById('btn-swap-stations')?.addEventListener('click', () => {
    const fromSelect = document.getElementById('search-from-station');
    const toSelect = document.getElementById('search-to-station');
    if (!fromSelect || !toSelect) return;
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
    state.searchParams.fromStation = fromSelect.value;
    state.searchParams.toStation = toSelect.value;
  });

  // Search From / To changes
  document.getElementById('search-from-station')?.addEventListener('change', (e) => {
    state.searchParams.fromStation = e.target.value;
  });
  document.getElementById('search-to-station')?.addEventListener('change', (e) => {
    state.searchParams.toStation = e.target.value;
  });

  // SEARCH TRAINS BUTTON
  document.getElementById('btn-execute-search')?.addEventListener('click', () => {
    performSearch();
  });

  // Presentation Controller: Persona Toggle Buttons
  const toggleStudent = document.getElementById('btn-demo-persona-student');
  const toggleOlder = document.getElementById('btn-demo-persona-older');

  toggleStudent?.addEventListener('click', () => setPersona('STUDENT_USER'));
  toggleOlder?.addEventListener('click', () => setPersona('OLDER_USER'));

  // In-Screen Persona Switch Pill
  document.getElementById('btn-inline-toggle-persona')?.addEventListener('click', () => {
    const next = state.persona === 'STUDENT_USER' ? 'OLDER_USER' : 'STUDENT_USER';
    setPersona(next);
  });

  // Presets in demo bar
  document.getElementById('preset-redesign-case')?.addEventListener('click', () => {
    loadPreset('VAK', 'HWH', new Date('2026-11-04T10:00:00')); // Wednesday: NO direct train -> Redesign!
  });

  document.getElementById('preset-direct-case')?.addEventListener('click', () => {
    loadPreset('PUNE', 'SDAH', new Date('2026-12-20T10:00:00')); // Sunday: Azad Hind Exp direct!
  });

  document.getElementById('preset-saturday-case')?.addEventListener('click', () => {
    loadPreset('VAK', 'HWH', new Date('2026-11-07T10:00:00')); // Saturday: Direct Gurudev Exp!
  });

  // AI Settings Modal
  document.getElementById('btn-open-ai-settings')?.addEventListener('click', () => {
    const keyInput = document.getElementById('gemini-api-key-input');
    if (keyInput) keyInput.value = getStoredApiKey();
    openModal('ai-settings-modal');
  });

  document.getElementById('btn-save-api-key')?.addEventListener('click', () => {
    const keyInput = document.getElementById('gemini-api-key-input');
    if (keyInput) {
      saveApiKey(keyInput.value);
      checkApiKeyStatus();
      closeModal('ai-settings-modal');
      // If currently on results screen, re-render with AI
      if (state.currentScreen === 'screen-results' && state.searchResult && !state.searchResult.hasDirectTrains) {
        renderAlternatePaths();
      }
    }
  });

  document.getElementById('btn-close-ai-settings')?.addEventListener('click', () => {
    closeModal('ai-settings-modal');
  });

  // AI Toggle Button in Demo bar
  document.getElementById('btn-toggle-ai-mode')?.addEventListener('click', () => {
    state.useAiLayer = !state.useAiLayer;
    updateAiToggleUI();
    if (state.currentScreen === 'screen-results' && state.searchResult && !state.searchResult.hasDirectTrains) {
      renderAlternatePaths();
    }
  });

  // Onboarding choices
  document.getElementById('btn-onboard-older')?.addEventListener('click', () => {
    setPersona('OLDER_USER');
    sessionStorage.setItem('irctc_onboarded', 'true');
    closeModal('onboarding-modal');
  });

  document.getElementById('btn-onboard-student')?.addEventListener('click', () => {
    setPersona('STUDENT_USER');
    sessionStorage.setItem('irctc_onboarded', 'true');
    closeModal('onboarding-modal');
  });

  // Fullscreen container toggle
  document.getElementById('btn-toggle-fullscreen')?.addEventListener('click', () => {
    document.body.classList.toggle('fullscreen-mode');
  });

  // Booking action button
  document.getElementById('btn-complete-booking')?.addEventListener('click', () => {
    alert('Booking Confirmed! (Prototype simulation)\nThis is the unchanged booking step.');
    navigateTo('screen-home');
  });
}

function loadPreset(from, to, dateObj) {
  state.searchParams.fromStation = from;
  state.searchParams.toStation = to;
  state.searchParams.dateObj = dateObj;

  const fromSelect = document.getElementById('search-from-station');
  const toSelect = document.getElementById('search-to-station');
  if (fromSelect) fromSelect.value = from;
  if (toSelect) toSelect.value = to;

  updateSearchDateDisplay(dateObj);
  performSearch();
}

/**
 * Execute Train Search
 */
export async function performSearch() {
  const from = state.searchParams.fromStation;
  const to = state.searchParams.toStation;
  const dateObj = state.searchParams.dateObj;
  const cls = state.searchParams.selectedClass;

  const result = executeTrainSearch(from, to, dateObj, cls);
  state.searchResult = result;

  // Update Result Screen Header
  const fromSt = SAMPLE_STATIONS.find(s => s.code === from);
  const toSt = SAMPLE_STATIONS.find(s => s.code === to);
  const headerTitle = document.getElementById('results-header-title');
  if (headerTitle) {
    headerTitle.textContent = `${fromSt?.name || from} TO ${toSt?.name || to}`;
  }

  navigateTo('screen-results');

  if (result.hasDirectTrains) {
    // Condition A: Direct Train exists on selected date!
    // SHOW NORMAL UNCHANGED RESULTS LIST
    renderDirectTrainsList(result.directTrains);
  } else {
    // Condition B: NO direct train runs on this day!
    // SHOW REDESIGNED "ALTERNATE PATHS" SCREEN
    await renderAlternatePaths();
  }
}

/**
 * Set Persona and update UI
 */
export function setPersona(persona) {
  state.persona = persona;
  const btnStudent = document.getElementById('btn-demo-persona-student');
  const btnOlder = document.getElementById('btn-demo-persona-older');
  const inlineToggle = document.getElementById('btn-inline-toggle-persona');

  if (persona === 'STUDENT_USER') {
    btnStudent?.classList.add('active');
    btnOlder?.classList.remove('active');
    if (inlineToggle) inlineToggle.textContent = 'Switch to Older User View';
  } else {
    btnOlder?.classList.add('active');
    btnStudent?.classList.remove('active');
    if (inlineToggle) inlineToggle.textContent = 'Switch to Student View';
  }

  // If on Results screen and in Alternate Paths mode, re-render
  if (state.currentScreen === 'screen-results' && state.searchResult && !state.searchResult.hasDirectTrains) {
    renderAlternatePaths();
  }
}

/**
 * CONDITION A: Render standard list of trains (Unchanged screen)
 */
function renderDirectTrainsList(trains) {
  const container = document.getElementById('results-content-area');
  if (!container) return;

  const countBadge = document.getElementById('results-count-text');
  if (countBadge) countBadge.textContent = `Trains (${trains.length})`;

  let html = `
    <div class="unchanged-badge-banner">
      ✓ Unchanged screen — Direct trains running on this day (${trains.length} found)
    </div>
  `;

  trains.forEach(t => {
    html += `
      <div class="train-result-card">
        <div class="train-card-header">
          <span class="train-title-text">${t.trainName} (${t.trainNumber})</span>
          <span style="font-size: 11px; color: #2e7d32; font-weight: 700;">Direct Train</span>
        </div>
        <div class="train-schedule-row">
          <div class="schedule-block">
            <div class="schedule-time">${t.departureTime}</div>
            <div class="schedule-station">${t.fromStationName}</div>
            <div style="font-size: 10px; color: #888;">${t.dayOfWeek}</div>
          </div>
          <div class="schedule-duration">
            <span>${t.duration}</span>
            <div class="duration-line"></div>
          </div>
          <div class="schedule-block">
            <div class="schedule-time">${t.arrivalTime}</div>
            <div class="schedule-station">${t.toStationName}</div>
          </div>
        </div>

        <div class="running-days-strip">
          ${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, idx) => {
            // Map 0=Sun to last, 1=Mon to 0
            const dayIdx = (idx + 1) % 7;
            const runs = t.daysOfWeek.includes(dayIdx);
            return `<div class="day-dot ${runs ? 'active' : ''}">${d}</div>`;
          }).join('')}
        </div>

        <div class="classes-fare-row">
          ${t.classes.map(cls => {
            const seat = t.seatsByClass[cls];
            const fare = t.fares[cls];
            let statusClass = 'available';
            if (seat.code === 'WL') statusClass = 'waiting';
            if (seat.code === 'REGRET') statusClass = 'regret';

            return `
              <div class="class-card-btn" data-train="${t.trainNumber}" data-class="${cls}">
                <div class="class-name-badge">${cls}</div>
                <div class="class-fare-text">₹${fare}</div>
                <div class="seat-status-text ${statusClass}">${seat.text}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add click events to book a class
  container.querySelectorAll('.class-card-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const trainNum = btn.dataset.train;
      const cls = btn.dataset.class;
      const train = trains.find(tr => tr.trainNumber === trainNum);
      if (train) {
        initiateBooking({
          trainName: train.trainName,
          trainNumber: train.trainNumber,
          fromStation: train.fromStationName,
          toStation: train.toStationName,
          departureTime: train.departureTime,
          arrivalTime: train.arrivalTime,
          dateReadable: train.dateReadable,
          classType: cls,
          fare: train.fares[cls],
          seatStatus: train.seatsByClass[cls].text
        });
      }
    });
  });
}

/**
 * CONDITION B: Render Redesigned "Alternate Paths" Screen
 */
async function renderAlternatePaths() {
  const container = document.getElementById('results-content-area');
  if (!container || !state.searchResult) return;

  const countBadge = document.getElementById('results-count-text');
  if (countBadge) {
    countBadge.textContent = `0 Direct • ${state.searchResult.alternatePaths.totalAlternativesCount} Alternatives`;
  }

  // Attempt Generative UI if enabled and API key exists
  let aiData = null;
  if (state.useAiLayer && getStoredApiKey()) {
    container.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: #555;">
        <div style="font-size: 24px; margin-bottom: 8px;">✨</div>
        <div style="font-weight: 700;">AI is shaping the optimal choices for you...</div>
        <div style="font-size: 12px; color: #888; margin-top: 4px;">Applying strict factual safety guardrails</div>
      </div>
    `;
    aiData = await generateAdaptiveUI(state.persona, state.searchResult);
    state.geminiOutput = aiData;
  }

  if (state.persona === 'STUDENT_USER') {
    renderStudentAlternateView(container, aiData);
  } else {
    renderOlderAlternateView(container, aiData);
  }
}

/**
 * Render Student / Confident User View
 */
function renderStudentAlternateView(container, aiData) {
  const { searchedStation, destinationStation, searchedDayName, alternatePaths } = state.searchResult;

  let sortedOtherDays = [...alternatePaths.otherDays];
  let sortedNearby = [...alternatePaths.nearbyStations];
  let sortedConnecting = [...alternatePaths.connectingRoutes];

  // Apply sorting
  if (state.studentSortMode === 'CHEAPEST') {
    sortedOtherDays.sort((a, b) => (a.fares.SL || 0) - (b.fares.SL || 0));
    sortedNearby.sort((a, b) => (a.fares.SL || 0) - (b.fares.SL || 0));
    sortedConnecting.sort((a, b) => (a.fares.SL || 0) - (b.fares.SL || 0));
  }

  let html = `
    <div class="adaptation-info-bar">
      <div class="persona-mode-indicator">
        <span>🎓 Student / Confident View</span>
        ${aiData ? '<span style="color: #7e22ce; font-size: 11px;">✨ AI-Ranked</span>' : ''}
      </div>
      <button class="toggle-persona-switch" id="btn-inline-toggle-persona">Switch to Older View</button>
    </div>

    <div class="student-view-container">
      <!-- 1. Interactive Route Map -->
      <div class="map-card-wrapper">
        <div class="map-card-header">
          <span>🗺️ Interactive Route & Transfer Map</span>
          <span style="font-size: 10px; color: #888;">OpenStreetMap</span>
        </div>
        <div id="student-leaflet-map"></div>
      </div>

      <!-- 2. 30-Day Direct Train Calendar Strip -->
      <div class="calendar-strip-section">
        <div class="calendar-strip-title">
          <span>📅 Next 30 Days Direct Trains</span>
          <span style="color: #2e7d32; font-size: 10px;">● Green = Direct Train Available</span>
        </div>
        <div class="calendar-days-row" id="student-calendar-strip"></div>
      </div>

      <!-- 3. Sort Buttons Bar -->
      <div class="student-sort-bar">
        <button class="sort-pill-btn ${state.studentSortMode === 'RECOMMENDED' ? 'active' : ''}" data-sort="RECOMMENDED">Recommended</button>
        <button class="sort-pill-btn ${state.studentSortMode === 'CHEAPEST' ? 'active' : ''}" data-sort="CHEAPEST">Cheapest</button>
        <button class="sort-pill-btn ${state.studentSortMode === 'EARLIEST' ? 'active' : ''}" data-sort="EARLIEST">Earliest Departure</button>
        <button class="sort-pill-btn ${state.studentSortMode === 'FASTEST' ? 'active' : ''}" data-sort="FASTEST">Fastest</button>
      </div>

      <!-- 4. Section 1: Direct Trains on Other Days -->
      <div class="section-label" style="padding-left: 14px;">Direct Trains on Other Days (${sortedOtherDays.length})</div>
  `;

  if (sortedOtherDays.length === 0) {
    html += `
      <div style="background: #fff; margin: 0 14px 10px 14px; padding: 12px; border-radius: 8px; font-size: 13px; color: #666;">
        No direct trains run between these stations in the next 30 days. Showing alternative stations and routes below.
      </div>
    `;
  } else {
    sortedOtherDays.slice(0, 3).forEach(opt => {
      html += `
        <div class="student-option-card">
          <div class="option-badge-row">
            <span class="option-tag-pill tag-direct">Direct on ${opt.dayName}</span>
            <span class="option-fare-highlight">From ₹${opt.fares.SL}</span>
          </div>
          <div class="option-title-text">${opt.trainName} (${opt.trainNumber})</div>
          <div class="option-subtitle-text">${opt.dateReadable} (${opt.daysAhead} days away)</div>
          
          <div class="option-times-row">
            <div>
              <strong>${opt.departureTime}</strong><br>
              <span style="font-size: 11px; color: #666;">${opt.fromStationName}</span>
            </div>
            <div style="text-align: center; font-size: 11px; color: #888;">
              ${opt.duration}<br>→
            </div>
            <div style="text-align: right;">
              <strong>${opt.arrivalTime}</strong><br>
              <span style="font-size: 11px; color: #666;">${opt.toStationName}</span>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span class="seat-status-text ${opt.selectedClassSeat.isAvailable ? 'available' : 'waiting'}">
              ${opt.selectedClassSeat.text} (SL)
            </span>
            <span class="sample-data-pill">Sample data</span>
          </div>

          <button class="option-btn-book" data-opt-id="${opt.id}" data-opt-type="otherDay">
            Book this date (${opt.dayName})
          </button>
        </div>
      `;
    });
  }

  // Section 2: Trains from Nearby Stations
  html += `
    <div class="section-label" style="padding-left: 14px; margin-top: 14px;">Trains from Nearby Stations (${sortedNearby.length})</div>
  `;

  if (sortedNearby.length === 0) {
    html += `
      <div style="background: #fff; margin: 0 14px 10px 14px; padding: 12px; border-radius: 8px; font-size: 13px; color: #666;">
        No trains departing today from nearby stations.
      </div>
    `;
  } else {
    sortedNearby.forEach(opt => {
      html += `
        <div class="student-option-card">
          <div class="option-badge-row">
            <span class="option-tag-pill tag-closest">🚗 ${opt.roadTravelFormatted} away (~${opt.roadDistanceKm} km)</span>
            <span class="option-fare-highlight">From ₹${opt.fares.SL}</span>
          </div>
          <div class="option-title-text">${opt.nearbyStationName} (${opt.nearbyStationCode}) → ${opt.toStationName}</div>
          <div class="option-subtitle-text">${opt.trainName} (${opt.trainNumber}) • Departs today at ${opt.departureTime}</div>
          
          <div style="display: flex; justify-content: space-between; align-items: center; margin: 8px 0;">
            <span class="seat-status-text ${opt.selectedClassSeat.isAvailable ? 'available' : 'waiting'}">
              ${opt.selectedClassSeat.text} (SL)
            </span>
            <span class="sample-data-pill">Sample data</span>
          </div>

          <button class="option-btn-book" data-opt-id="${opt.id}" data-opt-type="nearby">
            Book from ${opt.nearbyStationName}
          </button>
        </div>
      `;
    });
  }

  // Section 3: Two-Train Routes via Hub
  html += `
    <div class="section-label" style="padding-left: 14px; margin-top: 14px;">Two-Train Connecting Routes (${sortedConnecting.length})</div>
  `;

  sortedConnecting.forEach(conn => {
    html += `
      <div class="student-option-card">
        <div class="option-badge-row">
          <span class="option-tag-pill tag-layover">${conn.layoverTag} (${conn.layoverDesc})</span>
          <span class="option-fare-highlight">Total ₹${conn.fares.SL}</span>
        </div>
        <div class="option-title-text">Via ${conn.hubName} (${conn.hubCode})</div>
        <div class="option-subtitle-text">Leg 1: ${conn.leg1.trainName} (${conn.leg1.departureTime}) → Leg 2: ${conn.leg2.trainName} (${conn.leg2.departureTime})</div>
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 8px 0;">
          <span class="seat-status-text ${conn.hasSeats ? 'available' : 'waiting'}">
            ${conn.hasSeats ? 'Seats available on both trains' : 'Check seat availability'}
          </span>
          <span class="sample-data-pill">Sample data</span>
        </div>

        <button class="option-btn-book" data-opt-id="${conn.id}" data-opt-type="connecting">
          Book Connected Journey
        </button>
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;

  // Render Map
  renderStudentMap('student-leaflet-map', state.searchResult, (optId) => {
    console.log('Selected option from map:', optId);
  });

  // Render Calendar Strip
  populateStudentCalendarStrip(alternatePaths.otherDays);

  // Wire up sort buttons
  container.querySelectorAll('.sort-pill-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.studentSortMode = e.target.dataset.sort;
      renderStudentAlternateView(container, aiData);
    });
  });

  // Wire up booking buttons
  container.querySelectorAll('.option-btn-book').forEach(btn => {
    btn.addEventListener('click', () => {
      handleAlternateOptionBooking(btn.dataset.optId, btn.dataset.optType);
    });
  });

  // Wire up inline toggle
  document.getElementById('btn-inline-toggle-persona')?.addEventListener('click', () => {
    setPersona('OLDER_USER');
  });
}

/**
 * Populate 30-Day mini calendar strip in student view
 */
function populateStudentCalendarStrip(otherDays) {
  const container = document.getElementById('student-calendar-strip');
  if (!container) return;
  container.innerHTML = '';

  const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const startDate = new Date(state.searchParams.dateObj);

  for (let i = 1; i <= 30; i++) {
    const curDate = new Date(startDate);
    curDate.setDate(startDate.getDate() + i);
    const dateIso = formatDateISO(curDate);

    const hasDirect = otherDays.some(o => o.date === dateIso);

    const cell = document.createElement('div');
    cell.className = `cal-day-cell ${hasDirect ? 'has-direct-train' : ''}`;
    cell.innerHTML = `
      <div class="cal-cell-day">${dayLetters[curDate.getDay()]}</div>
      <div class="cal-cell-date">${curDate.getDate()}</div>
      <div class="cal-cell-indicator">${hasDirect ? '● Direct' : '-'}</div>
    `;

    if (hasDirect) {
      cell.title = `Direct train available on ${formatDateReadable(curDate)}`;
      cell.addEventListener('click', () => {
        state.searchParams.dateObj = curDate;
        updateSearchDateDisplay(curDate);
        performSearch();
      });
    }

    container.appendChild(cell);
  }
}

/**
 * Render Older / Less Confident User View
 */
function renderOlderAlternateView(container, aiData) {
  const { searchedStation, destinationStation, searchedDayName, alternatePaths } = state.searchResult;

  // 1. One clear sentence naming the problem
  let problemSentence = `There is no train from ${searchedStation.name} on ${searchedDayName}.`;
  if (aiData?.summarySentence) {
    problemSentence = aiData.summarySentence;
  }

  // 2. Select up to 2 clear choices
  // Priority rule:
  // Choice 1: Another day with direct train and available seats (if any)
  // Choice 2: Another nearby station
  const directOtherDays = alternatePaths.otherDays || [];
  const nearbyStations = alternatePaths.nearbyStations || [];
  const connectingRoutes = alternatePaths.connectingRoutes || [];

  // Sort other days so seats available come first
  const sortedOtherDays = [...directOtherDays].sort((a, b) => {
    if (a.hasSeats && !b.hasSeats) return -1;
    if (!a.hasSeats && b.hasSeats) return 1;
    return a.daysAhead - b.daysAhead;
  });

  const bestOtherDay = sortedOtherDays[0];
  const bestNearby = nearbyStations[0];
  const bestConnecting = connectingRoutes[0];

  // Build choices and apply priority rule:
  // "Show the other-day card first when it is a direct train with seats.
  //  If it has no seats, say so in words ('No seats. Waiting list 12') and put the next option first."
  let cardOtherDay = null;
  let cardNearbyOrConn = null;

  if (bestOtherDay) {
    const seatDesc = bestOtherDay.hasSeats
      ? `Seats are available.`
      : `No seats. ${bestOtherDay.selectedClassSeat.text}.`;

    cardOtherDay = {
      id: bestOtherDay.id,
      type: 'otherDay',
      badge: 'Another Day',
      headline: `${bestOtherDay.dayName}, ${bestOtherDay.dateReadable.split(', ')[1]}`,
      description: `A direct train (${bestOtherDay.trainName}) leaves at ${bestOtherDay.departureTime}. ${seatDesc}`,
      fare: `₹${bestOtherDay.fares.SL}`,
      seatStatus: bestOtherDay.selectedClassSeat,
      isAvailable: bestOtherDay.hasSeats,
      buttonText: `Book this train for ${bestOtherDay.dayName}`
    };
  }

  if (bestNearby) {
    const seatDesc = bestNearby.hasSeats
      ? `Seats are available.`
      : `No seats. ${bestNearby.selectedClassSeat.text}.`;

    cardNearbyOrConn = {
      id: bestNearby.id,
      type: 'nearby',
      badge: 'Nearby Station',
      headline: `${bestNearby.nearbyStationName} (${bestNearby.roadTravelFormatted} away)`,
      description: `A train leaves today at ${bestNearby.departureTime}. Car or taxi takes ${bestNearby.roadTravelFormatted}. ${seatDesc}`,
      fare: `₹${bestNearby.fares.SL}`,
      seatStatus: bestNearby.selectedClassSeat,
      isAvailable: bestNearby.hasSeats,
      buttonText: `Book from ${bestNearby.nearbyStationName}`
    };
  } else if (bestConnecting) {
    cardNearbyOrConn = {
      id: bestConnecting.id,
      type: 'connecting',
      badge: 'Two-Train Journey',
      headline: `Change trains at ${bestConnecting.hubName}`,
      description: `Comfortable ${bestConnecting.layoverDesc}. Leaves today at ${bestConnecting.leg1.departureTime}.`,
      fare: `₹${bestConnecting.fares.SL}`,
      seatStatus: { text: bestConnecting.hasSeats ? 'Available' : 'Check availability' },
      isAvailable: bestConnecting.hasSeats,
      buttonText: `Book this two-train route`
    };
  }

  const choiceCards = [];
  // Prioritize based on seat availability
  if (cardOtherDay && cardOtherDay.isAvailable) {
    cardOtherDay.badge = 'Choice 1: Another Day';
    choiceCards.push(cardOtherDay);
    if (cardNearbyOrConn) {
      cardNearbyOrConn.badge = `Choice 2: ${cardNearbyOrConn.badge}`;
      choiceCards.push(cardNearbyOrConn);
    }
  } else if (cardNearbyOrConn && cardNearbyOrConn.isAvailable) {
    // Put nearby station first since it has available seats!
    cardNearbyOrConn.badge = `Choice 1: ${cardNearbyOrConn.badge} (Seats Available)`;
    choiceCards.push(cardNearbyOrConn);
    if (cardOtherDay) {
      cardOtherDay.badge = 'Choice 2: Another Day';
      choiceCards.push(cardOtherDay);
    }
  } else {
    // Fallback default order
    if (cardOtherDay) {
      cardOtherDay.badge = 'Choice 1: Another Day';
      choiceCards.push(cardOtherDay);
    }
    if (cardNearbyOrConn) {
      cardNearbyOrConn.badge = `Choice 2: ${cardNearbyOrConn.badge}`;
      choiceCards.push(cardNearbyOrConn);
    }
  }

  // Generate complete read-aloud script
  let readAloudScript = `${problemSentence} Here are the two best choices. `;
  choiceCards.forEach((c, idx) => {
    readAloudScript += `Choice ${idx + 1}: ${c.headline}. ${c.description} Fare is ${c.fare}. `;
  });

  if (aiData?.readAloudScript) {
    readAloudScript = aiData.readAloudScript;
  }

  let html = `
    <div class="adaptation-info-bar">
      <div class="persona-mode-indicator">
        <span>👤 Older / Less Confident View</span>
        ${aiData ? '<span style="color: #7e22ce; font-size: 11px;">✨ AI-Tailored Wording</span>' : ''}
      </div>
      <button class="toggle-persona-switch" id="btn-inline-toggle-persona">Switch to Student View</button>
    </div>

    <div class="older-view-container">
      <!-- 1. The Single Sentence Problem Banner -->
      <div class="older-problem-banner">
        <div class="older-problem-sentence">${problemSentence}</div>
        <button class="btn-read-aloud" id="btn-trigger-speech">
          <span id="speech-icon">🔊</span>
          <span id="speech-btn-text">Read this aloud</span>
        </button>
      </div>

      <!-- 2. Up to Two Clear Choice Cards -->
      <div class="older-choices-group">
  `;

  choiceCards.forEach(c => {
    html += `
      <div class="older-card ${c.isAvailable ? 'primary-recommendation' : ''}">
        <div class="older-card-badge">${c.badge}</div>
        <div class="older-card-headline">${c.headline}</div>
        <div class="older-card-details">${c.description}</div>
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
          <div class="older-card-seats ${c.isAvailable ? 'available' : 'waiting'}">
            ${c.isAvailable ? '✓ Seats Available' : c.seatStatus.text}
          </div>
          <div class="older-card-fare">${c.fare}</div>
        </div>

        <button class="btn-older-book" data-opt-id="${c.id}" data-opt-type="${c.type}">
          ${c.buttonText}
        </button>
      </div>
    `;
  });

  html += `
      </div>

      <!-- 3. See Other Choices Button -->
      <button class="btn-see-more-choices" id="btn-toggle-older-more">
        See more options ▾
      </button>

      <!-- Expandable container for remaining choices -->
      <div class="older-extra-choices-container" id="older-extra-choices">
  `;

  // Additional other days
  if (sortedOtherDays.length > 1) {
    sortedOtherDays.slice(1, 4).forEach(opt => {
      html += `
        <div class="older-card">
          <div class="older-card-headline">${opt.dayName}, ${opt.dateReadable.split(', ')[1]}</div>
          <div class="older-card-details">${opt.trainName} (${opt.trainNumber}) leaves at ${opt.departureTime}. ${opt.selectedClassSeat.text}. Fare: ₹${opt.fares.SL}.</div>
          <button class="btn-older-book" data-opt-id="${opt.id}" data-opt-type="otherDay">
            Book for ${opt.dayName}
          </button>
        </div>
      `;
    });
  }

  html += `
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Wire up speech synthesis
  const speechBtn = document.getElementById('btn-trigger-speech');
  const speechIcon = document.getElementById('speech-icon');
  const speechText = document.getElementById('speech-btn-text');

  speechBtn?.addEventListener('click', () => {
    if (isCurrentlySpeaking()) {
      stopSpeaking();
      speechBtn.classList.remove('speaking');
      speechIcon.textContent = '🔊';
      speechText.textContent = 'Read this aloud';
    } else {
      speakText(
        readAloudScript,
        () => {
          speechBtn.classList.add('speaking');
          speechIcon.textContent = '⏹️';
          speechText.textContent = 'Stop reading';
        },
        () => {
          speechBtn.classList.remove('speaking');
          speechIcon.textContent = '🔊';
          speechText.textContent = 'Read this aloud';
        }
      );
    }
  });

  // Wire up expandable more choices
  document.getElementById('btn-toggle-older-more')?.addEventListener('click', (e) => {
    const extra = document.getElementById('older-extra-choices');
    if (extra) {
      extra.classList.toggle('open');
      e.target.textContent = extra.classList.contains('open') ? 'Hide other options ▴' : 'See more options ▾';
    }
  });

  // Wire up booking buttons
  container.querySelectorAll('.btn-older-book').forEach(btn => {
    btn.addEventListener('click', () => {
      handleAlternateOptionBooking(btn.dataset.optId, btn.dataset.optType);
    });
  });

  // Wire up inline toggle
  document.getElementById('btn-inline-toggle-persona')?.addEventListener('click', () => {
    setPersona('STUDENT_USER');
  });
}

/**
 * Handle booking an alternate option
 */
function handleAlternateOptionBooking(optId, optType) {
  const { alternatePaths } = state.searchResult;
  let opt = null;

  if (optType === 'otherDay') {
    opt = alternatePaths.otherDays.find(o => o.id === optId);
    if (opt) {
      initiateBooking({
        trainName: opt.trainName,
        trainNumber: opt.trainNumber,
        fromStation: opt.fromStationName,
        toStation: opt.toStationName,
        departureTime: opt.departureTime,
        arrivalTime: opt.arrivalTime,
        dateReadable: opt.dateReadable,
        classType: 'SL',
        fare: opt.fares.SL,
        seatStatus: opt.selectedClassSeat.text
      });
    }
  } else if (optType === 'nearby') {
    opt = alternatePaths.nearbyStations.find(n => n.id === optId);
    if (opt) {
      initiateBooking({
        trainName: opt.trainName,
        trainNumber: opt.trainNumber,
        fromStation: `${opt.nearbyStationName} (Taxi: ${opt.roadTravelFormatted})`,
        toStation: opt.toStationName,
        departureTime: opt.departureTime,
        arrivalTime: opt.arrivalTime,
        dateReadable: opt.dateReadable,
        classType: 'SL',
        fare: opt.fares.SL,
        seatStatus: opt.selectedClassSeat.text
      });
    }
  } else if (optType === 'connecting') {
    opt = alternatePaths.connectingRoutes.find(c => c.id === optId);
    if (opt) {
      initiateBooking({
        trainName: `${opt.leg1.trainName} + ${opt.leg2.trainName}`,
        trainNumber: `${opt.leg1.trainNumber} / ${opt.leg2.trainNumber}`,
        fromStation: `${state.searchResult.searchedStation.name} (via ${opt.hubName})`,
        toStation: state.searchResult.destinationStation.name,
        departureTime: opt.leg1.departureTime,
        arrivalTime: opt.leg2.arrivalTime,
        dateReadable: opt.dateReadable,
        classType: 'SL',
        fare: opt.fares.SL,
        seatStatus: opt.hasSeats ? 'Available on both' : 'Check availability'
      });
    }
  }
}

/**
 * SCREEN 4: Initiate Booking (Unchanged Screen)
 */
function initiateBooking(bookingData) {
  state.selectedBookingOption = bookingData;

  const summaryContainer = document.getElementById('booking-summary-content');
  if (summaryContainer) {
    summaryContainer.innerHTML = `
      <div class="summary-train-title">${bookingData.trainName} (${bookingData.trainNumber})</div>
      <div style="font-size: 11px; color: #666; margin-bottom: 8px;">Date: <strong>${bookingData.dateReadable}</strong> | Class: <strong>${bookingData.classType}</strong></div>
      
      <div class="summary-route-row">
        <div class="summary-station-block">
          <div class="summary-station-time">${bookingData.departureTime}</div>
          <div class="summary-station-name">${bookingData.fromStation}</div>
        </div>
        <div style="color: #999; font-size: 12px;">────── 🚂 ──────</div>
        <div class="summary-station-block" style="text-align: right;">
          <div class="summary-station-time">${bookingData.arrivalTime}</div>
          <div class="summary-station-name">${bookingData.toStation}</div>
        </div>
      </div>

      <div style="font-size: 11px; color: #2e7d32; font-weight: 700;">
        Seat Status: ${bookingData.seatStatus}
      </div>
    `;
  }

  // Update Fare
  const baseFare = bookingData.fare || 845;
  const resFee = 40;
  const superFast = 45;
  const total = baseFare + resFee + superFast;

  document.getElementById('booking-base-fare').textContent = `₹${baseFare}`;
  document.getElementById('booking-total-fare').textContent = `₹${total}`;

  navigateTo('screen-booking');
}

/**
 * Check if Gemini API key is configured
 */
function checkApiKeyStatus() {
  const key = getStoredApiKey();
  const toggleBtn = document.getElementById('btn-toggle-ai-mode');
  const statusSpan = document.getElementById('ai-status-indicator');

  if (key) {
    state.useAiLayer = true;
    if (toggleBtn) toggleBtn.classList.add('active');
    if (statusSpan) statusSpan.textContent = '✨ AI Active (Gemini)';
  } else {
    state.useAiLayer = false;
    if (toggleBtn) toggleBtn.classList.remove('active');
    if (statusSpan) statusSpan.textContent = '📋 Built-in Rule Engine (No Key)';
  }
}

function updateAiToggleUI() {
  const toggleBtn = document.getElementById('btn-toggle-ai-mode');
  const statusSpan = document.getElementById('ai-status-indicator');

  if (state.useAiLayer) {
    if (!getStoredApiKey()) {
      openModal('ai-settings-modal');
      return;
    }
    toggleBtn?.classList.add('active');
    if (statusSpan) statusSpan.textContent = '✨ AI Active (Gemini)';
  } else {
    toggleBtn?.classList.remove('active');
    if (statusSpan) statusSpan.textContent = '📋 Built-in Rule Engine';
  }
}

/**
 * Modal open/close helpers
 */
function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}
