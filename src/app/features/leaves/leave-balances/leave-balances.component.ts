import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SoldesDeCongesService } from '../../../services/services/soldes-de-conges.service';
import { EmployeeService } from '../../../services/services/employee.service';
import { LeaveBalanceDto, EmployeeDto } from '../../../services/models';

@Component({
  selector: 'app-leave-balances',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-balances.component.html',
  styleUrls: ['./leave-balances.component.css'],
})
export class LeaveBalancesComponent implements OnInit {
  balances: LeaveBalanceDto[] = [];
  allBalances: LeaveBalanceDto[] = []; // Pour filtrage côté client
  paginatedBalances: LeaveBalanceDto[] = []; // Balances paginées
  employees: EmployeeDto[] = [];

  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalPages: number = 0;
  totalItems: number = 0;
  Math = Math; // Pour utiliser Math.min dans le template

  // Filtres
  selectedYear: number = new Date().getFullYear();
  selectedEmployeeId: number | null = null;
  selectedLeaveType: string = ''; // Phase 6: Filtre type
  employeeSearchTerm: string = ''; // Phase 6: Recherche nom
  availableYears: number[] = [];

  // Types de congés pour le filtre
  leaveTypes = [
    'ANNUAL_LEAVE',
    'SICK_LEAVE',
    'UNJUSTIFIED_ABSENCE',
    'MATERNITY_LEAVE',
    'PATERNITY_LEAVE',
    'UNPAID_LEAVE',
    'BEREAVEMENT_LEAVE',
    'MARRIAGE_LEAVE',
    'TRAINING_LEAVE',
    'SABBATICAL_LEAVE',
    'OTHER',
  ];

  // États
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;

  // Modal ajustement
  showAdjustmentModal = false;
  adjustmentBalance: LeaveBalanceDto | null = null;
  adjustmentAmount: number = 0;
  adjustmentReason: string = '';
  adjusting = false;

  // Modal initialisation
  showInitModal = false;
  initYear: number = new Date().getFullYear() + 1;
  initializing = false;

  constructor(
    private balancesService: SoldesDeCongesService,
    private employeeService: EmployeeService
  ) {}

  ngOnInit(): void {
    this.initializeYears();
    this.loadEmployees();
    this.loadBalances();
  }

  initializeYears(): void {
    const currentYear = new Date().getFullYear();
    // Étendu jusqu'à 2032 au lieu de currentYear + 3
    for (let i = currentYear - 2; i <= 2032; i++) {
      this.availableYears.push(i);
    }
  }

  loadEmployees(): void {
    this.employeeService
      .searchEmployees({
        status: 'ACTIVE',
        pageable: { page: 0, size: 1000 },
      })
      .subscribe({
        next: (response) => {
          this.employees = response.content || [];
        },
        error: (err) => {
          console.error('Erreur chargement employés', err);
        },
      });
  }

  loadBalances(): void {
    this.loading = true;
    this.error = null;

    if (this.selectedEmployeeId) {
      // Charger balances d'un employé spécifique
      this.balancesService
        .getEmployeeLeaveBalancesByYear({
          employeeId: this.selectedEmployeeId,
          year: this.selectedYear,
        })
        .subscribe({
          next: (balances) => {
            this.balances = balances;
            this.loading = false;
          },
          error: (err) => {
            console.error('Erreur chargement balances', err);
            this.error = 'Impossible de charger les soldes';
            this.loading = false;
          },
        });
    } else {
      // Charger toutes les balances
      this.balancesService.getAllLeaveBalances().subscribe({
        next: (balances) => {
          // Sauvegarder toutes les balances pour filtrage
          this.allBalances = balances;
          // Appliquer les filtres (inclut la pagination)
          this.applyFilters();
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur chargement balances', err);
          this.error = 'Impossible de charger les soldes';
          this.loading = false;
        },
      });
    }
  }

  onFilterChange(): void {
    if (this.selectedEmployeeId) {
      this.loadBalances();
    } else {
      this.applyFilters();
    }
  }

  openAdjustmentModal(balance: LeaveBalanceDto): void {
    this.adjustmentBalance = balance;
    this.adjustmentAmount = 0;
    this.adjustmentReason = '';
    this.showAdjustmentModal = true;
  }

  closeAdjustmentModal(): void {
    this.showAdjustmentModal = false;
    this.adjustmentBalance = null;
  }

  submitAdjustment(): void {
    this.adjustBalance();
  }

