import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { DemoDocumentType } from '../../common/enums';
import { ProviderApplication } from './provider-application.entity';

@Entity('provider_application_documents')
@Index('idx_application_documents_application', ['applicationId'])
@Unique(['filePath'])
@Check("document_type IN ('DEMO_ID','DEMO_CERTIFICATE','DEMO_EXPERIENCE')")
@Check("content_type IN ('application/pdf','image/jpeg','image/png')")
export class ProviderApplicationDocument extends BaseEntity {
  @Column({ name: 'application_id', type: 'uuid' })
  applicationId!: string;

  @ManyToOne(() => ProviderApplication, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'application_id' })
  application!: ProviderApplication;

  @Column({ name: 'document_type', type: 'varchar' })
  documentType!: DemoDocumentType;

  @Column({ name: 'file_path', type: 'text', select: false })
  filePath!: string;

  @Column({ name: 'original_name', type: 'text' })
  originalName!: string;

  @Column({ name: 'content_type', type: 'varchar' })
  contentType!: string;
}
