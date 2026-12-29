import { describe, expect, it } from 'vitest';

import { daysOf, initialsOf, stonesOf } from './firm';

describe('the diary', () => {
  it('leaves out the days that are full', () => {
    const slot = (day: string, at: string, isFree: boolean) => ({ day, at, isFree });
    const days = daysOf([
      slot('2027-01-04', '09:00', false),
      slot('2027-01-05', '09:00', false),
      slot('2027-01-05', '10:00', true),
    ]);
    expect(days.map(({ day, hours }) => [day, hours.length])).toEqual([['2027-01-05', 2]]);
  });
});

it('cuts two letters of a name, whatever the alphabet', () => {
  expect(initialsOf('Oscar van Lind').replace('\u200C', '')).toBe('Ov');
  expect(initialsOf('حسن عزيز').replace('\u200C', '')).toBe('حع');
});

describe('the arch', () => {
  const stones = stonesOf();
  it('stands: seven stones, the same on both sides, one key', () => {
    expect(stones.map(({ isKey }) => isKey)).toEqual([false, false, false, true, false, false, false]);
    for (const [left, right] of [0, 1, 2].map((index) => [stones[index], stones[6 - index]])) {
      expect((left?.x ?? 0) + (right?.x ?? 0)).toBeCloseTo(620, 0);
      expect(left?.y).toBeCloseTo(right?.y ?? 0, 0);
    }
    expect(stones[3]?.x).toBe(310);
  });
});
