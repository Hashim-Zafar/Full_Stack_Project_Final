import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { toRequestMutationView } from '../helpers/request-view.helper';
import { AcceptRequestDto } from '../dto/accept-request.dto';
import { ReasonDto } from '../dto/reason.dto';
import { UpdateRequestStatusDto } from '../dto/update-request-status.dto';
import { RequestLifecycleService } from '../services/request-lifecycle.service';
import { RequestResponseService } from '../services/request-response.service';

@ApiTags('Service requests')
@ApiBearerAuth()
@Controller('requests/:id')
export class RequestLifecycleController {
  constructor(
    private readonly responses: RequestResponseService,
    private readonly lifecycle: RequestLifecycleService,
  ) {}

  @Post('accept')
  @HttpCode(200)
  @Roles(UserRole.PROVIDER)
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AcceptRequestDto,
  ) {
    return this.responses.accept(user, id, dto.employeeId);
  }

  @Post('reject')
  @HttpCode(200)
  @Roles(UserRole.PROVIDER)
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.responses.reject(user, id, dto.reason);
  }

  @Patch('status')
  @Roles(UserRole.PROVIDER, UserRole.ADMIN)
  updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRequestStatusDto,
  ) {
    return this.lifecycle.updateStatus(user, id, dto);
  }

  @Post('cancel')
  @HttpCode(200)
  @Roles(UserRole.CUSTOMER, UserRole.PROVIDER)
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return toRequestMutationView(await this.lifecycle.cancel(user, id, dto.reason), user.role);
  }

  @Post('confirm-completion')
  @HttpCode(200)
  @Roles(UserRole.CUSTOMER)
  async confirmCompletion(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return toRequestMutationView(await this.lifecycle.confirmCompletion(user, id), user.role);
  }
}
