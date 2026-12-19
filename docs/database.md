# Shared entities

All IDs UUID; timestamps createdAt/updatedAt UTC. All amounts integer PKR minor units (100 = Rs. 1). FK fields use scalar ID and relation. IDs: providerId always ProviderProfile.id, userId/customerId always User.id. Schema and migration owned by ChatGPT.

- User (users): email:text, passwordHash:text, name:text, phone:text?, role:UserRole, accountStatus:AccountStatus=ACTIVE
- ProviderProfile (provider_profiles): userId:uuid@User, description:text=, experienceYears:int=0, verificationStatus:VerificationStatus=PENDING, verificationNote:text?, city:City?, latitude:float?, longitude:float?, serviceRadiusKm:float=10, isOnline:bool=false
- ProviderDocument (provider_documents): providerId:uuid@ProviderProfile, documentType:text, filePath:text, verificationStatus:VerificationStatus=PENDING
- Address (addresses): customerId:uuid@User, label:text, address:text, city:City, latitude:float, longitude:float
- ServiceCategory (service_categories): name:text, description:text=, isActive:bool=true
- Service (services): categoryId:uuid@ServiceCategory, name:text, description:text=, isActive:bool=true
- ProviderService (provider_services): providerId:uuid@ProviderProfile, serviceId:uuid@Service, inspectionFee:int=0, minPrice:int?, maxPrice:int?
- ProviderAvailability (provider_availability): providerId:uuid@ProviderProfile, dayOfWeek:int, startTime:time, endTime:time
- ServiceRequest (service_requests): customerId:uuid@User, providerId:uuid@ProviderProfile, serviceId:uuid@Service, addressId:uuid?@Address, recipientName:text, recipientPhone:text?, serviceAddress:text, city:City, latitude:float, longitude:float, description:text, requestType:RequestType, scheduledAt:date?, durationMinutes:int=60, completionConfirmedAt:date?, status:RequestStatus=REQUESTED
- RequestAttachment (request_attachments): requestId:uuid@ServiceRequest, uploadedById:uuid@User, filePath:text, attachmentType:AttachmentType
- RequestStatusHistory (request_status_history): requestId:uuid@ServiceRequest, changedById:uuid@User, previousStatus:RequestStatus?, newStatus:RequestStatus, note:text?
- Quotation (quotations): requestId:uuid@ServiceRequest, version:int, status:QuotationStatus=PENDING, totalAmount:int, note:text?
- QuotationItem (quotation_items): quotationId:uuid@Quotation, description:text, quantity:int, unitPrice:int
- Payment (payments): requestId:uuid@ServiceRequest, quotationId:uuid@Quotation, totalAmount:int, commissionAmount:int, providerEarnings:int, status:PaymentStatus=PENDING, settledAt:date?
- Message (messages): requestId:uuid@ServiceRequest, senderId:uuid@User, content:text
- Review (reviews): requestId:uuid@ServiceRequest, customerId:uuid@User, providerId:uuid@ProviderProfile, rating:int, comment:text?
- Notification (notifications): userId:uuid@User, requestId:uuid?@ServiceRequest, type:text, message:text, readAt:date?
- Dispute (disputes): requestId:uuid@ServiceRequest, raisedById:uuid@User, reason:text, resolution:text?, status:DisputeStatus=OPEN
- AuditLog (audit_logs): actorId:uuid?@User, action:text, entityType:text, entityId:uuid?, details:json?
