import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { VerificationStatus } from '../../common/enums';
import { ProviderProfile } from './provider-profile.entity';

@Entity('provider_documents')
@Check("verification_status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')")
export class ProviderDocument extends BaseEntity {
  @Column({ name: 'provider_id', type: 'uuid' })
  providerId!: string;

  @ManyToOne(() => ProviderProfile, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'provider_id' })
  provider!: ProviderProfile;

  @Column({ name: 'document_type', type: 'text' })
  documentType!: string;

  @Column({ name: 'file_path', type: 'text' })
  filePath!: string;

  @Column({ name: 'verification_status', type: 'varchar', default: VerificationStatus.PENDING })
  verificationStatus!: VerificationStatus;
}
