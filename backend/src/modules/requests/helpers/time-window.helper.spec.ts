import { windowFrom, windowsOverlap } from './time-window.helper';

const at = (hour: number, minute = 0) => new Date(Date.UTC(2027, 0, 10, hour, minute));

describe('time windows', () => {
  it('builds [start, start + duration)', () => {
    expect(windowFrom(at(10), 90)).toEqual({ start: at(10), end: at(11, 30) });
  });

  it('detects overlapping bookings', () => {
    expect(windowsOverlap(windowFrom(at(10), 60), windowFrom(at(10, 30), 60))).toBe(true);
    expect(windowsOverlap(windowFrom(at(10), 120), windowFrom(at(10, 30), 15))).toBe(true);
  });

  it('treats back-to-back bookings as free because intervals are half-open', () => {
    expect(windowsOverlap(windowFrom(at(10), 60), windowFrom(at(11), 60))).toBe(false);
  });
});
