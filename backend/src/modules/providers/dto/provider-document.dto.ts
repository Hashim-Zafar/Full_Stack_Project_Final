import { IsIn } from 'class-validator';
export class ProviderDocumentDto {
  @IsIn(['DEMO_ID', 'DEMO_CERTIFICATE', 'DEMO_EXPERIENCE']) documentType!: string;
}
