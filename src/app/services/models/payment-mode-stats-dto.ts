/* tslint:disable */
/* eslint-disable */

/**
 * DTO pour les statistiques par mode de paiement
 */
export interface PaymentModeStatsDto {
  paymentMode?: string;
  employeeCount?: number;
  totalAmount?: number;
  averageAmount?: number;
  percentageOfTotal?: number;
}
