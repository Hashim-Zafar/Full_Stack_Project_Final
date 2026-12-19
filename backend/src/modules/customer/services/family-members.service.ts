import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { PageQuery } from '../../../common/dto/page.query';
import { FamilyMember } from '../../../database/entities';
import { FamilyMemberDto } from '../dto/family-member.dto';

@Injectable()
export class FamilyMembersService {
  constructor(private readonly db: DataSource) {}
  async list(customerId: string, q: PageQuery) {
    const [items, total] = await this.db.getRepository(FamilyMember).findAndCount({
      where: { customerId, archivedAt: IsNull() },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    return { items, total, page: q.page, limit: q.limit };
  }
  async create(customerId: string, dto: FamilyMemberDto) {
    return this.db.getRepository(FamilyMember).save(this.fields(customerId, dto));
  }
  async update(customerId: string, id: string, dto: FamilyMemberDto) {
    return this.db.transaction(async (manager) => {
      const repo = manager.getRepository(FamilyMember);
      const member = await repo.findOne({
        where: { id, customerId, archivedAt: IsNull() },
        lock: { mode: 'pessimistic_write' },
      });
      if (!member) throw new NotFoundException('Family member not found');
      return repo.save({ ...member, ...this.fields(customerId, dto) });
    });
  }
  async archive(customerId: string, id: string) {
    const changed = await this.db
      .getRepository(FamilyMember)
      .update({ id, customerId, archivedAt: IsNull() }, { archivedAt: new Date() });
    if (!changed.affected) throw new NotFoundException('Family member not found');
    return { deleted: true };
  }
  private fields(customerId: string, dto: FamilyMemberDto) {
    return {
      customerId,
      name: dto.name,
      relationship: dto.relationship,
      phone: dto.phone || null,
      address: dto.address,
      city: dto.city,
      latitude: dto.latitude,
      longitude: dto.longitude,
      consentConfirmedAt: new Date(),
    };
  }
}
