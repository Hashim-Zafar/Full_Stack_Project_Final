import type { ApplicationDraft } from "../application-draft";
import type { StepErrors } from "../../../validation/application";

export interface StepProps {
  draft: ApplicationDraft;
  set: (patch: Partial<ApplicationDraft>) => void;
  errors: StepErrors;
}

export const err = (e: StepErrors, k: string) => e[k] ?? undefined;
