import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PolitiquesDeCongesService } from '../../../services/services/politiques-de-conges.service';
import { LeavePolicyDto } from '../../../services/models';

@Component({
  selector: 'app-leave-policies',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './leave-policies.component.html',
  styleUrls: ['./leave-policies.component.css'],
})
export class LeavePoliciesComponent implements OnInit {
  policies: LeavePolicyDto[] = [];

  // Filtres
  selectedYear: number = new Date().getFullYear();
  availableYears: number[] = [];

  // États
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;

  // Modal duplication
  showDuplicationModal = false;
  duplicationSourceYear: number = new Date().getFullYear();
  duplicationTargetYear: number = new Date().getFullYear() + 1;
  duplicating = false;

  constructor(private policiesService: PolitiquesDeCongesService) {}

  ngOnInit(): void {
    this.initializeYears();
    this.loadPolicies();
  }

  initializeYears(): void {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 3; i++) {
      this.availableYears.push(i);
    }
  }

  loadPolicies(): void {
    this.loading = true;
    this.error = null;

    this.policiesService
      .getLeavePoliciesByYear({ year: this.selectedYear })
      .subscribe({
        next: (policies) => {
          this.policies = policies;
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur lors du chargement des politiques', err);
          this.error = 'Impossible de charger les politiques de congés';
          this.loading = false;
        },
      });
  }

  onYearChange(): void {
    this.loadPolicies();
  }

  deletePolicy(id: number): void {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette politique?')) {
      return;
    }

    this.policiesService.deleteLeavePolicy({ id }).subscribe({
      next: () => {
        this.successMessage = 'Politique supprimée avec succès';
        this.loadPolicies();
        setTimeout(() => (this.successMessage = null), 3000);
      },
      error: (err) => {
        console.error('Erreur lors de la suppression', err);
        this.error = 'Impossible de supprimer la politique';
        setTimeout(() => (this.error = null), 3000);
      },
    });
  }

  openDuplicationModal(): void {
    this.duplicationSourceYear = this.selectedYear;
    this.duplicationTargetYear = this.selectedYear + 1;
    this.showDuplicationModal = true;
  }

  closeDuplicationModal(): void {
    this.showDuplicationModal = false;
  }

  duplicatePolicies(): void {
    if (this.duplicationSourceYear === this.duplicationTargetYear) {
      this.error = "L'année source et cible doivent être différentes";
      return;
    }

    this.duplicating = true;

    this.policiesService
      .duplicateLeavePolicies({
        sourceYear: this.duplicationSourceYear,
        targetYear: this.duplicationTargetYear,
      })
      .subscribe({
        next: (duplicatedPolicies) => {
          this.successMessage = `${duplicatedPolicies.length} politique(s) dupliquée(s) avec succès`;
          this.duplicating = false;
          this.closeDuplicationModal();
          this.selectedYear = this.duplicationTargetYear;
          this.loadPolicies();
          setTimeout(() => (this.successMessage = null), 3000);
        },
        error: (err) => {
          console.error('Erreur lors de la duplication', err);
          this.error = 'Impossible de dupliquer les politiques';
          this.duplicating = false;
          setTimeout(() => (this.error = null), 3000);
        },
      });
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
}
