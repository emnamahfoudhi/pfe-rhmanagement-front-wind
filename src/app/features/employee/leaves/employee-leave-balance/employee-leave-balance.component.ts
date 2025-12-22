import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SoldesDeCongesService } from '../../../../services/services/soldes-de-conges.service';
import { CongesService } from '../../../../services/services/conges.service';
import { AuthenticationService } from '../../../../services/services/authentication.service';
import {
  LeaveBalanceDto,
  LeaveEmployeeSummaryDto,
  UserDto,
  LeaveDto,
} from '../../../../services/models';

@Component({
  selector: 'app-employee-leave-balance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee-leave-balance.component.html',
  styleUrl: './employee-leave-balance.component.css',
})
export class EmployeeLeaveBalanceComponent implements OnInit {
  currentUser: UserDto | null = null;
  employeeId: number | null = null;

  // Données
  balances: LeaveBalanceDto[] = [];
  plannedLeaveBalances: LeaveBalanceDto[] = []; // Congés planifiés (sans absences)
  summary: LeaveEmployeeSummaryDto | null = null;

  // Phase 5: Absences non justifiées
  unjustifiedAbsences: LeaveDto[] = [];
  unjustifiedAbsenceCount: number = 0;
  unjustifiedAbsenceDays: number = 0;

  // Filtre année
  selectedYear: number = new Date().getFullYear();
  availableYears: number[] = [];

  // États
  loading = false;
  loadingAbsences = false;
  error: string | null = null;

  constructor(
    private soldesService: SoldesDeCongesService,
    private congesService: CongesService,
    private authService: AuthenticationService
  ) {}

  ngOnInit(): void {
    this.initializeYears();
    this.loadCurrentUser();
  }

  initializeYears(): void {
    const currentYear = new Date().getFullYear();
    // Années de currentYear-2 à currentYear+1
    for (let i = currentYear - 2; i <= currentYear + 1; i++) {
      this.availableYears.push(i);
    }
  }

