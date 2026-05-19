import { describe, test, expect } from 'vitest';
import { formatKRW } from './format';

describe('formatKRW', () => {
  test('under 1만 — comma-separated digits', () => {
    expect(formatKRW(0)).toBe('0');
    expect(formatKRW(8_500)).toBe('8,500');
    expect(formatKRW(9_999)).toBe('9,999');
  });

  test('between 1만 and 1억 — X,XXX만 (truncates sub-만)', () => {
    expect(formatKRW(10_000)).toBe('1만');
    expect(formatKRW(12_340_000)).toBe('1,234만');
    expect(formatKRW(99_999_999)).toBe('9,999만');
  });

  test('1억 and above — X.XX억 (two decimals)', () => {
    expect(formatKRW(100_000_000)).toBe('1.00억');
    expect(formatKRW(123_400_000)).toBe('1.23억');
    expect(formatKRW(1_000_000_000)).toBe('10.00억');
  });

  test('preserves negative sign', () => {
    expect(formatKRW(-12_340_000)).toBe('-1,234만');
    expect(formatKRW(-500)).toBe('-500');
    expect(formatKRW(-150_000_000)).toBe('-1.50억');
  });

  test('rounds toward zero for sub-만 in 만 bucket', () => {
    expect(formatKRW(12_349_999)).toBe('1,234만');
  });
});
