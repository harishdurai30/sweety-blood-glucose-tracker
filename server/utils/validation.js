export const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner'
};

export const SLOT_VALUES = Object.keys(SLOT_LABELS);

// Validate YYYY-MM-DD as a calendar date without timezone conversion.
// Date-only strings must not be checked with toISOString(), because local
// midnight in timezones east of UTC can serialize to the previous UTC day.
export function isValidDateString(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
}

function localTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function validateReading({ value, date, slot }) {
  if (value === undefined || value === null || value === '') {
    return 'Please enter a glucose value.';
  }
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < 40 || numeric > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Please enter a valid date.';
  }
  if (!isValidDateString(date)) {
    return 'Please enter a valid date.';
  }
  if (date > localTodayString()) return 'Date cannot be in the future.';
  if (!SLOT_VALUES.includes(slot)) return 'Please select a valid time slot.';
  return null;
}

export function slotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}
