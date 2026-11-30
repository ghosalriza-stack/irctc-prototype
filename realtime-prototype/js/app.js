/**
 * REALTIME PROTOTYPE CONTROLLER
 * Integrates OpenAI Route Intelligence, Generative UI Continuum Slider,
 * Speech Synthesis, Leaflet Mapping, and IRCTC Booking.
 */

import { SAMPLE_STATIONS, searchStations, getStationByCode } from './data.js';
import {
  fetchOpenAiAlternatePaths,
  getStoredOpenAiKey,
  saveOpenAiKey,
  hasOpenAiKey
} from './openai.js';
import { speakText, stopSpeaking, isCurrentlySpeaking } from './speech.js';
import { renderStudentMap } from './map.js';

// --- State Variables ---
let currentScreen = 'screen-home';
let currentSliderVal = 2.0;
let lastRouteResult = null;
let selectedFromStation = null;
let selectedToStation = null;
let selectedDate = new Date();
let showChoice3Expanded = false;
let currentBookingData = null;

// Initialize Wednesday date for guaranteed "No direct trains" alternate paths trigger
function initSearchDate() {
  const d = new Date();
  // Find next Wednesday
  const day = d.getDay();
  const diff = (3 - day + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  selectedDate = d;
}

// Format date helper
function formatDateDisplay(d) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// --- Navigation ---
export function navigateTo(screenId) {
  document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
    currentScreen = screenId;
    window.scrollTo(0, 0);
  }

  // Update bottom nav highlights
  document.querySelectorAll('.nav-tab-item').forEach(item => {
    item.classList.remove('active');
  });
  if (screenId === 'screen-home') {
    document.querySelector('.nav-tab-item:nth-child(1)')?.classList.add('active');
  }

  // If navigating away from results, stop any speech
  if (screenId !== 'screen-results') {
    stopSpeaking();
  }
}

// --- Slider Styling & Track Coloring ---
function updateSliderVisuals(val) {
  const slider = document.getElementById('main-stage-slider');
  if (!slider) return;

  const min = parseFloat(slider.min) || 1;
  const max = parseFloat(slider.max) || 5;
  const percentage = ((val - min) / (max - min)) * 100;

  // Adaptive color along the continuum: Purple -> Orange -> Blue
  let activeColor = '#f97316';
  if (val <= 1.8) {
    activeColor = '#8b5cf6'; // Voice purple
  } else if (val >= 4.0) {
    activeColor = '#0284c7'; // Explorer blue
  }

  slider.style.background = `linear-gradient(to right, ${activeColor} 0%, ${activeColor} ${percentage}%, #e2e8f0 ${percentage}%, #e2e8f0 100%)`;

  // Update slider end label highlights
  const leftLabel = document.getElementById('slider-label-first');
  const rightLabel = document.getElementById('slider-label-last');
  if (leftLabel) leftLabel.classList.toggle('active', val <= 1.5);
  if (rightLabel) rightLabel.classList.toggle('active', val >= 4.5);
}

