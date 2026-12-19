import { UserRole } from '../enums';
export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}
