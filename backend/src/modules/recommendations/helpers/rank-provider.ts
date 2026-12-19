import { ProviderResult } from '../../discovery/types/provider-result.types';

export interface RankingPreferences {
  budget?: number;
  previousVisits: number;
}
export function rankProvider(provider: ProviderResult, prefs: RankingPreferences) {
  const proximity =
    provider.distanceKm === null
      ? 0.5
      : Math.max(0, 1 - provider.distanceKm / provider.serviceRadiusKm);
  // Bayesian smoothing prevents one review from dominating established ratings.
  const quality =
    ((provider.rating ?? 3.5) * provider.reviewCount + 3.5 * 5) / (provider.reviewCount + 5) / 5;
  const budget = prefs.budget;
  const affordability =
    budget === undefined
      ? 0.5
      : Math.max(
          ...provider.offerings.map((o) => {
            if (o.minPrice === null && o.maxPrice === null) return 0.5;
            if (o.maxPrice !== null && o.maxPrice <= budget) return 1;
            if (o.minPrice !== null && o.minPrice <= budget) return 0.7;
            return 0.3;
          }),
        );
  const familiarity = Math.min(1, prefs.previousVisits / 3);
  const experience = Math.min(1, provider.experienceYears / 10);
  // Service relevance is a hard eligibility filter. Rank remaining candidate features.
  const weights = {
    proximity: 0.35,
    quality: 0.3,
    affordability: 0.15,
    familiarity: 0.1,
    experience: 0.1,
  };
  const features = { proximity, quality, affordability, familiarity, experience };
  const score =
    100 *
    (proximity * weights.proximity +
      quality * weights.quality +
      affordability * weights.affordability +
      familiarity * weights.familiarity +
      experience * weights.experience);
  return { matchScore: Number(score.toFixed(1)), features, weights };
}
