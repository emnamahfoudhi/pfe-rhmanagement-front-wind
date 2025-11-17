/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour les statistiques de paie par structure salariale
 */
export interface StructurePayrollDto {
  structureId?: number;
  structureName?: string;
  structureCode?: string;
  
  employeeCount?: number;
  bulletinCount?: number;
  
  totalGross?: number;
  totalNet?: number;
  totalDeductions?: number;
  
  averageGross?: number;
  averageNet?: number;
  averageDeductionRate?: number;
  
  percentageOfTotal?: number;
}
