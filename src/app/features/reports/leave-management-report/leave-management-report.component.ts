import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { LeaveManagementReportDto } from '../../../services/models/leave-management-report-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';
import { ChartService } from '../../../shared/services/chart.service';

/**
 * Composant du Rapport de Gestion des Congés Planifiés
 *
 * Ce rapport couvre uniquement les congés planifiés et exclut les absences
 * (SICK_LEAVE et UNJUSTIFIED_ABSENCE qui sont dans le rapport d'absentéisme)
 *
 * Types de congés inclus:
 * - ANNUAL_LEAVE (Congés annuels)
 * - MATERNITY_LEAVE (Congé maternité)
 * - PATERNITY_LEAVE (Congé paternité)
 * - MARRIAGE_LEAVE (Congé mariage)
 * - TRAINING_LEAVE (Congé formation)
 * - SABBATICAL_LEAVE (Congé sabbatique)
 * - BEREAVEMENT_LEAVE (Congé décès)
 * - UNPAID_LEAVE (Congé sans solde)
 * - OTHER (Autres)
 */
@Component({
  selector: 'app-leave-management-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './leave-management-report.component.html',
  styleUrls: ['./leave-management-report.component.scss'],
})
export class LeaveManagementReportComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  // Filtres
  filterForm: FormGroup;
  currentYear = new Date().getFullYear();
  isPeriodMode = false;

  // Données du rapport
  report: LeaveManagementReportDto | null = null;

  // États UI
  loading = false;
  error: string | null = null;

  constructor(
    private rapportsService: RapportsService,
    private fb: FormBuilder,
    private chartService: ChartService
  ) {
    this.filterForm = this.fb.group({
      year: [this.currentYear],
      startDate: [''],
      endDate: [''],
    });
  }

  ngOnInit(): void {
    this.loadReport();

    // Surveiller les changements de filtre
    this.filterForm.get('year')?.valueChanges.subscribe(() => {
      if (!this.isPeriodMode) {
        this.loadReport();
      }
    });
  }

  ngAfterViewInit(): void {
    // Les graphiques seront initialisés après le chargement des données
  }

  ngOnDestroy(): void {
    // Nettoyer les graphiques
    this.chartService.destroyAllCharts();
  }

  togglePeriodMode(): void {
    this.isPeriodMode = !this.isPeriodMode;
    if (!this.isPeriodMode) {
      this.loadReport();
    }
  }

  loadReport(): void {
    this.loading = true;
    this.error = null;

    if (this.isPeriodMode) {
      const startDate = this.filterForm.get('startDate')?.value;
      const endDate = this.filterForm.get('endDate')?.value;

      if (!startDate || !endDate) {
        this.error = 'Veuillez spécifier une date de début et de fin.';
        this.loading = false;
        return;
      }

      this.rapportsService
        .getLeaveManagementReportForPeriod({ startDate, endDate })
        .subscribe({
          next: (data) => {
            this.report = data;
            this.loading = false;
            // Initialiser les graphiques après le chargement
            setTimeout(() => this.initializeCharts(), 100);
          },
          error: (err) => {
            console.error(
              'Erreur lors du chargement du rapport de gestion des congés',
              err
            );
            this.error =
              'Impossible de charger les données du rapport pour la période spécifiée.';
            this.loading = false;
          },
        });
    } else {
      const year = this.filterForm.get('year')?.value;

      this.rapportsService.getLeaveManagementReport({ year }).subscribe({
        next: (data) => {
          this.report = data;
          this.loading = false;
          // Initialiser les graphiques après le chargement
          setTimeout(() => this.initializeCharts(), 100);
        },
        error: (err) => {
          console.error(
            'Erreur lors du chargement du rapport de gestion des congés',
            err
          );
          this.error =
            "Impossible de charger les données du rapport pour l'année spécifiée.";
          this.loading = false;
        },
      });
    }
  }

  downloadReport(): void {
    const year = this.filterForm.get('year')?.value;

    this.loading = true;

    this.rapportsService.downloadLeaveManagementPdf({ year }).subscribe({
      next: (response: HttpResponse<Blob>) => {
        this.loading = false;

        if (response.body) {
          // Extraire le nom de fichier de l'en-tête Content-Disposition
          const contentDisposition = response.headers.get(
            'Content-Disposition'
          );
          let filename = `rapport-gestion-conges-${year}.pdf`;

          if (contentDisposition) {
            const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
            const matches = filenameRegex.exec(contentDisposition);
            if (matches != null && matches[1]) {
              filename = matches[1].replace(/['"]/g, '');
            }
          }

          // Créer le blob et le lien de téléchargement
          const blob = new Blob([response.body], {
            type: response.headers.get('Content-Type') || 'application/pdf',
          });

          const downloadUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          // Libérer l'URL de l'objet blob
          window.URL.revokeObjectURL(downloadUrl);
        }
      },
      error: (err) => {
        console.error('Erreur lors de la génération du rapport PDF', err);
        this.error =
          'Impossible de générer le rapport PDF de gestion des congés';
        this.loading = false;
      },
    });
  }

  // ========== MÉTHODES CHART.JS ==========

  /**
   * Initialise tous les graphiques Chart.js
   */
  initializeCharts(): void {
    if (!this.report) return;

    this.createMonthlyLeaveChart();
    this.createLeaveTypeChart();
    this.createDepartmentChart();
  }

  /**
   * Graphique Line: Évolution Mensuelle des Congés
   * Affiche le nombre de jours de congés pris par mois
   */
  private createMonthlyLeaveChart(): void {
    if (!this.report?.monthlyStats || this.report.monthlyStats.length === 0) {
      return;
    }

    const labels = this.report.monthlyStats.map((m) =>
      this.getMonthName(m.month || 0)
    );
    const data = this.report.monthlyStats.map((m) => m.totalLeaveDays || 0);

    this.chartService.createLineChart(
      'monthlyLeaveChart',
      labels,
      [
        {
          label: 'Jours de Congés',
          data: data,
          color: this.chartService.colors.primary,
          fill: true,
        },
      ],
      {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                return `Congés: ${context.parsed.y} jours`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value: any) => value + ' j',
            },
          },
        },
      }
    );
  }

  /**
   * Graphique Doughnut: Répartition par Type de Congé
   * Montre la distribution des différents types de congés
   */
  private createLeaveTypeChart(): void {
    if (
      !this.report?.leaveTypeStats ||
      this.report.leaveTypeStats.length === 0
    ) {
      return;
    }

    const labels = this.report.leaveTypeStats.map(
      (t) => t.leaveTypeName || 'Non défini'
    );
    const data = this.report.leaveTypeStats.map((t) => t.totalDays || 0);

    this.chartService.createDoughnutChart('leaveTypeChart', labels, data, {
      plugins: {
        legend: {
          position: 'bottom' as const,
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const total = context.dataset.data.reduce(
                (a: number, b: number) => a + b,
                0
              );
              const percentage = ((context.parsed / total) * 100).toFixed(1);
              return `${context.label}: ${context.parsed} jours (${percentage}%)`;
            },
          },
        },
      },
    });
  }

  /**
   * Graphique Bar: Taux d'Utilisation par Département
   * Compare l'utilisation des soldes de congés entre départements
   */
  private createDepartmentChart(): void {
    if (
      !this.report?.departmentStats ||
      this.report.departmentStats.length === 0
    ) {
      return;
    }

    const labels = this.report.departmentStats.map(
      (d) => d.departmentName || 'Non défini'
    );
    const data = this.report.departmentStats.map((d) => d.utilizationRate || 0);

    this.chartService.createBarChart(
      'departmentUtilizationChart',
      labels,
      [
        {
          label: "Taux d'Utilisation (%)",
          data: data,
          color: this.chartService.colors.success,
        },
      ],
      {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                return `Utilisation: ${context.parsed.y.toFixed(2)}%`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: {
              callback: (value: any) => value + '%',
            },
          },
        },
      }
    );
  }

  // ========== MÉTHODES D'ASSISTANCE ==========

  getMonthName(month: number): string {
    const monthNames = [
      'Janvier',
      'Février',
      'Mars',
      'Avril',
      'Mai',
      'Juin',
      'Juillet',
      'Août',
      'Septembre',
      'Octobre',
      'Novembre',
      'Décembre',
    ];
    return monthNames[month - 1] || '';
  }

  /**
   * Retourne une classe CSS selon le taux d'utilisation
   */
  getUtilizationClass(rate: number): string {
    if (rate >= 80) return 'text-success';
    if (rate >= 60) return 'text-info';
    if (rate >= 40) return 'text-warning';
    return 'text-danger';
  }

  /**
   * Retourne une classe CSS pour la barre de progression
   */
  getProgressBarClass(rate: number): string {
    if (rate >= 80) return 'bg-success';
    if (rate >= 60) return 'bg-info';
    if (rate >= 40) return 'bg-warning';
    return 'bg-danger';
  }
}
