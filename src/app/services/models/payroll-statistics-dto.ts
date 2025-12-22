/* tslint:disable */
/* eslint-disable */
import { MonthlyPayrollDto } from './monthly-payroll-dto';
import { DepartmentPayrollDto } from './department-payroll-dto';
import { StructurePayrollDto } from './structure-payroll-dto';
import { PaymentModeStatsDto } from './payment-mode-stats-dto';
import { SalaryComparisonDto } from './salary-comparison-dto';
import { TopSalaryDto } from './top-salary-dto';

/**
 * DTO pour les statistiques de paie professionnelles
 * Basé sur les bulletins de paie confirmés
 */
export interface PayrollStatisticsDto {
  year?: number;
  month?: number;

  // KPIs GLOBAUX
  totalGrossSalary?: number;
  totalNetSalary?: number;
  totalDeductions?: number;
  totalAllocations?: number;

  // Charges patronales & cotisations
  totalEmployerCharges?: number;
  totalCNSS?: number;
  totalCSS?: number;
  totalIRPP?: number;

  // Coût réel total
  totalPayrollCost?: number;

  // Moyennes
  averageGrossSalary?: number;
  averageNetSalary?: number;
  averageDeductionRate?: number;

  // Volumes
  totalBulletins?: number;
  totalEmployees?: number;

  // MÉTRIQUES JOURS ET ABSENCES
  totalScheduledDays?: number;          // Total jours prévus (26 * bulletins)
  totalActualWorkedDays?: number;       // Total jours réellement travaillés
  totalAbsenceDays?: number;            // Total jours absence non payée
  absenceRate?: number;                 // Taux absence en %
  unpaidDaysFinancialImpact?: number;   // Impact financier (TND)

  // ÉVOLUTIONS TEMPORELLES
  monthlyEvolution?: Array<MonthlyPayrollDto>;

  // RÉPARTITIONS
  departmentBreakdown?: Array<DepartmentPayrollDto>;
  structureBreakdown?: Array<StructurePayrollDto>;
  paymentModeStats?: { [key: string]: PaymentModeStatsDto };

  // COMPARAISONS
  salaryComparison?: SalaryComparisonDto;

  // TOP SALAIRES
  topSalaries?: Array<TopSalaryDto>;

  // INDICATEURS DE PERFORMANCE
  globalChargeRate?: number;
  salaryStandardDeviation?: number;
  coefficientOfVariation?: number;
}
