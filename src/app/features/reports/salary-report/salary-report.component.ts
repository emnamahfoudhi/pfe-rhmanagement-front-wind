import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { PayrollStatisticsDto } from '../../../services/models/payroll-statistics-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';
import { ChartService } from '../../../shared/services/chart.service';

@Component({
  selector: 'app-salary-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './salary-report.component.html',
  styleUrls: ['./salary-report.component.scss'],
})
export class SalaryReportComponent implements OnInit, AfterViewInit, OnDestroy {
  // Filtres
  filterForm: FormGroup;
  currentYear = new Date().getFullYear();

  // Liste des mois pour le filtre
  months = [
    { value: null, label: 'Année complète' },
    { value: 1, label: 'Janvier' },
    { value: 2, label: 'Février' },
    { value: 3, label: 'Mars' },
    { value: 4, label: 'Avril' },
    { value: 5, label: 'Mai' },
    { value: 6, label: 'Juin' },
    { value: 7, label: 'Juillet' },
    { value: 8, label: 'Août' },
    { value: 9, label: 'Septembre' },
    { value: 10, label: 'Octobre' },
    { value: 11, label: 'Novembre' },
    { value: 12, label: 'Décembre' },
  ];

  // Données du rapport
  report: PayrollStatisticsDto | null = null;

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
      month: [null], // null = rapport annuel
    });
  }

  ngOnInit(): void {
    this.loadReport();

    // Surveiller les changements de filtre
    this.filterForm.valueChanges.subscribe(() => {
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
    const month = this.filterForm.get('month')?.value;

    this.rapportsService.getPayrollStatistics({ year, month }).subscribe({
      next: (data) => {
        this.report = data;
        this.loading = false;
        console.log('📊 Statistiques de paie chargées:', this.report);
        setTimeout(() => this.initializeCharts(), 100);
      },
      error: (err) => {
        console.error(
          '❌ Erreur lors du chargement des statistiques de paie',
          err
        );
        this.error = 'Impossible de charger les données du rapport';
        this.loading = false;
        this.report = null;
      },
    });
  }

  // ========== MÉTHODES CHART.JS ==========

  initializeCharts(): void {
    if (!this.report) return;
    this.createMonthlyPayrollChart();
    this.createDepartmentPayrollChart();
    this.createPaymentModeChart();
  }

  private createMonthlyPayrollChart(): void {
    if (
      !this.report?.monthlyEvolution ||
      this.report.monthlyEvolution.length === 0
    )
      return;

    const labels = this.report.monthlyEvolution.map((m) =>
      this.getMonthName(m.month || 0)
    );

    this.chartService.createLineChart(
      'monthlyPayrollChart',
      labels,
      [
        {
          label: 'Masse Salariale Brute (TND)',
          data: this.report.monthlyEvolution.map((m) =>
            Number(m.totalGross || 0)
          ),
          color: this.chartService.colors.primary,
          fill: true,
        },
        {
          label: 'Coût Total (TND)',
          data: this.report.monthlyEvolution.map((m) =>
            Number(m.totalPayrollCost || 0)
          ),
          color: this.chartService.colors.warning,
          fill: false,
        },
      ],
      {
        plugins: {
          legend: { position: 'top' as const },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                return `${
                  context.dataset.label
                }: ${context.parsed.y.toLocaleString('fr-TN')} TND`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value: any) => value.toLocaleString('fr-TN') + ' TND',
            },
          },
        },
      }
    );
  }

  private createDepartmentPayrollChart(): void {
    if (
      !this.report?.departmentBreakdown ||
      this.report.departmentBreakdown.length === 0
    )
      return;

    const sorted = [...this.report.departmentBreakdown].sort(
      (a, b) =>
        Number(b.totalPayrollCost || 0) - Number(a.totalPayrollCost || 0)
    );

    const labels = sorted.map((d) => d.departmentName || 'Non défini');
    const data = sorted.map((d) => Number(d.totalPayrollCost || 0));

    this.chartService.createBarChart(
      'departmentPayrollChart',
      labels,
      [
        {
          label: 'Coût Total (TND)',
          data: data,
          color: this.chartService.colors.warning,
        },
      ],
      {
        indexAxis: 'y' as const,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                return `Coût: ${context.parsed.x.toLocaleString('fr-TN')} TND`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              callback: (value: any) => value.toLocaleString('fr-TN') + ' TND',
            },
          },
        },
      }
    );
  }

  private createPaymentModeChart(): void {
    if (!this.report?.paymentModeStats) return;

    const entries = Object.entries(this.report.paymentModeStats);
    if (entries.length === 0) return;

    const labels = entries.map(([key]) => this.getModeLabel(key));
    const data = entries.map(([, value]) => Number(value.totalAmount || 0));

    this.chartService.createDoughnutChart('paymentModeChart', labels, data, {
      plugins: {
        legend: { position: 'bottom' as const },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const total = context.dataset.data.reduce(
                (a: number, b: number) => a + b,
                0
              );
              const percentage = ((context.parsed / total) * 100).toFixed(1);
              return `${context.label}: ${context.parsed.toLocaleString(
                'fr-TN'
              )} TND (${percentage}%)`;
            },
          },
        },
      },
    });
  }

  // ========== MÉTHODES HELPER ==========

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

  downloadReport(): void {
    const year = this.filterForm.get('year')?.value;
    const month = this.filterForm.get('month')?.value;
    const format = 'PDF';

    this.loading = true;

    let params: any = {
      reportType: 'payroll',
      year: year,
      format: format,
    };

    // Ajouter le mois si sélectionné
    if (month) {
      params.month = month;
    }

    this.rapportsService.generateReportBlob(params).subscribe({
      next: (response: HttpResponse<Blob>) => {
        this.loading = false;

        if (response.body) {
          const contentDisposition = response.headers.get(
            'Content-Disposition'
          );
          let filename = `rapport-paie-${year}${
            month ? '-' + String(month).padStart(2, '0') : '-annuel'
          }.${format.toLowerCase()}`;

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
        this.error = 'Impossible de générer le rapport de coûts salariaux';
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

  formatTND(montant: number | undefined): string {
    if (!montant) return '0.000 TND';
    return new Intl.NumberFormat('fr-TN', {
      style: 'currency',
      currency: 'TND',
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(montant);
  }

  formatPercent(value: number | undefined): string {
    if (!value) return '0.00%';
    return value.toFixed(2) + '%';
  }

  getModeIcon(mode: string): string {
    const icons: { [key: string]: string } = {
      VIREMENT: '💳',
      CHEQUE: '📝',
      ESPECES: '💵',
    };
    return icons[mode] || '💰';
  }

  getModeLabel(mode: string): string {
    const labels: { [key: string]: string } = {
      VIREMENT: 'Virement bancaire',
      CHEQUE: 'Chèque',
      ESPECES: 'Espèces',
    };
    return labels[mode] || mode;
  }

  getBarHeight(cost: number | undefined): string {
    if (!cost || !this.report?.monthlyEvolution) return '0%';
    const max = Math.max(
      ...this.report.monthlyEvolution.map((m) =>
        Number(m.totalPayrollCost || 0)
      )
    );
    if (max === 0) return '0%';
    return (cost / max) * 100 + '%';
  }

  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  isAnnualReport(): boolean {
    return !this.filterForm.get('month')?.value;
  }

  getProgressColor(percentage: number | undefined): string {
    if (!percentage) return 'bg-gray-300';
    if (percentage > 0.3) return 'bg-blue-600';
    if (percentage > 0.2) return 'bg-blue-500';
    if (percentage > 0.1) return 'bg-blue-400';
    return 'bg-blue-300';
  }

  getComparisonClass(difference: number | undefined): string {
    if (!difference) return '';
    return difference > 0 ? 'text-green-600' : 'text-red-600';
  }
}
