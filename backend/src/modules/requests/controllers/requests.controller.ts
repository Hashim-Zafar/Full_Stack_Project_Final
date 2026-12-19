import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { toRequestMutationView } from '../helpers/request-view.helper';
import { CreateRequestDto } from '../dto/create-request.dto';
import { RequestQueryDto } from '../dto/request-query.dto';
import { RequestCreationService } from '../services/request-creation.service';
import { RequestQueryService } from '../services/request-query.service';

@ApiTags('Service requests')
@ApiBearerAuth()
@Controller('requests')
export class RequestsController {
  constructor(
    private readonly creation: RequestCreationService,
    private readonly queries: RequestQueryService,
  ) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateRequestDto) {
    return toRequestMutationView(await this.creation.create(user.id, dto), user.role);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: RequestQueryDto) {
    return this.queries.list(user, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.queries.getDetails(user, id);
  }
}
