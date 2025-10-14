import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LeaveDto, UserDto } from '../../../../services/models';
import { AuthenticationService, CongesService } from '../../../../services/services';

@Component({
  selector: 'app-employee-leaves',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './employee-leaves.component.html',
  styleUrls: ['./employee-leaves.component.css']
})
export class EmployeeLeavesComponent implements OnInit {
  leaves: LeaveDto[] = [];
  currentUser: UserDto | null = null;
  employeeId: number | null = null;

  loading = true;
  error: string | null = null;

  // Filtres
  selectedStatus: string = '';
  selectedType: string = '';

  leaveTypes = [
    'ANNUAL_LEAVE', 'SICK_LEAVE', 'MATERNITY_LEAVE', 'PATERNITY_LEAVE',
    'UNPAID_LEAVE', 'BEREAVEMENT_LEAVE', 'MARRIAGE_LEAVE', 'TRAINING_LEAVE',
    'SABBATICAL_LEAVE', 'OTHER'
  ];

  leaveStatuses = [
    'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'IN_PROGRESS', 'COMPLETED'
  ];

  constructor(
    private congesService: CongesService,
    private authService: AuthenticationService
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
  }

  loadCurrentUser(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        if (user && user.employeeId) {
          this.employeeId = user.employeeId;
          this.loadLeaves();
        } else {
          this.error = 'Aucun employé associé à votre compte';
          this.loading = false;
        }
      },
      error: (err) => {
        console.error('Erreur lors du chargement de l\'utilisateur', err);
        this.error = 'Impossible de charger vos informations';
        this.loading = false;
      }
    });
  }

  loadLeaves(): void {
    if (!this.employeeId) return;

    this.loading = true;
    this.error = null;

    // Utilisation de searchLeaves au lieu de getEmployeeLeaves
    this.congesService.searchLeaves({
      employeeId: this.employeeId,
      status: this.selectedStatus ? this.selectedStatus as any : undefined,
      leaveType: this.selectedType ? this.selectedType as any : undefined,
      pageable: {
        page: 0,
        size: 50,
        sort: ['startDate,desc']
      }
    }).subscribe({
      next: (response) => {
        this.leaves = response.content || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des congés', err);
        this.error = 'Impossible de charger vos demandes de congé';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.loadLeaves();
  }

  resetFilters(): void {
    this.selectedStatus = '';
    this.selectedType = '';
    this.loadLeaves();
  }

  cancelLeave(leaveId: number): void {
    if (confirm('Êtes-vous sûr de vouloir annuler cette demande de congé ?')) {
      this.congesService.cancelLeave({ id: leaveId }).subscribe({
        next: () => {
          this.loadLeaves();
        },
        error: (err) => {
          console.error('Erreur lors de l\'annulation du congé', err);
          this.error = 'Impossible d\'annuler la demande de congé';
        }
      });
    }
  }

  formatDate(dateString: string | undefined | null): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  }

  getLeaveTypeName(type: string | undefined | null): string {
    if (!type) return '-';

    const typeMap: { [key: string]: string } = {
      'ANNUAL_LEAVE': 'Congés payés',
      'SICK_LEAVE': 'Maladie',
      'MATERNITY_LEAVE': 'Maternité',
      'PATERNITY_LEAVE': 'Paternité',
      'UNPAID_LEAVE': 'Sans solde',
      'BEREAVEMENT_LEAVE': 'Décès',
      'MARRIAGE_LEAVE': 'Mariage',
      'TRAINING_LEAVE': 'Formation',
      'SABBATICAL_LEAVE': 'Sabbatique',
      'OTHER': 'Autre'
    };
    return typeMap[type] || type;
  }

  getStatusName(status: string | undefined | null): string {
    if (!status) return '-';

    const statusMap: { [key: string]: string } = {
      'PENDING': 'En attente',
      'APPROVED': 'Approuvé',
      'REJECTED': 'Refusé',
      'CANCELLED': 'Annulé',
      'IN_PROGRESS': 'En cours',
      'COMPLETED': 'Terminé'
    };
    return statusMap[status] || status;
  }

  getStatusClass(status: string | undefined | null): string {
    if (!status) return '';

    const statusMap: { [key: string]: string } = {
      'PENDING': 'bg-yellow-100 text-yellow-800',
      'APPROVED': 'bg-green-100 text-green-800',
      'REJECTED': 'bg-red-100 text-red-800',
      'CANCELLED': 'bg-gray-100 text-gray-800',
      'IN_PROGRESS': 'bg-blue-100 text-blue-800',
      'COMPLETED': 'bg-purple-100 text-purple-800'
    };
    return statusMap[status] || '';
  }
}
