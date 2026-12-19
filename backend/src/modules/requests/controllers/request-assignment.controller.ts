import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { toRequestMutationView } from '../helpers/request-view.helper';
import { AssignEmployeeDto } from '../dto/assign-employee.dto';
import { RequestAssignmentService } from '../services/request-assignment.service';

@ApiTags('Service requests')
@ApiBearerAuth()
@Controller('requests/:id/assignment')
export class RequestAssignmentController {
  constructor(private readonly assignments: RequestAssignmentService) {}

  @Patch()
  @Roles(UserRole.PROVIDER)
  async reassign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignEmployeeDto,
  ) {
    return toRequestMutationView(
      await this.assignments.reassign(user, id, dto.employeeId),
      user.role,
    );
  }
}
