import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { RequestType } from '../../../common/enums';
import { paginate } from '../../../common/helpers/pagination';
import { parseFutureSchedule } from '../../../common/helpers/schedule';
import { DiscoveryQuery, ProviderSort } from '../dto/discovery.query';
import { ProviderResult } from '../types/provider-result.types';
import { haversineKm } from '../helpers/distance';
import { fitsWeeklyHours, hasConflict } from '../helpers/availability-filter';
import { DiscoveryDataService } from './discovery-data.service';

@Injectable()
export class DiscoveryService {
  constructor(private readonly data: DiscoveryDataService) {}
  async candidates(query: DiscoveryQuery, providerId?: string): Promise<ProviderResult[]> {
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
    const rows = await this.data.offerings(query, providerId);
    const ids = [...new Set(rows.map((r) => r.providerId))];
    const ratings = await this.data.ratings(ids);
    const requestedTime = when ?? (query.requestType === RequestType.IMMEDIATE ? now : null);
    const availability = requestedTime ? await this.data.availability(ids) : null;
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
      if (requestedTime && availability) {
        if (!when && !p.isOnline) continue;
        if (
          when &&
          !fitsWeeklyHours(
            availability.hours.filter((h) => h.providerId === p.id),
            when,
            query.durationMinutes,
          )
        )
          continue;
        if (
          hasConflict(
            availability.requests.filter((r) => r.providerId === p.id),
            requestedTime,
            query.durationMinutes,
            now,
            when ? RequestType.SCHEDULED : RequestType.IMMEDIATE,
            availability.acceptedTimes,
          )
        )
          continue;
      }
      let result = grouped.get(p.id);
      if (!result) {
        result = {
          id: p.id,
          name: p.user.name,
          description: p.description,
          experienceYears: p.experienceYears,
          city: p.city,
          latitude: p.latitude === null ? null : Number(p.latitude.toFixed(2)),
          longitude: p.longitude === null ? null : Number(p.longitude.toFixed(2)),
          serviceRadiusKm: p.serviceRadiusKm,
          isOnline: p.isOnline,
          rating: rating ? Number(rating.rating.toFixed(2)) : null,
          reviewCount: rating?.count ?? 0,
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
