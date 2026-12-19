import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { PageQuery } from '../../../common/dto/page.query';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { FamilyMemberDto } from '../dto/family-member.dto';
import { FamilyMembersService } from '../services/family-members.service';

@ApiTags('Customer family')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('customer/family-members')
export class FamilyMembersController {
  constructor(private readonly family: FamilyMembersService) {}
  @Get() list(@CurrentUser() user: AuthenticatedUser, @Query() q: PageQuery) {
    return this.family.list(user.id, q);
  }
  @Post() create(@CurrentUser() user: AuthenticatedUser, @Body() dto: FamilyMemberDto) {
    return this.family.create(user.id, dto);
  }
  @Put(':id') update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FamilyMemberDto,
  ) {
    return this.family.update(user.id, id, dto);
  }
  @Delete(':id') archive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.family.archive(user.id, id);
  }
}
