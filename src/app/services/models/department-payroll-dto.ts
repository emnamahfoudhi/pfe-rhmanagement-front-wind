/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour les statistiques de paie par département
 */
export interface DepartmentPayrollDto {
  departmentId?: number;
  departmentName?: string;
  departmentCode?: string;
  
  employeeCount?: number;
  bulletinCount?: number;
  
  totalGross?: number;
  totalNet?: number;
  totalPayrollCost?: number;
  
  averageGross?: number;
  averageNet?: number;
  
  percentageOfTotalCost?: number;
}