// --- Render Generative UI on Results Screen ---
function renderResultsUI() {
  const container = document.getElementById('results-content-area');
  if (!container || !lastRouteResult) return;

  const val = currentSliderVal;
  const { problemStatement, readAloudScript, choice1, choice2, choice3, calendarDirectDays, isLiveAi } = lastRouteResult;

  let html = `
    <div class="morph-results-container">
      <!-- AI Source Badge -->
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 2px 4px;">
        <span style="font-size: 11px; font-weight: 700; color: ${isLiveAi ? '#16a34a' : '#64748b'}; display: flex; align-items: center; gap: 4px;">
          ${isLiveAi ? '● Live OpenAI Route Intelligence (gpt-4o-mini)' : '○ Local Fallback Route Intelligence'}
        </span>
        <button id="btn-toggle-ai-modal" style="background: none; border: none; font-size: 11px; color: #4338ca; font-weight: 700; cursor: pointer; text-decoration: underline;">
          ${hasOpenAiKey() ? 'Key Active' : '+ Add OpenAI Key'}
        </button>
      </div>
  `;

  // 1. Problem Statement Banner
  html += `
    <div class="morph-banner-box">
      <div class="morph-problem-text">
        ${problemStatement || `There is no direct train from ${selectedFromStation.name} on this date. Here are 2 simple ways to travel:`}
      </div>
  `;

  // Speech read-aloud button (Visible at levels 1 to 3.5)
  if (val <= 3.5) {
    html += `
      <div style="margin-top: 10px;">
        <button class="btn-speech-trigger" id="btn-read-aloud">
          <span>🔊</span>
          <span id="speech-btn-label">${isCurrentlySpeaking() ? 'Stop reading' : 'Read this aloud'}</span>
        </button>
      </div>
    `;
  }

  html += `</div>`; // Close morph-banner-box

  // 2. Direct Days Calendar Strip (Visible from level 2.5 and above)
  if (val >= 2.5 && calendarDirectDays && calendarDirectDays.length > 0) {
    html += `
      <div style="background: #ffffff; padding: 12px; border-radius: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
        <div style="font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 6px;">
          Direct Trains in Next 7 Days:
        </div>
        <div class="stage3-days-strip">
    `;

    calendarDirectDays.forEach((item, index) => {
      const chipDate = new Date(selectedDate);
      chipDate.setDate(chipDate.getDate() + (item.offset || index));
      const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][chipDate.getDay()];
      const dateNum = chipDate.getDate();

      html += `
        <div class="stage3-day-chip ${item.hasDirect ? 'active-direct' : ''}" title="${item.hasDirect ? (item.trainName || 'Direct train available') : 'No direct train'}">
          <div style="font-size: 10px; color: #64748b;">${dayShort}</div>
          <div class="chip-date" style="font-size: 14px;">${dateNum}</div>
          <div style="font-size: 9px; margin-top: 2px; color: ${item.hasDirect ? '#0284c7' : '#94a3b8'};">
            ${item.hasDirect ? 'Direct' : '—'}
          </div>
        </div>
      `;
    });

    html += `
        </div>
      </div>
    `;
  }

  // 3. Interactive Leaflet Route Map (Visible at Level 4.2 to 5.0)
  if (val >= 4.2) {
    html += `
      <div style="background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
        <div style="padding: 10px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 12px; font-weight: 700; color: #0f172a;">🗺️ Route & Station Map</span>
          <span style="font-size: 11px; color: #64748b;">Road transfer + Rail</span>
        </div>
        <div id="student-interactive-map" style="height: 190px; width: 100%;"></div>
      </div>
    `;
  }

  // 4. Choice 1 Card: Nearby Station
  if (choice1) {
    html += `
      <div class="morph-card" style="border-left: 5px solid #16a34a;">
        <span class="morph-peek-badge" style="background: #dcfce7; color: #15803d;">
          ${choice1.badge || '★ Choice 1 • Nearby Station'}
        </span>
        <div class="morph-card-headline">
          ${choice1.stationName || 'Kollam Junction'}
        </div>
        <div class="morph-card-desc">
          <strong>${choice1.roadTravelFormatted || '36 min taxi away'}</strong> • ${choice1.trainName || 'Shalimar SF Express'} leaves today at <strong>${choice1.departureTime || '18:10'}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px;">
          <div class="morph-fare-display">₹${choice1.fare || 835}</div>
          <span style="background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 6px;">
            ${choice1.seatStatus || '✓ Seats Available'}
          </span>
        </div>
        <button class="btn-morph-book" style="margin-top: 10px;" data-choice="1">
          Book this (Leaves Today)
        </button>
      </div>
    `;
  }

  // 5. Choice 2 Card: Another Day Direct Train
  if (choice2) {
    html += `
      <div class="morph-card" style="border-left: 5px solid #3b82f6;">
        <span class="morph-peek-badge" style="background: #dbeafe; color: #1d4ed8;">
          ${choice2.badge || 'Choice 2 • Next Direct Train'}
        </span>
        <div class="morph-card-headline">
          ${choice2.dayDate || 'Saturday, 7 Nov 2026'}
        </div>
        <div class="morph-card-desc">
          ${choice2.trainName || 'Gurudev SF Express'} direct from ${selectedFromStation.name} at <strong>${choice2.departureTime || '06:05'}</strong> (${choice2.duration || '55h 40m'})
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px;">
          <div class="morph-fare-display">₹${choice2.fare || 845}</div>
          <span style="background: ${choice2.hasSeats ? '#dcfce7' : '#fef3c7'}; color: ${choice2.hasSeats ? '#166534' : '#92400e'}; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 6px;">
            ${choice2.seatStatus || 'Waiting list 19'}
          </span>
        </div>
        <button class="btn-morph-book" style="margin-top: 10px; background: #2563eb;" data-choice="2">
          Book for ${choice2.dayDate ? choice2.dayDate.split(',')[0] : 'Saturday'}
        </button>
      </div>
    `;
  }

  // 6. Choice 3 Card: Connecting Route (Toggled or shown at higher levels)
  if (choice3) {
    if (val >= 4.0 || showChoice3Expanded) {
      html += `
        <div class="morph-card" style="border-left: 5px solid #8b5cf6;">
          <span class="morph-peek-badge" style="background: #f3e8ff; color: #6b21a8;">
            ${choice3.badge || 'Choice 3 • Connecting Route'}
          </span>
          <div class="morph-card-headline">
            Via ${choice3.hubName || 'Bengaluru City'}
          </div>
          <div class="morph-card-desc">
            ${choice3.trainsDesc || 'Two-train route through Bengaluru'} • <strong>${choice3.layoverDesc || '2h 40m comfortable layover'}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px;">
            <div class="morph-fare-display">₹${choice3.fare || 1460}</div>
            <span style="background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 6px;">
              ${choice3.seatStatus || '✓ Seats on Both Trains'}
            </span>
          </div>
          <button class="btn-morph-book" style="margin-top: 10px; background: #7c3aed;" data-choice="3">
            Book Connecting Journey
          </button>
        </div>
      `;
    } else {
      html += `
        <div style="text-align: center; margin: 6px 0 16px 0;">
          <button id="btn-toggle-choice-3" style="background: #ffffff; border: 1px dashed #cbd5e1; color: #475569; font-weight: 700; font-size: 13px; padding: 10px 18px; border-radius: 12px; cursor: pointer; width: 100%;">
            + See 1 more choice (Connecting route via Bengaluru)
          </button>
        </div>
      `;
    }
  }

  html += `</div>`; // Close morph-results-container
  container.innerHTML = html;

  // Bind Listeners
  // 1. Read Aloud Speech Button
  const speechBtn = document.getElementById('btn-read-aloud');
  if (speechBtn) {
    speechBtn.addEventListener('click', () => {
      const scriptToRead = readAloudScript || problemStatement;
      const labelSpan = document.getElementById('speech-btn-label');
      speakText(
        scriptToRead,
        () => {
          speechBtn.classList.add('speaking');
          if (labelSpan) labelSpan.textContent = 'Speaking... Tap to stop';
        },
        () => {
          speechBtn.classList.remove('speaking');
          if (labelSpan) labelSpan.textContent = 'Read this aloud';
        }
      );
    });
  }

  // 2. Choice 3 Toggle
  const toggleBtn = document.getElementById('btn-toggle-choice-3');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      showChoice3Expanded = true;
      renderResultsUI();
    });
  }

  // 3. AI Key settings link in results
  const aiKeyBtn = document.getElementById('btn-toggle-ai-modal');
  if (aiKeyBtn) {
    aiKeyBtn.addEventListener('click', openApiKeyModal);
  }

  // 4. "Book this" buttons
  container.querySelectorAll('.btn-morph-book').forEach(btn => {
    btn.addEventListener('click', e => {
      const choiceId = e.currentTarget.getAttribute('data-choice');
      handleBookingSelect(choiceId);
    });
  });

  // 5. Leaflet Map initialization if visible
  if (val >= 4.2 && document.getElementById('student-interactive-map')) {
    renderStudentMap('student-interactive-map', {
      fromStation: selectedFromStation,
      toStation: selectedToStation,
      choice1,
      choice3
    });
  }
}

