import { User } from './user.entity';
export { User };
import { ProviderProfile } from './provider-profile.entity';
export { ProviderProfile };
import { ProviderDocument } from './provider-document.entity';
export { ProviderDocument };
import { Address } from './address.entity';
export { Address };
import { ServiceCategory } from './service-category.entity';
export { ServiceCategory };
import { Service } from './service.entity';
export { Service };
import { ProviderService } from './provider-service.entity';
export { ProviderService };
import { ProviderAvailability } from './provider-availability.entity';
export { ProviderAvailability };
import { ServiceRequest } from './service-request.entity';
export { ServiceRequest };
import { RequestAttachment } from './request-attachment.entity';
export { RequestAttachment };
import { RequestStatusHistory } from './request-status-history.entity';
export { RequestStatusHistory };
import { Quotation } from './quotation.entity';
export { Quotation };
import { QuotationItem } from './quotation-item.entity';
export { QuotationItem };
import { Payment } from './payment.entity';
export { Payment };
import { Message } from './message.entity';
export { Message };
import { Review } from './review.entity';
export { Review };
import { Notification } from './notification.entity';
export { Notification };
import { Dispute } from './dispute.entity';
export { Dispute };
import { AuditLog } from './audit-log.entity';
export { AuditLog };

import { ProviderApplication } from './provider-application.entity';
export { ProviderApplication };
import { ProviderApplicationDocument } from './provider-application-document.entity';
export { ProviderApplicationDocument };
import { EmailOutbox } from './email-outbox.entity';
export { EmailOutbox };
import { ProviderEmployee } from './provider-employee.entity';
export { ProviderEmployee };
import { EmployeeService } from './employee-service.entity';
export { EmployeeService };
import { EmployeeAvailability } from './employee-availability.entity';
export { EmployeeAvailability };
import { EmployeeTimeOff } from './employee-time-off.entity';
export { EmployeeTimeOff };

import { FamilyMember } from './family-member.entity';
export { FamilyMember };
import { FavoriteProvider } from './favorite-provider.entity';
export { FavoriteProvider };

export const ENTITIES = [
  FamilyMember,
  FavoriteProvider,
  User,
  ProviderProfile,
  ProviderDocument,
  Address,
  ServiceCategory,
  Service,
  ProviderService,
  ProviderAvailability,
  ServiceRequest,
  RequestAttachment,
  RequestStatusHistory,
  Quotation,
  QuotationItem,
  Payment,
  Message,
  Review,
  Notification,
  Dispute,
  AuditLog,
  ProviderApplication,
  ProviderApplicationDocument,
  EmailOutbox,
  ProviderEmployee,
  EmployeeService,
  EmployeeAvailability,
  EmployeeTimeOff,
];
