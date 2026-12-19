import { BadRequestException } from '@nestjs/common';
import { ProviderBusinessType } from '../../../common/enums';

/** TEAM providers must name an employee; independent providers must not. */
export function assertEmployeeChoice(
  businessType: ProviderBusinessType,
  employeeId: string | undefined,
): void {
  if (businessType === ProviderBusinessType.TEAM && !employeeId)
    throw new BadRequestException('employeeId is required for team providers');
  if (businessType === ProviderBusinessType.INDEPENDENT && employeeId)
    throw new BadRequestException('Independent providers accept jobs themselves; omit employeeId');
}
