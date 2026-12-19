import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { AttachmentType } from '../../common/enums';
import { ServiceRequest } from './service-request.entity';
import { User } from './user.entity';

@Entity('request_attachments')
@Check("attachment_type IN ('PROBLEM', 'BEFORE', 'AFTER')")
export class RequestAttachment extends BaseEntity {
  @Column({ name: 'request_id', type: 'uuid' })
  requestId!: string;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest;

  @Column({ name: 'uploaded_by_id', type: 'uuid' })
  uploadedById!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'uploaded_by_id' })
  uploadedBy!: User;

  @Column({ name: 'file_path', type: 'text' })
  filePath!: string;

  @Column({ name: 'attachment_type', type: 'varchar' })
  attachmentType!: AttachmentType;
}
