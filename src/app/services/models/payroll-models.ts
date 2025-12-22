/* tslint:disable */
/* eslint-disable */
/* Models for Payroll Module */

export enum CategorieRegle {
  BASIQUE = 'BASIQUE',
  ALLOCATION = 'ALLOCATION',
  BRUT = 'BRUT',
  CHARGES_SALARIALES = 'CHARGES_SALARIALES',
  CONTRIBUTION_SOCIALE = 'CONTRIBUTION_SOCIALE',
  IMPOT = 'IMPOT',
  NET = 'NET',
  AUTRE_ALLOCATION = 'AUTRE_ALLOCATION',
  AUTRE_DEDUCTION = 'AUTRE_DEDUCTION',
}

export enum StatutBulletin {
  BROUILLON = 'BROUILLON',
  CONFIRME = 'CONFIRME',
  ANNULE = 'ANNULE',
}

export interface RegleSalarialeDTO {
  id?: number;
  nom?: string;
  code?: string;
  categorie?: CategorieRegle;
  description?: string;
  formule?: string;
  taux?: number;
  montantFixe?: number;
  plafond?: number;
  active?: boolean;
  apparaitSurBulletin?: boolean;
  registreContribution?: string;
  estDeduction?: boolean;
}

export interface RegleSalarialeCreateDTO {
  nom: string;
  code: string;
  categorie: CategorieRegle;
  description?: string;
  formule?: string;
  taux?: number;
  montantFixe?: number;
  plafond?: number;
  active?: boolean;
  apparaitSurBulletin?: boolean;
  registreContribution?: string;
  estDeduction?: boolean;
}

export interface StructureRegleDTO {
  regleId?: number;
  sequence?: number;
  regle?: RegleSalarialeDTO;
}

export interface StructureSalarialeDTO {
  id?: number;
  nom?: string;
  code?: string;
  description?: string;
  active?: boolean;
  estParDefaut?: boolean;
  nombreRegles?: number;
  regles?: StructureRegleDTO[];
  createdDate?: string;
}

export interface StructureSalarialeCreateDTO {
  nom: string;
  code: string;
  description?: string;
  active?: boolean;
  estParDefaut?: boolean;
  regles?: Array<{ regleId: number; sequence: number }>;
}

export interface LignePaieDTO {
  id?: number;
  nom?: string;
  code?: string;
  categorie?: CategorieRegle;
  sequence?: number;
  montant?: number;
  taux?: number;
  base?: number;
  registreContribution?: string;
  note?: string;
}

export interface UnpaidDayDetailDTO {
  leaveType?: string;
  leaveTypeLabel?: string;
  daysCount?: number;
  deductedAmount?: number;
  dailyRate?: number;
  isUnjustified?: boolean;
}

export interface BulletinDTO {
  id?: number;
  reference?: string;
  employeeId?: number;
  employeeFullName?: string;
  employeeMatricule?: string;
  employeeDepartment?: string;
  employeePosition?: string;
  contractId?: number;
  structureId?: number;
  structureNom?: string;
  mois?: number;
  annee?: number;
  periode?: string;
  statut?: StatutBulletin;
  joursTravailles?: number;
  joursAbsence?: number;
  salaireBase?: number;
  totalAllocations?: number;
  salaireBrut?: number;
  totalDeductions?: number;
  salaireNet?: number;
  dateConfirmation?: string;
  datePaiement?: string;
  bulletinPdfPath?: string;
  commentaire?: string;
  lignes?: LignePaieDTO[];
  unpaidDaysDetails?: UnpaidDayDetailDTO[]; // ✅ NOUVEAU
  createdDate?: string;
  lastModifiedDate?: string;
}

export interface BulletinCreateDTO {
  employeeId: number;
  mois: number;
  annee: number;
  commentaire?: string;
}

export interface Page<T> {
  content?: T[];
  totalElements?: number;
  totalPages?: number;
  size?: number;
  number?: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
}
