/** Validated application input saved as a historical snapshot, not live offerings. */
export interface ApplicationServiceSnapshot {
  serviceId: string;
  inspectionFee: number;
  minPrice?: number | null;
  maxPrice?: number | null;
}
export interface ApplicationWorkingHourSnapshot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}
