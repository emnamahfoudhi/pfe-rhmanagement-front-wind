/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour représenter une période d'absence
 */
export interface AbsencePeriodDto {
  startDate?: string;
  endDate?: string;
  days?: number;
}

/**
 * DTO pour les détails d'absence par employé avec dates
 */
export interface AbsenceDetailDto {
  employeeId?: number;
  employeeName?: string;
  departmentName?: string;
  totalAbsenceDays?: number;
  absenceCount?: number;
  percentageOfTotal?: number;
  absencePeriods?: Array<AbsencePeriodDto>;
}
