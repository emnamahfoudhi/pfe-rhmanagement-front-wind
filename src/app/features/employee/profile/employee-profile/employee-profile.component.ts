import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { EmployeeDto, UserDto } from '../../../../services/models';
import {
  AuthenticationService,
  EmployeeService,
} from '../../../../services/services';
@Component({
  selector: 'app-employee-profile',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './employee-profile.component.html',
  styleUrl: './employee-profile.component.css',
})
export class EmployeeProfileComponent implements OnInit {
  employee: EmployeeDto | null = null;
  currentUser: UserDto | null = null;
  loading = true;
  error: string | null = null;

  activeTab:
    | 'info'
    | 'documents'
    | 'contracts'
    | 'leaves'
    | 'professional'
    | 'emergency' = 'info';

  constructor(
    private authService: AuthenticationService,
    private employeeService: EmployeeService
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
  }

  loadCurrentUser(): void {
    // Petit délai pour s'assurer que l'authentification est stabilisée
    setTimeout(() => {
      this.authService.getCurrentUser({}).subscribe({
        next: (user) => {
          this.currentUser = user;
          this.loadEmployeeData();
        },
        error: (err) => {
          console.error("Erreur lors du chargement de l'utilisateur", err);
          this.error = 'Impossible de charger les informations utilisateur';
          this.loading = false;
        },
      });
    }, 50);
  }

  loadEmployeeData(): void {
    if (!this.currentUser) {
      this.error = 'Utilisateur non connecté';
      this.loading = false;
      return;
    }

    // Vérifier si l'utilisateur a un employé associé
    if (!this.currentUser.employeeId) {
      this.error = 'Aucun employé associé à cet utilisateur';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;

    this.employeeService
      .getEmployeeById({ id: this.currentUser.employeeId })
      .subscribe({
        next: (employee) => {
          this.employee = employee;
          this.loading = false;
        },
        error: (err) => {
          console.error(
            "Erreur lors du chargement des données de l'employé",
            err
          );
          this.error = "Impossible de charger les informations de l'employé";
          this.loading = false;
        },
      });
  }

  setActiveTab(
    tab:
      | 'info'
      | 'documents'
      | 'contracts'
      | 'leaves'
      | 'professional'
      | 'emergency'
  ): void {
    this.activeTab = tab;
  }

  formatDate(dateString: string | undefined | null): string {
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

  getStatusClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      ACTIVE: 'bg-green-100 text-green-800',
      INACTIVE: 'bg-gray-100 text-gray-800',
      ON_LEAVE: 'bg-yellow-100 text-yellow-800',
      TERMINATED: 'bg-red-100 text-red-800',
    };
    return statusMap[status] || 'bg-gray-100 text-gray-800';
  }

  getStatusBadgeClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      ACTIVE: 'bg-success',
      INACTIVE: 'bg-secondary',
      ON_LEAVE: 'bg-warning',
      TERMINATED: 'bg-danger',
    };
    return statusMap[status] || 'bg-secondary';
  }

  getGenderLabel(gender: string): string {
    return gender === 'MALE' ? 'Homme' : 'Femme';
  }

  getYearsOfService(): number {
    if (!this.employee?.hireDate) return 0;
    const hireDate = new Date(this.employee.hireDate);
    const today = new Date();
    const years = today.getFullYear() - hireDate.getFullYear();
    return years;
  }
}
