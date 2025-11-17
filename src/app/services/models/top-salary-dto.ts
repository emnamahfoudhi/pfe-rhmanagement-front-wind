/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour le top des salaires
 */
export interface TopSalaryDto {
  employeeId?: number;
  employeeName?: string;
  departmentName?: string;
  positionTitle?: string;
  
  grossSalary?: number;
  netSalary?: number;
  totalDeductions?: number;
  
  rank?: number;
}
