import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PageQuery } from '../../../common/dto/page.query';
import { AvailabilityStatusDto, UpdateProviderProfileDto } from '../dto/provider-profile.dto';
import { CreateProviderOfferingDto, UpdateProviderOfferingDto } from '../dto/provider-offering.dto';
import { ReplaceWorkingHoursDto } from '../dto/working-hours.dto';
import { ProviderProfileService } from '../services/provider-profile.service';
import { ProviderOfferingsService } from '../services/provider-offerings.service';
import { ProviderWorkingHoursService } from '../services/provider-working-hours.service';

@ApiTags('Provider management')
@ApiBearerAuth()
@Roles(UserRole.PROVIDER)
@Controller('providers/me')
export class ProviderSelfController {
  constructor(
    private readonly profiles: ProviderProfileService,
    private readonly offerings: ProviderOfferingsService,
    private readonly hours: ProviderWorkingHoursService,
  ) {}
  @Get() get(@CurrentUser() user: AuthenticatedUser) {
    return this.profiles.getByUser(user.id);
  }
  @Patch() update(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateProviderProfileDto) {
    return this.profiles.update(user.id, dto);
  }
  @Patch('availability-status') status(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AvailabilityStatusDto,
  ) {
    return this.profiles.setOnline(user.id, dto.isOnline);
  }
  @Get('availability') availability(@CurrentUser() user: AuthenticatedUser) {
    return this.hours.list(user.id);
  }
  @Put('availability') replace(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReplaceWorkingHoursDto,
  ) {
    return this.hours.replace(user.id, dto.slots);
  }
  @Get('services') services(@CurrentUser() user: AuthenticatedUser, @Query() query: PageQuery) {
    return this.offerings.list(user.id, query);
  }
  @Post('services') create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProviderOfferingDto,
  ) {
    return this.offerings.create(user.id, dto);
  }
  @Patch('services/:id') change(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProviderOfferingDto,
  ) {
    return this.offerings.update(user.id, id, dto);
  }
  @Delete('services/:id') remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.offerings.remove(user.id, id);
  }
}