// --- Booking Screen Setup ---
function handleBookingSelect(choiceId) {
  if (!lastRouteResult) return;

  let trainName = 'Train';
  let departure = '18:10';
  let fare = 835;
  let fromName = selectedFromStation.name;
  let toName = selectedToStation.name;
  let seatStatus = 'Confirmed';

  if (choiceId === '1' && lastRouteResult.choice1) {
    const c1 = lastRouteResult.choice1;
    trainName = c1.trainName || 'Shalimar SF Express';
    departure = `${c1.departureTime || '18:10'} (Today)`;
    fare = c1.fare || 835;
    fromName = `${c1.stationName || 'Kollam'} (${c1.roadTravelFormatted || '36 min away'})`;
    seatStatus = c1.seatStatus || '✓ Available';
  } else if (choiceId === '2' && lastRouteResult.choice2) {
    const c2 = lastRouteResult.choice2;
    trainName = c2.trainName || 'Gurudev SF Express';
    departure = `${c2.departureTime || '06:05'} (${c2.dayDate ? c2.dayDate.split(',')[0] : 'Saturday'})`;
    fare = c2.fare || 845;
    seatStatus = c2.seatStatus || 'Waiting list 19';
  } else if (choiceId === '3' && lastRouteResult.choice3) {
    const c3 = lastRouteResult.choice3;
    trainName = `Connecting Route (via ${c3.hubName || 'Bengaluru'})`;
    departure = `${c3.departureTime || '13:20'}`;
    fare = c3.fare || 1460;
    seatStatus = c3.seatStatus || '✓ Seats on Both Trains';
  }

  currentBookingData = { trainName, departure, fare, fromName, toName, seatStatus };

  // Render booking summary
  const summaryBox = document.getElementById('booking-summary-content');
  if (summaryBox) {
    summaryBox.innerHTML = `
      <div style="font-weight: 800; font-size: 15px; color: #111827; margin-bottom: 4px;">${trainName}</div>
      <div style="font-size: 13px; color: #4b5563; margin-bottom: 8px;">${fromName} → ${toName}</div>
      <div style="display: flex; gap: 12px; font-size: 12px; font-weight: 600; color: #1e293b;">
        <span>🕒 Dep: ${departure}</span>
        <span style="color: #16a34a;">${seatStatus}</span>
      </div>
    `;
  }

  document.getElementById('booking-base-fare').textContent = `₹${fare}`;
  document.getElementById('booking-total-fare').textContent = `₹${fare + 85}`;

  navigateTo('screen-booking');
}

