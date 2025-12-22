import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { AbsenteeismReportDto } from '../../../services/models/absenteeism-report-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';
import { ChartService } from '../../../shared/services/chart.service';

@Component({
  selector: 'app-absenteeism-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './absenteeism-report.component.html',
  styleUrls: ['./absenteeism-report.component.scss'],
})
export class AbsenteeismReportComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  // Filtres
  filterForm: FormGroup;
  currentYear = new Date().getFullYear();
  isPeriodMode = false;

  // Données du rapport
  report: AbsenteeismReportDto | null = null;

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
        .getAbsenteeismReportForPeriod({ startDate, endDate })
        .subscribe({
          next: (data) => {
            this.report = data;
            this.loading = false;
            // Initialiser les graphiques après le chargement
            setTimeout(() => this.initializeCharts(), 100);
          },
          error: (err) => {
            console.error(
              "Erreur lors du chargement du rapport d'absentéisme",
              err
            );
            this.error =
              'Impossible de charger les données du rapport pour la période spécifiée.';
            this.loading = false;
          },
        });
    } else {
      const year = this.filterForm.get('year')?.value;

      this.rapportsService.getAbsenteeismReport({ year }).subscribe({
        next: (data) => {
          this.report = data;
          this.loading = false;
          // Initialiser les graphiques après le chargement
          setTimeout(() => this.initializeCharts(), 100);
        },
        error: (err) => {
          console.error(
            "Erreur lors du chargement du rapport d'absentéisme",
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
    const format = 'PDF'; // Format par défaut

    this.loading = true;

    let params: any = {
      reportType: 'absenteeism',
      format: format,
    };

    if (this.isPeriodMode) {
      const startDate = this.filterForm.get('startDate')?.value;
      const endDate = this.filterForm.get('endDate')?.value;

      // Valider le format des dates
      if (!startDate || !endDate) {
        this.error = 'Veuillez spécifier une date de début et de fin.';
        this.loading = false;
        return;
      }

      params.startDate = startDate;
      params.endDate = endDate;
    } else {
      params.year = year;
    }

    // Utiliser la nouvelle méthode avec responseType: 'blob'
    this.rapportsService.generateReportBlob(params).subscribe({
      next: (response: HttpResponse<Blob>) => {
        this.loading = false;

        if (response.body) {
          // Extraire le nom de fichier de l'en-tête Content-Disposition
          const contentDisposition = response.headers.get(
            'Content-Disposition'
          );
          let filename = `rapport-absenteeism-${
            this.isPeriodMode ? 'periode' : year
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
        this.error = "Impossible de générer le rapport d'absentéisme";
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

  /**
   * Initialise tous les graphiques Chart.js
   */
  initializeCharts(): void {
    if (!this.report) return;

    this.createMonthlyAbsenteeismChart();
    this.createTopAbsenteesChart();
    this.createDepartmentChart();
  }

  /**
   * Graphique Line: Évolution Mensuelle
   */
  private createMonthlyAbsenteeismChart(): void {
    if (
      !this.report?.monthlyAbsenteeism ||
      this.report.monthlyAbsenteeism.length === 0
    ) {
      return;
    }

    const labels = this.report.monthlyAbsenteeism.map((m) =>
      this.getMonthName(m.month || 0)
    );
    // Backend envoie déjà un pourcentage (ex: 33.00), pas besoin de *100
    const data = this.report.monthlyAbsenteeism.map(
      (m) => m.absenteeismRate || 0
    );

    this.chartService.createLineChart(
      'monthlyAbsenteeismChart',
      labels,
      [
        {
          label: "Taux d'Absentéisme (%)",
          data: data,
          color: this.chartService.colors.danger,
          fill: true,
        },
      ],
      {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                return `Taux: ${context.parsed.y.toFixed(2)}%`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value: any) => value + '%',
            },
          },
        },
      }
    );
  }

  /**
   * Graphique Bar Horizontal: Top 10 Employés Absents
   */
  private createTopAbsenteesChart(): void {
    if (!this.report?.topAbsentees || this.report.topAbsentees.length === 0) {
      return;
    }

    const labels = this.report.topAbsentees.map(
      (a) => `${a.firstName} ${a.lastName}`
    );
    const data = this.report.topAbsentees.map((a) => a.totalAbsenceDays || 0);

    this.chartService.createBarChart(
      'topAbsenteesChart',
      labels,
      [
        {
          label: "Jours d'Absence",
          data: data,
          color: this.chartService.colors.danger,
        },
      ],
      {
        indexAxis: 'y' as const, // Barres horizontales
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (context: any) => {
                const absentee =
                  this.report!.topAbsentees![context[0].dataIndex];
                return `${absentee.firstName} ${absentee.lastName}`;
              },
              label: (context: any) => {
                const absentee = this.report!.topAbsentees![context.dataIndex];
                const labels = [
                  `Total jours : ${absentee.totalAbsenceDays}`,
                  `Occurrences : ${absentee.absenceCount}`,
                  `Département : ${absentee.departmentName}`,
                ];

                // Ajouter les dates d'absence si disponibles
                const detail = this.report?.absenceDetails?.find(
                  (d) => d.employeeId === absentee.employeeId
                );

                if (
                  detail &&
                  detail.absencePeriods &&
                  detail.absencePeriods.length > 0
                ) {
                  labels.push('---');
                  labels.push("Dates d'absence :");
                  detail.absencePeriods.forEach((p, i) => {
                    if (p.startDate && p.endDate) {
                      const start = new Date(p.startDate).toLocaleDateString(
                        'fr-FR',
                        {
                          day: '2-digit',
                          month: '2-digit',
                        }
                      );
                      const end = new Date(p.endDate).toLocaleDateString(
                        'fr-FR',
                        {
                          day: '2-digit',
                          month: '2-digit',
                        }
                      );
                      const dateStr =
                        start === end ? start : `${start} - ${end}`;
                      labels.push(`${i + 1}. ${dateStr} (${p.days}j)`);
                    }
                  });
                }

                return labels;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
            },
            title: {
              display: true,
              text: "Jours d'Absence",
            },
          },
        },
      }
    );
  }

  /**
   * Graphique Bar: Par Département
   */
  private createDepartmentChart(): void {
    if (
      !this.report?.departmentAbsenteeism ||
      this.report.departmentAbsenteeism.length === 0
    ) {
      return;
    }

    const labels = this.report.departmentAbsenteeism.map(
      (d) => d.departmentName || 'Non défini'
    );
    // Backend envoie déjà un pourcentage (ex: 33.00), pas besoin de *100
    const data = this.report.departmentAbsenteeism.map(
      (d) => d.absenteeismRate || 0
    );

    this.chartService.createBarChart(
      'departmentAbsenteeismChart',
      labels,
      [
        {
          label: "Taux d'Absentéisme (%)",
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
                return `Taux: ${context.parsed.y.toFixed(2)}%`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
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

  getMaxAbsenteeismRate(): number {
    if (!this.report?.monthlyAbsenteeism) return 0;
    return Math.max(
      ...this.report.monthlyAbsenteeism.map((m) => m.absenteeismRate || 0)
    );
  }
  getBarHeight(absenteeismRate: number): string {
    const max = this.getMaxAbsenteeismRate();
    if (max === 0) return '0%';
    const percentage = (absenteeismRate / max) * 100;
    // Minimum de 5% pour que les petites valeurs soient visibles
    return Math.max(percentage, 5) + '%';
  }

  // Ajoutez cette méthode utilitaire dans votre composant
  private handleDownloadError(error: any): void {
    console.error('Erreur détaillée lors du téléchargement:', error);

    if (error.status === 0) {
      this.error =
        'Erreur de connexion au serveur. Vérifiez votre connexion réseau.';
    } else if (error.status === 400) {
      this.error = 'Paramètres de requête invalides.';
    } else if (error.status === 404) {
      this.error = 'Service de rapport non trouvé.';
    } else if (error.status === 500) {
      this.error =
        'Erreur interne du serveur lors de la génération du rapport.';
    } else {
      this.error = `Erreur inattendue: ${error.status} ${error.statusText}`;
    }

    // Essayez d'extraire le message d'erreur du corps de la réponse
    if (error.error instanceof Blob) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const errorObj = JSON.parse(e.target.result);
          this.error += ` Détails: ${
            errorObj.message || 'Aucun détail supplémentaire'
          }`;
        } catch (parseError) {
          // Si le parsing échoue, c'est probablement une erreur non JSON
          reader.onload = (e: any) => {
            this.error += ` Détails: ${
              e.target.result || 'Aucun détail supplémentaire'
            }`;
          };
          reader.readAsText(error.error);
        }
      };
      reader.readAsText(error.error);
    } else if (error.error && error.error.message) {
      this.error += ` Détails: ${error.error.message}`;
    } else if (error.message) {
      this.error += ` Détails: ${error.message}`;
    }
  }
}
