import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AccountStatus, RequestStatus, VerificationStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ProviderProfile, Review } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { PaginationQueryDto } from '../../workflow/shared/dto/pagination-query.dto';
import { isUniqueViolation } from '../../workflow/shared/helpers/database-error.helper';
import { toPage, toSkip } from '../../workflow/shared/helpers/pagination.helper';
import { REVIEWABLE_STATUSES } from '../constants/review.constants';
import { CreateReviewDto } from '../dto/create-review.dto';
import { ProviderReviewPage } from '../types/public-review';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthenticatedUser, requestId: string, dto: CreateReviewDto): Promise<Review> {
    try {
      return await this.db.transaction(async (manager) => {
        const request = await this.access.findForUser(user, requestId, {
          allowAdmin: false,
          manager,
        });
        this.access.assertCustomerOwner(user, request);
        const eligible =
          REVIEWABLE_STATUSES.includes(request.status) &&
          (request.status === RequestStatus.SETTLED || request.completionConfirmedAt !== null);
        if (!eligible)
          throw new ConflictException(
            'Only confirmed completed or settled requests can be reviewed',
          );

        const repository = manager.getRepository(Review);
        const review = await repository.save(
          repository.create({
            requestId,
            customerId: user.id,
            providerId: request.providerId,
            rating: dto.rating,
            comment: dto.comment?.trim() || null,
          }),
        );
        await this.notifications.notify(manager, {
          userId: await this.access.getProviderUserId(request.providerId, manager),
          requestId,
          type: NotificationType.REVIEW_RECEIVED,
          message: `You received a ${dto.rating}-star review`,
        });
        return review;
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('This request has already been reviewed');
      throw error;
    }
  }

  async listForProvider(
    providerId: string,
    query: PaginationQueryDto,
  ): Promise<ProviderReviewPage> {
    const provider = await this.db.getRepository(ProviderProfile).findOne({
      where: {
        id: providerId,
        verificationStatus: VerificationStatus.APPROVED,
        user: { accountStatus: AccountStatus.ACTIVE },
      },
    });
    if (!provider) throw new NotFoundException('Provider not found');

    const repository = this.db.getRepository(Review);
    const [reviews, total] = await repository.findAndCount({
      where: { providerId },
      relations: { customer: true },
      order: { createdAt: 'DESC' },
      skip: toSkip(query),
      take: query.limit,
    });
    const summary = await repository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .where('review.provider_id = :providerId', { providerId })
      .getRawOne<{ average: string | null }>();

    const items = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      reviewerFirstName: review.customer.name.trim().split(/\s+/)[0],
      createdAt: review.createdAt,
    }));
    const average = summary?.average ? Math.round(Number(summary.average) * 100) / 100 : null;
    return { ...toPage(items, total, query), averageRating: average, reviewCount: total };
  }
}
