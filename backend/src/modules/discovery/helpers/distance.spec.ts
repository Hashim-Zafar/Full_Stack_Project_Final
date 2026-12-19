import { haversineKm } from './distance';
describe('haversine distance', () => {
  it('returns zero for identical coordinates', () =>
    expect(haversineKm(33.7, 73.05, 33.7, 73.05)).toBe(0));
  it('estimates nearby Islamabad/Rawalpindi points symmetrically', () => {
    const distance = haversineKm(33.69, 73.04, 33.61, 73.07);
    expect(distance).toBeGreaterThan(8);
    expect(distance).toBeLessThan(10);
    expect(distance).toBeCloseTo(haversineKm(33.61, 73.07, 33.69, 73.04));
  });
});
