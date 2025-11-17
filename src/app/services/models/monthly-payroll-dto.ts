/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour l'évolution mensuelle de la paie
 */
export interface MonthlyPayrollDto {
  year?: number;
  month?: number;
  monthName?: string;
  
  bulletinCount?: number;
  employeeCount?: number;
  
  totalGross?: number;
  totalNet?: number;
  totalDeductions?: number;
  totalAllocations?: number;
  totalPayrollCost?: number;
  
  averageGross?: number;
  averageNet?: number;
}
