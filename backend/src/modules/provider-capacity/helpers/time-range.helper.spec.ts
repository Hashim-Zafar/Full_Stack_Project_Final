import { rangeFrom, rangesOverlap } from './time-range.helper';

describe('time ranges', () => {
  const at = (minute: number) => new Date(Date.UTC(2027, 0, 4, 5, minute));
  it('treats touching ranges as free (half-open)', () => {
    expect(rangesOverlap(rangeFrom(at(0), 30), rangeFrom(at(30), 30))).toBe(false);
  });
  it('detects overlap', () => {
    expect(rangesOverlap(rangeFrom(at(0), 31), rangeFrom(at(30), 30))).toBe(true);
  });
});
