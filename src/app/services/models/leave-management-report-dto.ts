/* tslint:disable */
/* eslint-disable */

import { MonthlyLeaveStatsDto } from '../models/monthly-leave-stats-dto';
import { LeaveTypeStatsDto } from '../models/leave-type-stats-dto';
import { DepartmentLeaveStatsDto } from '../models/department-leave-stats-dto';
import { EmployeeLeaveConsumptionDto } from '../models/employee-leave-consumption-dto';

export interface LeaveManagementReportDto {
  year?: number;
  totalEmployees?: number;
  totalLeaveDays?: number;
  leaveUtilizationRate?: number;
  averageRemainingBalance?: number;
  totalLeaveRequests?: number;
  monthlyStats?: Array<MonthlyLeaveStatsDto>;
  leaveTypeStats?: Array<LeaveTypeStatsDto>;
  departmentStats?: Array<DepartmentLeaveStatsDto>;
  topConsumers?: Array<EmployeeLeaveConsumptionDto>;
}
