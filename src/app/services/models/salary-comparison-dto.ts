/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour la comparaison entre salaire contractuel et réel
 */
export interface SalaryComparisonDto {
  // Salaires contractuels
  totalContractualSalary?: number;
  averageContractualSalary?: number;

  // Salaires réels payés
  totalActualGross?: number;
  totalActualNet?: number;
  averageActualGross?: number;
  averageActualNet?: number;

  // Écarts
  grossDifference?: number;
  grossDifferencePercentage?: number;

  // Raisons des écarts
  totalAbsenceDeductions?: number;
  totalBonuses?: number;
  totalOvertime?: number;

  // Impact congés non payés
  unpaidLeaveImpactedCount?: number; // Nombre d'employés avec congés non payés
  unpaidLeaveTotalImpact?: number; // Impact financier total (TND)
}
