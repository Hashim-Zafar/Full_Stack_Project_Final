import { distanceKm, isWithinServiceRadius } from './geo-distance.helper';

describe('geo distance', () => {
  const blueArea = { latitude: 33.7077, longitude: 73.0498 };
  const saddar = { latitude: 33.5973, longitude: 73.0479 };

  it('measures Islamabad Blue Area to Rawalpindi Saddar at roughly 12 km', () => {
    expect(distanceKm(blueArea, saddar)).toBeGreaterThan(11);
    expect(distanceKm(blueArea, saddar)).toBeLessThan(13);
  });

  it('checks the provider service radius', () => {
    const provider = { ...blueArea, serviceRadiusKm: 10 };
    expect(isWithinServiceRadius(provider, { latitude: 33.69, longitude: 73.04 })).toBe(true);
    expect(isWithinServiceRadius(provider, saddar)).toBe(false);
  });

  it('treats providers without a location as out of range', () => {
    const provider = { latitude: null, longitude: null, serviceRadiusKm: 10 };
    expect(isWithinServiceRadius(provider, blueArea)).toBe(false);
  });
});
