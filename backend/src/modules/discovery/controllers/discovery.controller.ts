import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { DiscoveryQuery } from '../dto/discovery.query';
import { DiscoveryService } from '../services/discovery.service';
@ApiTags('Provider discovery')
@Public()
@Controller('providers')
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}
  @Get() list(@Query() query: DiscoveryQuery) {
    return this.discovery.list(query);
  }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string) {
    return this.discovery.get(id);
  }
}