  loadCurrentUser(): void {
    console.log('[EMPLOYEE-BALANCE] 🔍 Début loadCurrentUser');

    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        console.log('[EMPLOYEE-BALANCE] ✅ User chargé:', user);
        this.currentUser = user;

        if (user && user.employeeId) {
          this.employeeId = user.employeeId;
          console.log('[EMPLOYEE-BALANCE] 👤 EmployeeId:', this.employeeId);
          console.log(
            '[EMPLOYEE-BALANCE] 📅 Année sélectionnée:',
            this.selectedYear
          );

          this.loadBalances();
          this.loadSummary();
          this.loadUnjustifiedAbsences(); // Phase 5
        } else {
          console.error(
            "[EMPLOYEE-BALANCE] ❌ Pas d'employeeId dans user:",
            user
          );
          this.error = 'Aucun employé associé à votre compte';
        }
      },
      error: (err) => {
        console.error('[EMPLOYEE-BALANCE] ❌ Erreur chargement user:', err);
        this.error = 'Impossible de charger vos informations';
      },
    });
  }

  loadBalances(): void {
    if (!this.employeeId) {
      console.warn("[EMPLOYEE-BALANCE] ⚠️ loadBalances: Pas d'employeeId");
      return;
    }

    console.log(
      '[EMPLOYEE-BALANCE] 📊 Chargement balances - EmployeeId:',
      this.employeeId,
      'Year:',
      this.selectedYear
    );
    this.loading = true;
    this.error = null;

    this.soldesService
      .getEmployeeLeaveBalancesByYear({
        employeeId: this.employeeId,
        year: this.selectedYear,
      })
      .subscribe({
        next: (balances) => {
          console.log(
            '[EMPLOYEE-BALANCE] ✅ Balances reçues:',
            balances.length,
            'items'
          );
          console.log('[EMPLOYEE-BALANCE] 📋 Détails balances:', balances);

          this.balances = balances;

          // Phase 5: Séparer les congés planifiés des absences
          this.plannedLeaveBalances = balances.filter(
            (b) => (b.leaveType as any) !== 'UNJUSTIFIED_ABSENCE'
          );

          console.log(
            '[EMPLOYEE-BALANCE] ✅ Balances planifiées:',
            this.plannedLeaveBalances.length
          );
          console.log(
            '[EMPLOYEE-BALANCE] ✅ Balances totales:',
            this.balances.length
          );

          this.loading = false;
        },
        error: (err) => {
          console.error(
            '[EMPLOYEE-BALANCE] ❌ Erreur chargement balances:',
            err
          );
          console.error('[EMPLOYEE-BALANCE] 📍 Error details:', err.error);
          this.error = 'Impossible de charger vos soldes de congés';
          this.loading = false;
        },
      });
  }

  // Phase 5: Charger les absences non justifiées
  loadUnjustifiedAbsences(): void {
    if (!this.employeeId) {
      console.warn(
        "[EMPLOYEE-BALANCE] ⚠️ loadUnjustifiedAbsences: Pas d'employeeId"
      );
      return;
    }

    console.log(
      '[EMPLOYEE-BALANCE] ⚠️ Chargement absences non justifiées pour année:',
      this.selectedYear
    );
    this.loadingAbsences = true;

    // Filtrer par année: startDate de l'année sélectionnée
    const yearStart = `${this.selectedYear}-01-01`;
    const yearEnd = `${this.selectedYear}-12-31`;

    this.congesService
      .searchLeaves({
        employeeId: this.employeeId,
        leaveType: 'UNJUSTIFIED_ABSENCE' as any,
        status: 'APPROVED' as any,
        startDateMin: yearStart,
        startDateMax: yearEnd,
        pageable: { page: 0, size: 100 },
      })
      .subscribe({
        next: (response) => {
          console.log(
            '[EMPLOYEE-BALANCE] ✅ Absences reçues:',
            response.totalElements,
            'items'
          );
          console.log(
            '[EMPLOYEE-BALANCE] 📋 Détails absences:',
            response.content
          );

          this.unjustifiedAbsences = response.content || [];
          this.unjustifiedAbsenceCount = response.totalElements || 0;
          this.unjustifiedAbsenceDays = this.unjustifiedAbsences.reduce(
            (sum, leave) => sum + (leave.durationDays || 0),
            0
          );

          console.log(
            '[EMPLOYEE-BALANCE] 📊 Total jours absences:',
            this.unjustifiedAbsenceDays
          );
          this.loadingAbsences = false;
        },
        error: (err) => {
          console.error(
            '[EMPLOYEE-BALANCE] ❌ Erreur chargement absences:',
            err
          );
          this.loadingAbsences = false;
        },
      });
  }

  loadSummary(): void {
    if (!this.employeeId) {
      console.warn("[EMPLOYEE-BALANCE] ⚠️ loadSummary: Pas d'employeeId");
      return;
    }

    console.log(
      '[EMPLOYEE-BALANCE] 📊 Chargement summary pour employeeId:',
      this.employeeId
    );

    this.congesService
      .getEmployeeLeaveSummary({
        employeeId: this.employeeId,
      })
      .subscribe({
        next: (summary) => {
          console.log('[EMPLOYEE-BALANCE] ✅ Summary reçu:', summary);
          this.summary = summary;
        },
        error: (err) => {
          console.error(
            '[EMPLOYEE-BALANCE] ❌ Erreur chargement summary:',
            err
          );
          console.error('[EMPLOYEE-BALANCE] 📍 Error details:', err.error);
        },
      });
  }

  onYearChange(): void {
    console.log('[EMPLOYEE-BALANCE] 📅 Année changée vers:', this.selectedYear);
    this.loadBalances();
    this.loadSummary();
    this.loadUnjustifiedAbsences();
  }

  getLeaveTypeName(type: string): string {
    const typeMap: { [key: string]: string } = {
      ANNUAL_LEAVE: 'Congés Payés',
      SICK_LEAVE: 'Maladie',
      MATERNITY_LEAVE: 'Maternité',
      PATERNITY_LEAVE: 'Paternité',
      UNPAID_LEAVE: 'Sans Solde',
      BEREAVEMENT_LEAVE: 'Décès',
      MARRIAGE_LEAVE: 'Mariage',
      TRAINING_LEAVE: 'Formation',
      SABBATICAL_LEAVE: 'Sabbatique',
      UNJUSTIFIED_ABSENCE: 'Absence Injustifiée',
      OTHER: 'Autre',
    };
    return typeMap[type] || type;
  }

  getProgressPercentage(balance: LeaveBalanceDto): number {
    const total =
      (balance.initialBalance || 0) + (balance.adjustedBalance || 0);
    if (total === 0) return 0;
    return Math.round((balance.usedBalance! / total) * 100);
  }

  getRemainingPercentage(balance: LeaveBalanceDto): number {
    if (!balance.initialBalance || balance.initialBalance === 0) return 0;
    return Math.round((balance.currentBalance! / balance.initialBalance) * 100);
  }

  getUsedPercentage(balance: LeaveBalanceDto): number {
    if (!balance.initialBalance || balance.initialBalance === 0) return 0;
    return Math.round((balance.usedBalance! / balance.initialBalance) * 100);
  }

  getProgressBarClass(percentage: number): string {
    if (percentage < 50) return 'bg-green-500';
    if (percentage < 75) return 'bg-yellow-500';
    return 'bg-red-500';
  }

  getBalanceStatusClass(balance: LeaveBalanceDto): string {
    const remaining = this.getRemainingPercentage(balance);
    if (remaining > 70) return 'text-green-600';
    if (remaining > 40) return 'text-yellow-600';
    return 'text-red-600';
  }

  getBalanceStatusBadgeClass(balance: LeaveBalanceDto): string {
    const remaining = this.getRemainingPercentage(balance);
    if (remaining > 70) return 'bg-success';
    if (remaining > 40) return 'bg-warning';
    return 'bg-danger';
  }

  // Utilitaire pour formater les dates
  formatDate(dateString: string | undefined): string {
    if (!dateString) return 'Non renseigné';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  }

  // Obtenir les initiales (Prénom Nom → PN)
  getInitials(firstName?: string, lastName?: string): string {
    const first = (firstName || '').trim();
    const last = (lastName || '').trim();
    if (!first && !last) return '?';
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }
}
