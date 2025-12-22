import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { TurnoverReportDto } from '../../../services/models/turnover-report-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';
import { ChartService } from '../../../shared/services/chart.service';

@Component({
  selector: 'app-turnover-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './turnover-report.component.html',
  styleUrls: ['./turnover-report.component.scss'],
})
export class TurnoverReportComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  // Filtres
  filterForm: FormGroup;
  currentYear = new Date().getFullYear();

  // Données du rapport
  report: TurnoverReportDto | null = null;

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
    });
  }

  ngOnInit(): void {
    this.loadReport();

    // Surveiller les changements de filtre
    this.filterForm.get('year')?.valueChanges.subscribe(() => {
      this.loadReport();
    });
  }

  ngAfterViewInit(): void {
    // Les graphiques seront initialisés après le chargement des données
  }

  ngOnDestroy(): void {
    this.chartService.destroyAllCharts();
  }

  loadReport(): void {
    this.loading = true;
    this.error = null;
    const year = this.filterForm.get('year')?.value;

    this.rapportsService.getTurnoverReport({ year }).subscribe({
      next: (data) => {
        this.report = data;
        this.loading = false;
        setTimeout(() => this.initializeCharts(), 100);
      },
      error: (err) => {
        console.error('Erreur lors du chargement du rapport de turnover', err);
        this.error = 'Impossible de charger les données du rapport';
        this.loading = false;
      },
    });
  }

  // ========== MÉTHODES CHART.JS ==========

  initializeCharts(): void {
    if (!this.report) return;
    this.createMonthlyTurnoverChart();
    this.createDepartmentTurnoverChart();
    this.createDepartmentGrowthChart();
  }

  private createMonthlyTurnoverChart(): void {
    if (
      !this.report?.monthlyTurnover ||
      this.report.monthlyTurnover.length === 0
    )
      return;

    const labels = this.report.monthlyTurnover.map((m) =>
      this.getMonthName(m.month || 0)
    );

    this.chartService.createLineChart(
      'monthlyTurnoverChart',
      labels,
      [
        {
          label: 'Arrivées',
          data: this.report.monthlyTurnover.map((m) => m.newHires || 0),
          color: this.chartService.colors.success,
          fill: false,
        },
        {
          label: 'Départs',
          data: this.report.monthlyTurnover.map((m) => m.departures || 0),
          color: this.chartService.colors.danger,
          fill: false,
        },
      ],
      {
        plugins: {
          legend: { position: 'top' as const },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                return `${context.dataset.label}: ${context.parsed.y} employé${
                  context.parsed.y > 1 ? 's' : ''
                }`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1 },
          },
        },
      }
    );
  }

  private createDepartmentTurnoverChart(): void {
    if (
      !this.report?.departmentTurnover ||
      this.report.departmentTurnover.length === 0
    )
      return;

    const sorted = [...this.report.departmentTurnover].sort(
      (a, b) => (b.turnoverRate || 0) - (a.turnoverRate || 0)
    );
    const labels = sorted.map((d) => d.departmentName || 'Non défini');
    const data = sorted.map((d) => d.turnoverRate || 0);

    // Couleurs conditionnelles selon le taux
    const backgroundColors = data.map((rate) => {
      if (rate > 15) return this.chartService.colors.danger;
      if (rate > 10) return this.chartService.colors.warning;
      return this.chartService.colors.success;
    });

    this.chartService.createBarChart(
      'departmentTurnoverChart',
      labels,
      [
        {
          label: 'Taux de Turnover (%)',
          data: data,
          backgroundColor: backgroundColors,
        },
      ],
      {
        indexAxis: 'y' as const,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                const rate = context.parsed.x;
                let level = 'Bon';
                if (rate > 15) level = 'Élevé';
                else if (rate > 10) level = 'Acceptable';
                return `Taux: ${rate.toFixed(1)}% (${level})`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            max: Math.max(...data, 20),
            title: {
              display: true,
              text: 'Taux de Turnover (%)',
            },
            ticks: {
              callback: function (value: number) {
                return value + '%';
              },
            },
          },
          y: {
            ticks: {
              autoSkip: false, // Afficher tous les labels même si taux = 0
            },
          },
        },
      }
    );
  }

  private createDepartmentGrowthChart(): void {
    if (
      !this.report?.departmentTurnover ||
      this.report.departmentTurnover.length === 0
    )
      return;

    const sorted = [...this.report.departmentTurnover].sort((a, b) => {
      const growthA = (a.endEmployeeCount || 0) - (a.startEmployeeCount || 0);
      const growthB = (b.endEmployeeCount || 0) - (b.startEmployeeCount || 0);
      return growthB - growthA;
    });

    const labels = sorted.map((d) => d.departmentName || 'Non défini');
    const startData = sorted.map((d) => d.startEmployeeCount || 0);
    const endData = sorted.map((d) => d.endEmployeeCount || 0);

    this.chartService.createBarChart(
      'departmentGrowthChart',
      labels,
      [
        {
          label: 'Début année',
          data: startData,
          backgroundColor: this.chartService.colors.info,
        },
        {
          label: 'Fin année',
          data: endData,
          backgroundColor: this.chartService.colors.success,
        },
      ],
      {
        plugins: {
          legend: { position: 'top' as const },
          tooltip: {
            callbacks: {
              afterBody: (items: any) => {
                const idx = items[0].dataIndex;
                const dept = sorted[idx];
                const growth =
                  (dept.endEmployeeCount || 0) - (dept.startEmployeeCount || 0);
                return [
                  '',
                  `Croissance: ${growth > 0 ? '+' : ''}${growth} employé(s)`,
                  `Embauches: ${dept.newHires}`,
                  `Départs: ${dept.departures}`,
                ];
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: "Nombre d'employés",
            },
            ticks: { stepSize: 1 },
          },
        },
      }
    );
  }

  // ========== MÉTHODES HELPER POUR CARTES KPI ==========

  getTurnoverLevel(): 'good' | 'medium' | 'high' {
    const rate = this.report?.turnoverRate || 0;
    if (rate > 15) return 'high';
    if (rate > 10) return 'medium';
    return 'good';
  }

  getTurnoverLabel(): string {
    const level = this.getTurnoverLevel();
    if (level === 'high') return 'Élevé';
    if (level === 'medium') return 'Acceptable';
    return 'Bon';
  }

  getHeadcountEvolution(): number {
    if (!this.report) return 0;
    return (
      (this.report.endEmployeeCount || 0) -
      (this.report.startEmployeeCount || 0)
    );
  }

  downloadReport(): void {
    const year = this.filterForm.get('year')?.value;
    const format = 'PDF';

    this.loading = true;

    let params: any = {
      reportType: 'turnover',
      year: year,
      format: format,
    };

    this.rapportsService.generateReportBlob(params).subscribe({
      next: (response: HttpResponse<Blob>) => {
        this.loading = false;

        if (response.body) {
          const contentDisposition = response.headers.get(
            'Content-Disposition'
          );
          let filename = `rapport-turnover-${year}.${format.toLowerCase()}`;

          if (contentDisposition) {
            const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
            const matches = filenameRegex.exec(contentDisposition);
            if (matches != null && matches[1]) {
              filename = matches[1].replace(/['"]/g, '');
            }
          }

          const blob = new Blob([response.body], {
            type:
              response.headers.get('Content-Type') ||
              'application/octet-stream',
          });

          const downloadUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(downloadUrl);
        }
      },
      error: (err) => {
        console.error('Erreur lors de la génération du rapport', err);
        this.error = 'Impossible de générer le rapport de turnover';
        this.loading = false;

        if (err.error instanceof Blob) {
          const reader = new FileReader();
          reader.onload = (e: any) => {
            try {
              const errorObj = JSON.parse(e.target.result);
              this.error += `: ${errorObj.message || 'Erreur inconnue'}`;
            } catch (parseError) {
              this.error += ': Erreur de format inattendue';
            }
          };
          reader.readAsText(err.error);
        } else if (err.message) {
          this.error += `: ${err.message}`;
        }
      },
    });
  }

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

  // ========== MÉTHODES HELPER POUR TABLEAU AMÉLIORÉ ==========

  getGrowth(dept: any): number {
    return (dept.endEmployeeCount || 0) - (dept.startEmployeeCount || 0);
  }

  getGrowthClass(dept: any): string {
    const growth = this.getGrowth(dept);
    if (growth > 0) return 'text-success fw-bold';
    if (growth < 0) return 'text-danger fw-bold';
    return 'text-muted';
  }

  getTurnoverBadgeClass(rate: number): string {
    if (rate === 0) return 'badge bg-success';
    if (rate <= 5) return 'badge bg-info';
    if (rate <= 10) return 'badge bg-primary';
    if (rate <= 15) return 'badge bg-warning text-dark';
    return 'badge bg-danger';
  }

  getStabilityLabel(rate: number): string {
    if (rate === 0) return 'Parfait';
    if (rate <= 5) return 'Excellent';
    if (rate <= 10) return 'Bon';
    if (rate <= 15) return 'Acceptable';
    return 'Critique';
  }

  getStabilityBadgeClass(rate: number): string {
    if (rate === 0) return 'badge bg-success';
    if (rate <= 5) return 'badge bg-info';
    if (rate <= 10) return 'badge bg-primary';
    if (rate <= 15) return 'badge bg-warning text-dark';
    return 'badge bg-danger';
  }
}
