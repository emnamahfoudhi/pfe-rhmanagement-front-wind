import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { EmployeeDistributionReportDto } from '../../../services/models/employee-distribution-report-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';

@Component({
  selector: 'app-distribution-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './distribution-report.component.html',
})
export class DistributionReportComponent implements OnInit {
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
    private fb: FormBuilder
  ) {
    this.filterForm = this.fb.group({
      referenceDate: [new Date().toISOString().split('T')[0]],
    });
  }

  ngOnInit(): void {
    this.loadReport();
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

  // Méthodes d'assistance pour le template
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
