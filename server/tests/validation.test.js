import { validateReading, isValidDateString } from '../src/utils/validation.js';

describe('reading validation', () => {
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const valid = { value: 120, date, slot: 'morning' };

  test('accepts a valid reading including local date-only format', () => expect(validateReading(valid)).toBeNull());
  test('validates calendar dates without timezone conversion', () => {
    expect(isValidDateString('2026-11-30')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('30-11-2026')).toBe(false);
  });
  test('requires value', () => expect(validateReading({ ...valid, value: '' })).toBe('Please enter a glucose value.'));
  test('rejects out of range and decimal values', () => {
    expect(validateReading({ ...valid, value: 39 })).toBe('Value must be between 40 and 600 mg/dl.');
    expect(validateReading({ ...valid, value: 120.5 })).toBe('Value must be between 40 and 600 mg/dl.');
  });
  test('rejects future dates', () => {
    const future = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const futureDate = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}`;
    expect(validateReading({ ...valid, date: futureDate })).toBe('Date cannot be in the future.');
  });
});
