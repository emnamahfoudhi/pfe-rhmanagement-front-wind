/* tslint:disable */
/* eslint-disable */

export interface MonthlyLeaveStatsDto {
  year?: number;
  month?: number;
  monthName?: string;
  totalLeaveDays?: number;
  activeEmployees?: number;
  leaveRequests?: number;
  leavesByType?: { [key: string]: number };
}
