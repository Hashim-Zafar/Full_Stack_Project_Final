import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Address } from '../../../database/entities';
import { PageQuery } from '../../../common/dto/page.query';
import { rethrowDatabaseConflict } from '../../../common/helpers/db-conflict';
import { CreateAddressDto, UpdateAddressDto } from '../dto/address.dto';

@Injectable()
export class AddressesService {
  constructor(private readonly db: DataSource) {}
  async list(customerId: string, query: PageQuery) {
    const { page, limit } = query;
    const [items, total] = await this.db.getRepository(Address).findAndCount({
      where: { customerId },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
  create(customerId: string, dto: CreateAddressDto) {
    return this.db.getRepository(Address).save({ ...dto, customerId });
  }
  async update(customerId: string, id: string, dto: UpdateAddressDto) {
    const repo = this.db.getRepository(Address);
    const item = await repo.findOneBy({ id, customerId });
    if (!item) throw new NotFoundException('Address not found');
    return repo.save(Object.assign(item, dto));
  }
  async remove(customerId: string, id: string) {
    try {
      const result = await this.db.getRepository(Address).delete({ customerId, id });
      if (!result.affected) throw new NotFoundException('Address not found');
      return { deleted: true };
    } catch (error) {
      rethrowDatabaseConflict(error);
    }
  }
}
