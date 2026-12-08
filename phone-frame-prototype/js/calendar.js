/**
 * CALENDAR & DATE SLIDER COMPONENT
 * Provides horizontal sliding date strip with side calendar symbol (📅),
 * and a popup dropdown calendar that appears on click and disappears upon date selection.
 */

import { t, getLanguage, getMonthNameDisplay, getDayNameDisplay } from './i18n.js';

const DAYS_HEADER_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAYS_HEADER_HI = ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'];
const FULL_DAYS_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/**
 * 1. Render Horizontal Date Strip with Side Calendar Symbol
 */
export function renderHorizontalDateStrip(containerId, monthDirectDays, selectedDate, onDateClick, onOpenCalendarClick) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const isHi = getLanguage() === 'hi';
  const monthName = getMonthNameDisplay(selectedDate.getMonth());
  const selectedDayNum = selectedDate.getDate();

  let html = `
    <div class="results-date-strip-card">
      <div class="results-date-strip-header">
        <div style="display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 11px; font-weight: 800; color: #0369a1; background: #e0f2fe; padding: 3px 8px; border-radius: 9999px;">
            📅 ${isHi ? 'सीधी ट्रेनें' : 'Direct Trains'}
          </span>
          <span style="font-size: 10px; color: #64748b; font-weight: 600;">(● ${isHi ? 'नीला = सीधी ट्रेन' : 'Blue = Direct'})</span>
        </div>
        <button type="button" class="btn-calendar-symbol" id="btn-open-results-calendar-pop" title="${isHi ? 'पूरा कैलेंडर खोलें' : 'Open full month calendar'}">
          📅
        </button>
      </div>

      <div class="strip-days-scroll-container" id="strip-days-scroll-container">
  `;

  monthDirectDays.forEach(day => {
    const isSelected = day.dayNumber === selectedDayNum;
    const dowLetter = day.dayOfWeek ? (isHi ? (DAYS_HEADER_HI[FULL_DAYS_MAP[day.dayOfWeek]] || day.dayOfWeek[0]) : day.dayOfWeek[0]) : '';

    html += `
      <button type="button" class="strip-day-chip ${day.hasDirect ? 'has-direct' : 'no-direct'} ${isSelected ? 'active-inspected' : ''}" data-day="${day.dayNumber}">
        <div class="strip-chip-dow">${dowLetter}</div>
        <div class="strip-chip-num">${day.dayNumber}</div>
        <div class="strip-chip-dot">${day.hasDirect ? (isHi ? '● सीधी' : '● Direct') : '-'}</div>
      </button>
    `;
  });

  html += `
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Bind click listeners on date chips
  container.querySelectorAll('.strip-day-chip').forEach(chip => {
    chip.addEventListener('click', e => {
      const dayNum = parseInt(e.currentTarget.getAttribute('data-day'), 10);
      const chosen = monthDirectDays.find(d => d.dayNumber === dayNum);
      if (chosen && onDateClick) onDateClick(chosen);
    });
  });

  // Bind calendar symbol click
  document.getElementById('btn-open-results-calendar-pop')?.addEventListener('click', () => {
    if (onOpenCalendarClick) onOpenCalendarClick();
  });

  // Scroll active day into view horizontally inside the strip container ONLY
  setTimeout(() => {
    const scrollContainer = container.querySelector('#strip-days-scroll-container') || container.querySelector('.strip-days-scroll-container');
    const activeChip = container.querySelector('.strip-day-chip.active-inspected');
    if (scrollContainer && activeChip) {
      const scrollLeft = activeChip.offsetLeft - (scrollContainer.clientWidth / 2) + (activeChip.clientWidth / 2);
      scrollContainer.scrollTo({ left: Math.max(0, scrollLeft), behavior: 'smooth' });
    }
  }, 100);
}

/**
 * 2. Popup Dropdown Month Calendar
 * Opens on click -> user selects date -> disappears immediately!
 */
export function openCalendarDropdownModal({ title, baseDate, monthDirectDays = [], onDateSelected }) {
  let modalOverlay = document.getElementById('calendar-popover-overlay');

  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'calendar-popover-overlay';
    modalOverlay.className = 'calendar-popover-overlay';
    document.body.appendChild(modalOverlay);
  }

  const isHi = getLanguage() === 'hi';
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const monthName = getMonthNameDisplay(month);
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const daysHeader = isHi ? DAYS_HEADER_HI : DAYS_HEADER_EN;

  let html = `
    <div class="calendar-popover-card">
      <div class="popover-header">
        <div>
          <div class="popover-title">${title || `${monthName} ${year}`}</div>
          <div style="font-size: 11px; color: #64748b; font-weight: 600;">${isHi ? 'तारीख चुनने के लिए किसी भी दिन पर टैप करें' : 'Tap any date to select & apply'}</div>
        </div>
        <button type="button" class="btn-close-popover" id="btn-close-popover-modal" aria-label="Close">✕</button>
      </div>

      <div class="popover-grid-head">
        ${daysHeader.map(d => `<div>${d}</div>`).join('')}
      </div>

      <div class="popover-grid-body">
  `;

  // Empty leading cells
  for (let i = 0; i < firstDayIndex; i++) {
    html += `<div class="popover-cell empty"></div>`;
  }

  // Days 1..totalDays
  for (let d = 1; d <= totalDays; d++) {
    const curDate = new Date(year, month, d);
    const dayData = monthDirectDays.find(md => md.dayNumber === d);
    const hasDirect = dayData ? dayData.hasDirect : false;
    const isSelected = baseDate.getDate() === d;

    html += `
      <button type="button" class="popover-cell ${hasDirect ? 'has-direct' : 'no-direct'} ${isSelected ? 'selected' : ''}" data-popover-day="${d}">
        <span class="pop-day-num">${d}</span>
        <span class="pop-day-dot">${hasDirect ? (isHi ? '● सीधी' : '● Direct') : '-'}</span>
      </button>
    `;
  }

  html += `
      </div>
    </div>
  `;

  modalOverlay.innerHTML = html;
  modalOverlay.classList.add('open');

  // Dismiss on close button
  document.getElementById('btn-close-popover-modal')?.addEventListener('click', () => {
    closeCalendarDropdownModal();
  });

  // Dismiss when clicking backdrop outside the card
  modalOverlay.addEventListener('click', e => {
    if (e.target === modalOverlay) {
      closeCalendarDropdownModal();
    }
  });

  // When user clicks ANY date: select date and DISAPPEAR immediately!
  modalOverlay.querySelectorAll('[data-popover-day]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dayNum = parseInt(btn.getAttribute('data-popover-day'), 10);
      const chosenDate = new Date(year, month, dayNum);
      const dayData = monthDirectDays.find(md => md.dayNumber === dayNum);

      // Close modal immediately
      closeCalendarDropdownModal();

      // Trigger selection callback
      if (onDateSelected) {
        onDateSelected(chosenDate, dayData);
      }
    });
  });
}

export function closeCalendarDropdownModal() {
  const modalOverlay = document.getElementById('calendar-popover-overlay');
  if (modalOverlay) {
    modalOverlay.classList.remove('open');
  }
}
