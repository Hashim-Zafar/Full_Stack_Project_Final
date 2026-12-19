import { BadRequestException, Injectable } from '@nestjs/common';
import { RequestType } from '../../../common/enums';
import { paginate } from '../../../common/helpers/pagination';
import { DiscoveryQuery } from '../../discovery/dto/discovery.query';
import { DiscoveryDataService } from '../../discovery/services/discovery-data.service';
import { DiscoveryService } from '../../discovery/services/discovery.service';
import { rankProvider } from '../helpers/rank-provider';

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly discovery: DiscoveryService,
    private readonly data: DiscoveryDataService,
  ) {}
  async recommend(customerId: string, query: DiscoveryQuery) {
    if (!query.serviceId || query.latitude === undefined || query.longitude === undefined)
      throw new BadRequestException('serviceId, latitude and longitude are required');
    const effective = {
      ...query,
      requestType:
        query.requestType ?? (query.scheduledAt ? RequestType.SCHEDULED : RequestType.IMMEDIATE),
    };
    const [items, history] = await Promise.all([
      this.discovery.candidates(effective),
      this.data.history(customerId),
    ]);
    const ranked = items
      .map((provider) => {
        const previousVisits = history.filter(
          (r) => r.providerId === provider.id && r.serviceId === query.serviceId,
        ).length;
        return { ...provider, ...rankProvider(provider, { budget: query.budget, previousVisits }) };
      })
      .sort((a, b) => b.matchScore - a.matchScore || a.id.localeCompare(b.id));
    return { ...paginate(ranked, query), algorithm: 'weighted-content-based-v1' };
  }
}
