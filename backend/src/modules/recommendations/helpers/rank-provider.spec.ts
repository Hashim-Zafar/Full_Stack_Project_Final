import { rankProvider } from './rank-provider';
import { ProviderResult } from '../../discovery/types/provider-result.types';
import { City, ProviderBusinessType } from '../../../common/enums';

const base: ProviderResult = {
  id: 'demo',
  name: 'Provider',
  businessType: ProviderBusinessType.INDEPENDENT,
  businessName: null,
  description: '',
  experienceYears: 5,
  city: City.ISLAMABAD,
  latitude: 33.7,
  longitude: 73.05,
  serviceRadiusKm: 10,
  isOnline: true,
  rating: 4.5,
  reviewCount: 20,
  distanceKm: 2,
  offerings: [
    {
      id: 'offering',
      serviceId: 'plumbing',
      name: 'Plumbing',
      categoryId: 'home',
      category: 'Household',
      inspectionFee: 50000,
      minPrice: 100000,
      maxPrice: 150000,
    },
  ],
};
describe('provider recommendations', () => {
  it('ranks nearer equally qualified providers higher', () => {
    expect(rankProvider(base, { previousVisits: 0 }).matchScore).toBeGreaterThan(
      rankProvider({ ...base, distanceKm: 8 }, { previousVisits: 0 }).matchScore,
    );
  });
  it('does not let providers boost proximity by inflating service radius', () => {
    expect(
      rankProvider({ ...base, distanceKm: 1, serviceRadiusKm: 2 }, { previousVisits: 0 })
        .matchScore,
    ).toBeGreaterThan(
      rankProvider({ ...base, distanceKm: 8, serviceRadiusKm: 100 }, { previousVisits: 0 })
        .matchScore,
    );
  });
  it('includes the inspection fee in budget fit', () => {
    expect(
      rankProvider(base, { budget: 150000, previousVisits: 0 }).features.affordability,
    ).toEqual(0.7);
    expect(
      rankProvider(base, { budget: 200000, previousVisits: 0 }).features.affordability,
    ).toEqual(1);
  });
  it('rewards completion history and price fit', () => {
    expect(rankProvider(base, { budget: 200000, previousVisits: 3 }).matchScore).toBeGreaterThan(
      rankProvider(base, { budget: 110000, previousVisits: 0 }).matchScore,
    );
  });
  it('smooths ratings from new providers and stays in range', () => {
    const r = rankProvider(
      { ...base, rating: null, reviewCount: 0, distanceKm: null },
      { previousVisits: 0 },
    );
    expect(r.matchScore).toBeGreaterThan(0);
    expect(r.matchScore).toBeLessThanOrEqual(100);
    expect(Object.values(r.weights).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
});