// --- Execute Search with OpenAI Intelligence ---
async function executeSearch() {
  const fromCode = document.getElementById('search-from-station').value;
  const toCode = document.getElementById('search-to-station').value;

  selectedFromStation = getStationByCode(fromCode);
  selectedToStation = getStationByCode(toCode);

  // Set Header Title
  const titleEl = document.getElementById('results-header-title');
  if (titleEl) {
    titleEl.textContent = `${selectedFromStation.city.toUpperCase()} TO ${selectedToStation.city.toUpperCase()}`;
  }

  navigateTo('screen-results');

  const container = document.getElementById('results-content-area');
  if (container) {
    container.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px;">
        <div style="width: 44px; height: 44px; border: 4px solid #e2e8f0; border-top-color: #f97316; border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
        <div>
          <div style="font-size: 16px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
            Checking Realtime Trains...
          </div>
          <div style="font-size: 13px; color: #64748b; max-width: 280px; line-height: 1.4;">
            ${hasOpenAiKey() ? 'OpenAI (gpt-4o-mini) is calculating alternative stations and routes...' : 'Checking alternative stations and dates...'}
          </div>
        </div>
      </div>
      <style>
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      </style>
    `;
  }

  try {
    const result = await fetchOpenAiAlternatePaths(selectedFromStation, selectedToStation, selectedDate, currentSliderVal);
    lastRouteResult = result;
    showChoice3Expanded = false;
    renderResultsUI();
  } catch (err) {
    console.error('Search execution error:', err);
    if (container) {
      container.innerHTML = `<div style="padding: 24px; text-align: center; color: red;">Error searching alternative routes. Please try again.</div>`;
    }
  }
}

// --- Populate Station Dropdowns ---
function populateStationSelects() {
  const fromSelect = document.getElementById('search-from-station');
  const toSelect = document.getElementById('search-to-station');
  if (!fromSelect || !toSelect) return;

  fromSelect.innerHTML = '';
  toSelect.innerHTML = '';

  SAMPLE_STATIONS.forEach(s => {
    const opt1 = document.createElement('option');
    opt1.value = s.code;
    opt1.textContent = `${s.name} (${s.code})`;
    fromSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = s.code;
    opt2.textContent = `${s.name} (${s.code})`;
    toSelect.appendChild(opt2);
  });

  // Default to VAK -> HWH
  fromSelect.value = 'VAK';
  toSelect.value = 'HWH';
}

// --- Date Chips Generator ---
function renderDateChips() {
  const chipsRow = document.getElementById('date-chips-row');
  if (!chipsRow) return;

  chipsRow.innerHTML = '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);

    const isWednesday = d.getDay() === 3;
    const isSelected = d.toDateString() === selectedDate.toDateString();

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `date-chip ${isSelected ? 'selected' : ''}`;
    chip.innerHTML = `
      <div style="font-size: 11px; opacity: 0.8;">${days[d.getDay()]}</div>
      <div style="font-size: 15px; font-weight: 700;">${d.getDate()}</div>
      ${isWednesday ? '<div style="font-size: 8px; color: #e53935; font-weight: 800;">Wed</div>' : ''}
    `;

    chip.addEventListener('click', () => {
      selectedDate = d;
      document.getElementById('search-date-display').textContent = formatDateDisplay(selectedDate);
      renderDateChips();
    });

    chipsRow.appendChild(chip);
  }
}

// --- Modal for OpenAI Key Management ---
function updateApiKeyHeaderBadge() {
  const badgeButtons = document.querySelectorAll('.btn-header-key');
  badgeButtons.forEach(badgeBtn => {
    if (hasOpenAiKey()) {
      badgeBtn.innerHTML = `✨ OpenAI Active`;
      badgeBtn.style.background = 'rgba(22, 163, 74, 0.4)';
      badgeBtn.style.borderColor = 'rgba(255, 255, 255, 0.6)';
    } else {
      badgeBtn.innerHTML = `🔑 AI Key`;
      badgeBtn.style.background = 'rgba(255, 255, 255, 0.2)';
      badgeBtn.style.borderColor = 'rgba(255, 255, 255, 0.4)';
    }
  });
}

function openApiKeyModal() {
  const modal = document.getElementById('api-key-modal');
  const input = document.getElementById('openai-api-key-input');
  const statusSpan = document.getElementById('api-key-status-text');

  if (modal && input) {
    input.value = getStoredOpenAiKey();
    if (statusSpan) {
      if (hasOpenAiKey()) {
        statusSpan.innerHTML = `<span style="color: #16a34a; font-weight: 700;">✓ Connected to OpenAI (gpt-4o-mini active)</span>`;
      } else {
        statusSpan.innerHTML = `<span style="color: #64748b;">No API key saved yet. App uses realistic built-in fallback.</span>`;
      }
    }
    modal.classList.add('open');
  }
}

function closeApiKeyModal() {
  const modal = document.getElementById('api-key-modal');
  if (modal) modal.classList.remove('open');
}

// --- App Initialization on DOM Ready ---
document.addEventListener('DOMContentLoaded', () => {
  initSearchDate();
  populateStationSelects();
  renderDateChips();
  updateApiKeyHeaderBadge();

  // Search date display
  const searchDateEl = document.getElementById('search-date-display');
  if (searchDateEl) {
    searchDateEl.textContent = formatDateDisplay(selectedDate);
  }

  // Swap Stations button
  document.getElementById('btn-swap-stations')?.addEventListener('click', () => {
    const fromSelect = document.getElementById('search-from-station');
    const toSelect = document.getElementById('search-to-station');
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
  });

  // Recent Search shortcut
  document.getElementById('recent-search-varkala')?.addEventListener('click', () => {
    document.getElementById('search-from-station').value = 'VAK';
    document.getElementById('search-to-station').value = 'HWH';
    // Set to next Wednesday
    initSearchDate();
    if (searchDateEl) searchDateEl.textContent = formatDateDisplay(selectedDate);
    renderDateChips();
    executeSearch();
  });

  // Search button
  document.getElementById('btn-execute-search')?.addEventListener('click', executeSearch);

  // Train service card on home
  document.getElementById('service-train-btn')?.addEventListener('click', () => {
    navigateTo('screen-search');
  });

  // Back buttons
  document.getElementById('back-from-search')?.addEventListener('click', () => navigateTo('screen-home'));
  document.getElementById('back-from-results')?.addEventListener('click', () => navigateTo('screen-search'));
  document.getElementById('back-from-booking')?.addEventListener('click', () => navigateTo('screen-results'));

  // Confirm booking dummy button
  document.getElementById('btn-complete-booking')?.addEventListener('click', () => {
    alert('Thank you! Booking confirmed (Simulated Prototype — No payment was charged).');
    navigateTo('screen-home');
  });

  // Smooth Range Slider Listener
  const mainSlider = document.getElementById('main-stage-slider');
  if (mainSlider) {
    mainSlider.value = currentSliderVal;
    updateSliderVisuals(currentSliderVal);

    mainSlider.addEventListener('input', e => {
      currentSliderVal = parseFloat(e.target.value);
      updateSliderVisuals(currentSliderVal);
      if (lastRouteResult) {
        renderResultsUI();
      }
    });
  }

  // End Labels Click
  document.getElementById('slider-label-first')?.addEventListener('click', () => {
    currentSliderVal = 1.0;
    if (mainSlider) mainSlider.value = 1.0;
    updateSliderVisuals(1.0);
    if (lastRouteResult) renderResultsUI();
  });

  document.getElementById('slider-label-last')?.addEventListener('click', () => {
    currentSliderVal = 5.0;
    if (mainSlider) mainSlider.value = 5.0;
    updateSliderVisuals(5.0);
    if (lastRouteResult) renderResultsUI();
  });

  // API Key Modal Listeners
  document.querySelectorAll('.btn-header-key').forEach(btn => {
    btn.addEventListener('click', openApiKeyModal);
  });
  document.getElementById('btn-close-api-modal')?.addEventListener('click', closeApiKeyModal);
  document.getElementById('btn-cancel-api-key')?.addEventListener('click', closeApiKeyModal);

  document.getElementById('btn-save-api-key')?.addEventListener('click', () => {
    const val = document.getElementById('openai-api-key-input')?.value || '';
    saveOpenAiKey(val);
    updateApiKeyHeaderBadge();
    closeApiKeyModal();
    if (hasOpenAiKey()) {
      alert('OpenAI Key saved! Live route intelligence is now enabled.');
    } else {
      alert('Key cleared. App will use built-in route intelligence.');
    }
  });

  document.getElementById('btn-clear-api-key')?.addEventListener('click', () => {
    saveOpenAiKey('');
    document.getElementById('openai-api-key-input').value = '';
    updateApiKeyHeaderBadge();
    closeApiKeyModal();
    alert('OpenAI key removed.');
  });
});
