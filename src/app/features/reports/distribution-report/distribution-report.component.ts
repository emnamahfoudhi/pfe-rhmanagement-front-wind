import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { EmployeeDistributionReportDto } from '../../../services/models/employee-distribution-report-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';
import { ChartService } from '../../../shared/services/chart.service';

@Component({
  selector: 'app-distribution-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './distribution-report.component.html',
  styleUrls: ['./distribution-report.component.scss'],
})
export class DistributionReportComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  // Filtres
  filterForm: FormGroup;
  useSpecificDate = false;

  // Données du rapport
  report: EmployeeDistributionReportDto | null = null;

  // États UI
  loading = false;
  error: string | null = null;

  constructor(
    private rapportsService: RapportsService,
    private fb: FormBuilder,
    private chartService: ChartService
  ) {
    this.filterForm = this.fb.group({
      referenceDate: [new Date().toISOString().split('T')[0]],
    });
  }

  ngOnInit(): void {
    this.loadReport();
  }

  ngAfterViewInit(): void {
    // Les graphiques seront initialisés après le chargement des données
  }

  ngOnDestroy(): void {
    // Nettoyer les graphiques
    this.chartService.destroyAllCharts();
  }

  toggleDateMode(): void {
    this.useSpecificDate = !this.useSpecificDate;
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.error = null;

    if (this.useSpecificDate) {
      const referenceDate = this.filterForm.get('referenceDate')?.value;

      if (!referenceDate) {
        this.error = 'Veuillez spécifier une date de référence.';
        this.loading = false;
        return;
      }

      this.rapportsService
        .getEmployeeDistributionReport({ referenceDate })
        .subscribe({
          next: (data) => {
            this.report = data;
            this.loading = false;
            setTimeout(() => this.initializeCharts(), 100);
          },
          error: (err) => {
            console.error(
              'Erreur lors du chargement du rapport de distribution',
              err
            );
            this.error =
              'Impossible de charger les données du rapport pour la date spécifiée.';
            this.loading = false;
          },
        });
    } else {
      this.rapportsService.getCurrentEmployeeDistributionReport().subscribe({
        next: (data) => {
          this.report = data;
          this.loading = false;
          setTimeout(() => this.initializeCharts(), 100);
        },
        error: (err) => {
          console.error(
            'Erreur lors du chargement du rapport de distribution',
            err
          );
          this.error =
            'Impossible de charger les données actuelles du rapport.';
          this.loading = false;
        },
      });
    }
  }

  downloadReport(): void {
    const format = 'PDF';
    this.loading = true;

    let params: any = {
      reportType: 'distribution',
      format: format,
    };

    if (this.useSpecificDate) {
      const referenceDate = this.filterForm.get('referenceDate')?.value;

      if (!referenceDate) {
        this.error = 'Veuillez spécifier une date de référence.';
        this.loading = false;
        return;
      }

      params.referenceDate = referenceDate;
    }

    // Utiliser la méthode generateReportBlob au lieu de generateReport
    this.rapportsService.generateReportBlob(params).subscribe({
      next: (response: HttpResponse<Blob>) => {
        this.loading = false;

        if (response.body) {
          // Extraire le nom de fichier de l'en-tête Content-Disposition
          const contentDisposition = response.headers.get(
            'Content-Disposition'
          );
          let filename = `rapport-distribution-${
            this.useSpecificDate ? 'date' : 'actuel'
          }.${format.toLowerCase()}`;

          if (contentDisposition) {
            const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
            const matches = filenameRegex.exec(contentDisposition);
            if (matches != null && matches[1]) {
              filename = matches[1].replace(/['"]/g, '');
            }
          }

          // Créer le blob et le lien de téléchargement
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

          // Libérer l'URL de l'objet blob
          window.URL.revokeObjectURL(downloadUrl);
        }
      },
      error: (err) => {
        console.error('Erreur lors de la génération du rapport', err);
        this.error = 'Impossible de générer le rapport de distribution';
        this.loading = false;

        // Ajouter des informations détaillées sur l'erreur
        if (err.error instanceof Blob) {
          // Si l'erreur est un blob, le convertir en texte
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

  // ========== MÉTHODES CHART.JS ==========

  initializeCharts(): void {
    if (!this.report) return;
    this.createGenderChart();
    this.createContractTypeChart();
    this.createStatusChart();
    this.createAgeChart();
    this.createSeniorityChart();
    this.createDepartmentChart();
  }

  private createGenderChart(): void {
    if (!this.report?.genderDistribution) return;
    const labels = ['Hommes', 'Femmes'];
    const data = [
      this.report.genderDistribution.maleCount || 0,
      this.report.genderDistribution.femaleCount || 0,
    ];
    this.chartService.createDoughnutChart('genderChart', labels, data, {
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
              return `${context.label}: ${context.parsed} (${percentage}%)`;
            },
          },
        },
      },
    });
  }

  private createContractTypeChart(): void {
    if (!this.report?.contractTypeDistribution) return;
    const entries = Object.entries(this.report.contractTypeDistribution);
    if (entries.length === 0) return;
    const labels = entries.map(([key]) => key || 'Non défini');
    const data = entries.map(([, value]) => value);
    this.chartService.createDoughnutChart('contractTypeChart', labels, data, {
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
              return `${context.label}: ${context.parsed} (${percentage}%)`;
            },
          },
        },
      },
    });
  }

  private createStatusChart(): void {
    if (!this.report?.statusDistribution) return;
    const entries = Object.entries(this.report.statusDistribution);
    if (entries.length === 0) return;
    const labels = entries.map(([key]) => key || 'Non défini');
    const data = entries.map(([, value]) => value);
    this.chartService.createDoughnutChart('statusChart', labels, data, {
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
              return `${context.label}: ${context.parsed} (${percentage}%)`;
            },
          },
        },
      },
    });
  }

  private createAgeChart(): void {
    if (!this.report?.ageDistribution) return;
    const labels = [
      '< 25 ans',
      '25-34 ans',
      '35-44 ans',
      '45-54 ans',
      '55+ ans',
    ];
    const data = [
      this.report.ageDistribution.under25Count || 0,
      this.report.ageDistribution.age25to34Count || 0,
      this.report.ageDistribution.age35to44Count || 0,
      this.report.ageDistribution.age45to54Count || 0,
      this.report.ageDistribution.age55plusCount || 0,
    ];
    this.chartService.createBarChart(
      'ageChart',
      labels,
      [
        {
          label: "Nombre d'employés",
          data: data,
          color: this.chartService.colors.warning,
        },
      ],
      {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                const total = data.reduce((a, b) => a + b, 0);
                const percentage = ((context.parsed.y / total) * 100).toFixed(
                  1
                );
                return `${context.parsed.y} employés (${percentage}%)`;
              },
            },
          },
        },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
      }
    );
  }

  private createSeniorityChart(): void {
    if (!this.report?.seniorityDistribution) return;
    const labels = ['< 1 an', '1-3 ans', '3-5 ans', '5-10 ans', '10+ ans'];
    const data = [
      this.report.seniorityDistribution.lessThan1YearCount || 0,
      this.report.seniorityDistribution.oneToThreeYearsCount || 0,
      this.report.seniorityDistribution.threeToFiveYearsCount || 0,
      this.report.seniorityDistribution.fiveToTenYearsCount || 0,
      this.report.seniorityDistribution.moreThanTenYearsCount || 0,
    ];
    this.chartService.createBarChart(
      'seniorityChart',
      labels,
      [
        {
          label: "Nombre d'employés",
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
                const total = data.reduce((a, b) => a + b, 0);
                const percentage = ((context.parsed.y / total) * 100).toFixed(
                  1
                );
                return `${context.parsed.y} employés (${percentage}%)`;
              },
            },
          },
        },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
      }
    );
  }

  private createDepartmentChart(): void {
    if (!this.report?.departmentDistribution) return;
    const entries = Object.entries(this.report.departmentDistribution);
    if (entries.length === 0) return;
    const sorted = entries.sort((a, b) => b[1] - a[1]);
    const labels = sorted.map(([key]) => key || 'Non défini');
    const data = sorted.map(([, value]) => value);
    this.chartService.createBarChart(
      'departmentChart',
      labels,
      [
        {
          label: "Nombre d'employés",
          data: data,
          color: this.chartService.colors.primary,
        },
      ],
      {
        indexAxis: 'y' as const,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                const total = data.reduce((a, b) => a + b, 0);
                const percentage = ((context.parsed.x / total) * 100).toFixed(
                  1
                );
                return `${context.parsed.x} employés (${percentage}%)`;
              },
            },
          },
        },
        scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
      }
    );
  }

  // ========== MÉTHODES D'ASSISTANCE ==========

  getPercentage(value: number, total: number): string {
    if (!total) return '0%';
    return `${((value / total) * 100).toFixed(1)}%`;
  }

  getBarWidth(value: number, total: number): string {
    if (!total) return '0%';
    return `${(value / total) * 100}%`;
  }

  formatDepartmentName(name: string | undefined): string {
    return name || 'Non défini';
  }

  // Helper methods to safely access potentially undefined properties
  hasByDepartment(): boolean {
    return !!this.report?.genderDistribution?.byDepartment;
  }

  hasAverageAgeByDepartment(): boolean {
    return !!this.report?.ageDistribution?.averageAgeByDepartment;
  }

  hasAverageSeniorityByDepartment(): boolean {
    return !!this.report?.seniorityDistribution?.averageSeniorityByDepartment;
  }

  // Safe access methods for commonly used properties
  getTotalEmployees(): number {
    return this.report?.totalEmployees || 0;
  }

  getSeniorityDistribution(): any {
    return this.report?.seniorityDistribution || {};
  }

  getAgeDistribution(): any {
    return this.report?.ageDistribution || {};
  }
}