  adjustBalance(): void {
    if (!this.adjustmentBalance || !this.adjustmentReason) {
      this.error = 'Veuillez renseigner le montant et la raison';
      return;
    }

    this.adjusting = true;

    this.balancesService
      .adjustLeaveBalance({
        id: this.adjustmentBalance.id!,
        body: {
          adjustedAmount: this.adjustmentAmount,
          adjustmentReason: this.adjustmentReason,
        },
      })
      .subscribe({
        next: () => {
          this.successMessage = 'Solde ajusté avec succès';
          this.adjusting = false;
          this.closeAdjustmentModal();
          this.loadBalances();
          setTimeout(() => (this.successMessage = null), 3000);
        },
        error: (err) => {
          console.error('Erreur ajustement', err);
          this.error = "Impossible d'ajuster le solde";
          this.adjusting = false;
          setTimeout(() => (this.error = null), 3000);
        },
      });
  }

  openInitModal(): void {
    this.initYear = this.selectedYear + 1;
    this.showInitModal = true;
  }

  closeInitModal(): void {
    this.showInitModal = false;
  }

  submitInitialization(): void {
    this.initializeYear();
  }

  initializeYear(): void {
    if (
      !confirm(
        `Initialiser les soldes pour tous les employés actifs pour l'année ${this.initYear}?`
      )
    ) {
      return;
    }

    this.initializing = true;

    this.balancesService
      .initializeYearlyLeaveBalances({ year: this.initYear })
      .subscribe({
        next: () => {
          this.successMessage = `Soldes initialisés avec succès pour l'année ${this.initYear}`;
          this.initializing = false;
          this.closeInitModal();
          this.selectedYear = this.initYear;
          this.loadBalances();
          setTimeout(() => (this.successMessage = null), 3000);
        },
        error: (err) => {
          console.error('Erreur initialisation', err);
          this.error = "Impossible d'initialiser les soldes";
          this.initializing = false;
          setTimeout(() => (this.error = null), 3000);
        },
      });
  }

  getEmployeeName(employeeId: number): string {
    const employee = this.employees.find((e) => e.id === employeeId);
    return employee ? `${employee.firstName} ${employee.lastName}` : 'N/A';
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

  getUtilizationPercentage(balance: LeaveBalanceDto): number {
    const total =
      (balance.initialBalance || 0) + (balance.adjustedBalance || 0);
    if (total === 0) return 0;
    const used = balance.usedBalance || 0;
    return Math.min(100, (used / total) * 100);
  }

  getUtilizationClass(percentage: number): string {
    if (percentage < 50) return 'bg-green-500';
    if (percentage < 75) return 'bg-yellow-500';
    return 'bg-red-500';
  }

  // Phase 6: Méthodes de filtrage avancé
  applyFilters(): void {
    let filtered = this.allBalances;

    // Filtre année (comparaison flexible pour éviter problèmes de type)
    filtered = filtered.filter(
      (b) => Number(b.year) === Number(this.selectedYear)
    );

    // Filtre type de congé
    if (this.selectedLeaveType) {
      filtered = filtered.filter((b) => b.leaveType === this.selectedLeaveType);
    }

    // Filtre recherche nom employé
    if (this.employeeSearchTerm.trim()) {
      const searchLower = this.employeeSearchTerm.toLowerCase();
      filtered = filtered.filter((b) => {
        const fullName =
          `${b.employee?.firstName} ${b.employee?.lastName}`.toLowerCase();
        const employeeId = b.employee?.id?.toString() || '';
        return (
          fullName.includes(searchLower) || employeeId.includes(searchLower)
        );
      });
    }

    this.balances = filtered;
    this.totalItems = filtered.length;
    this.totalPages = Math.ceil(this.totalItems / this.pageSize);
    this.currentPage = 0; // Reset à la première page
    this.updatePaginatedBalances();
  }

  resetFilters(): void {
    this.selectedYear = new Date().getFullYear();
    this.selectedLeaveType = '';
    this.employeeSearchTerm = '';
    this.selectedEmployeeId = null;
    this.loadBalances();
  }

  isUnjustifiedAbsence(leaveType: string | undefined): boolean {
    return (leaveType as any) === 'UNJUSTIFIED_ABSENCE';
  }

  getDepartmentName(employee: any): string {
    return employee?.departement?.name || '';
  }

  // Pagination
  updatePaginatedBalances(): void {
    const start = this.currentPage * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedBalances = this.balances.slice(start, end);
  }

  changePage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.updatePaginatedBalances();
    }
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.totalPages = Math.ceil(this.totalItems / this.pageSize);
    this.currentPage = 0;
    this.updatePaginatedBalances();
  }
}
