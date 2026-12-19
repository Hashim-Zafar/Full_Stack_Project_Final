import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProviderBusinessType, RequestType } from '../../../common/enums';
import { paginate } from '../../../common/helpers/pagination';
import { parseFutureSchedule } from '../../../common/helpers/schedule';
import { DiscoveryQuery, ProviderSort } from '../dto/discovery.query';
import { ProviderResult } from '../types/provider-result.types';
import { haversineKm } from '../helpers/distance';
import { DiscoveryDataService } from './discovery-data.service';
import { CapacitySnapshotService } from '../../provider-capacity/services/capacity-snapshot.service';
import {
  evaluateProviderCapacity,
  hasQualifiedStaff,
} from '../../provider-capacity/helpers/evaluate-capacity.helper';

@Injectable()
export class DiscoveryService {
  constructor(
    private readonly data: DiscoveryDataService,
    private readonly capacity: CapacitySnapshotService,
  ) {}
  async candidates(
    query: DiscoveryQuery,
    providerId?: string,
    providerIds?: string[],
  ): Promise<ProviderResult[]> {
    if ((query.latitude === undefined) !== (query.longitude === undefined))
      throw new BadRequestException('Latitude and longitude must be supplied together');
    if (
      (query.maxDistanceKm !== undefined || query.sort === ProviderSort.DISTANCE) &&
      query.latitude === undefined
    )
      throw new BadRequestException('Coordinates required for distance filter or sort');
    if (query.requestType === RequestType.SCHEDULED && !query.scheduledAt)
      throw new BadRequestException('scheduledAt required for scheduled requests');
    if (query.requestType === RequestType.IMMEDIATE && query.scheduledAt)
      throw new BadRequestException('Immediate requests cannot have scheduledAt');
    const now = new Date();
    const when = query.scheduledAt ? parseFutureSchedule(query.scheduledAt, now) : null;
    const rows = await this.data.offerings(query, providerId, providerIds);
    const ids = [...new Set(rows.map((r) => r.providerId))];
    const [ratings, completed] = await Promise.all([
      this.data.ratings(ids),
      this.data.completedCounts(ids),
    ]);
    const requestedTime = when ?? (query.requestType === RequestType.IMMEDIATE ? now : null);
    // Same snapshot + rule as request creation and acceptance (ProviderCapacityService).
    const snapshot = await this.capacity.load(ids, now);
    const grouped = new Map<string, ProviderResult>();
    for (const row of rows) {
      const p = row.provider,
        rating = ratings.get(p.id);
      if (query.minRating !== undefined && (!rating || rating.rating < query.minRating)) continue;
      let distance: number | null = null;
      if (query.latitude !== undefined && query.longitude !== undefined) {
        if (p.latitude === null || p.longitude === null) continue;
        distance = haversineKm(query.latitude, query.longitude, p.latitude, p.longitude);
        if (distance > p.serviceRadiusKm || distance > (query.maxDistanceKm ?? 100)) continue;
      }
      const capacity = snapshot.providers.get(p.id);
      if (!capacity) continue;
      if (requestedTime) {
        const outcome = evaluateProviderCapacity(
          capacity,
          {
            serviceId: row.serviceId,
            requestType: when ? RequestType.SCHEDULED : RequestType.IMMEDIATE,
            start: requestedTime,
            durationMinutes: query.durationMinutes,
            now,
          },
          snapshot.acceptedTimes,
        );
        if (!outcome.available) continue;
      } else if (
        p.businessType === ProviderBusinessType.TEAM &&
        !hasQualifiedStaff(capacity, row.serviceId)
      )
        continue;
      let result = grouped.get(p.id);
      if (!result) {
        result = {
          id: p.id,
          name: p.user.name,
          businessType: p.businessType,
          businessName: p.businessName,
          description: p.description,
          experienceYears: p.experienceYears,
          city: p.city,
          latitude: p.latitude === null ? null : Number(p.latitude.toFixed(2)),
          longitude: p.longitude === null ? null : Number(p.longitude.toFixed(2)),
          serviceRadiusKm: p.serviceRadiusKm,
          isOnline: p.isOnline,
          rating: rating ? Number(rating.rating.toFixed(2)) : null,
          reviewCount: rating?.count ?? 0,
          completedJobs: completed.get(p.id) ?? 0,
          distanceKm: distance === null ? null : Number(distance.toFixed(1)),
          offerings: [],
        };
        grouped.set(p.id, result);
      }
      result.offerings.push({
        id: row.id,
        serviceId: row.serviceId,
        name: row.service.name,
        categoryId: row.service.categoryId,
        category: row.service.category.name,
        inspectionFee: row.inspectionFee,
        minPrice: row.minPrice,
        maxPrice: row.maxPrice,
      });
    }
    return [...grouped.values()];
  }
  async list(query: DiscoveryQuery) {
    const items = await this.candidates(query);
    const price = (p: ProviderResult) =>
      Math.min(...p.offerings.map((o) => o.inspectionFee + (o.minPrice ?? 0)));
    items.sort((a, b) => {
      let delta = 0;
      if (query.sort === ProviderSort.DISTANCE)
        delta = (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      else if (query.sort === ProviderSort.PRICE) delta = price(a) - price(b);
      else delta = (b.rating ?? 0) - (a.rating ?? 0) || b.reviewCount - a.reviewCount;
      return delta || a.id.localeCompare(b.id);
    });
    return paginate(items, query);
  }
  async get(id: string) {
    const [item] = await this.candidates(new DiscoveryQuery(), id);
    if (!item) throw new NotFoundException('Provider not found');
    return item;
  }
}
