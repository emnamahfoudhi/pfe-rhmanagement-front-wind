import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { TurnoverReportDto } from '../../../services/models/turnover-report-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';

@Component({
  selector: 'app-turnover-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './turnover-report.component.html'
})
export class TurnoverReportComponent implements OnInit {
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
    private fb: FormBuilder
  ) {
    this.filterForm = this.fb.group({
      year: [this.currentYear]
    });
  }

  ngOnInit(): void {
    this.loadReport();

    // Surveiller les changements de filtre
    this.filterForm.get('year')?.valueChanges.subscribe(() => {
      this.loadReport();
    });
  }

  loadReport(): void {
    this.loading = true;
    this.error = null;
    const year = this.filterForm.get('year')?.value;

    this.rapportsService.getTurnoverReport({ year })
      .subscribe({
        next: (data) => {
          this.report = data;
          this.loading = false;

          // Après chargement, initialiser les graphiques
          setTimeout(() => {
            this.initializeCharts();
          }, 0);
        },
        error: (err) => {
          console.error('Erreur lors du chargement du rapport de turnover', err);
          this.error = 'Impossible de charger les données du rapport';
          this.loading = false;
        }
      });
  }

  initializeCharts(): void {
  if (!this.report) return;

  setTimeout(() => {
    const monthlyBars = document.querySelectorAll('.bg-blue-500.rounded-t');
    const monthlyTurnover = this.report?.monthlyTurnover || [];

    monthlyBars.forEach((bar: Element, index) => {
      if (index >= monthlyTurnover.length) return;

      // Convertir le pourcentage en décimal pour les conditions de couleur
      const turnoverRate = monthlyTurnover[index]?.turnoverRate || 0;
      const rateDecimal = turnoverRate / 100;

      // Conditions de couleur basées sur les décimales
      if (rateDecimal > 0.1) { // > 10%
        bar.classList.remove('bg-blue-500');
        bar.classList.add('bg-red-500');
      } else if (rateDecimal > 0.05) { // > 5%
        bar.classList.remove('bg-blue-500');
        bar.classList.add('bg-yellow-500');
      }
    });

    const departmentBars = document.querySelectorAll('.bg-blue-600.rounded-full');
    const departmentTurnover = this.report?.departmentTurnover || [];

    departmentBars.forEach((bar: Element, index) => {
      if (index >= departmentTurnover.length) return;

      const turnoverRate = departmentTurnover[index]?.turnoverRate || 0;
      const rateDecimal = turnoverRate / 100;

      if (rateDecimal > 0.1) { // > 10%
        bar.classList.remove('bg-blue-600');
        bar.classList.add('bg-red-600');
      } else if (rateDecimal > 0.05) { // > 5%
        bar.classList.remove('bg-blue-600');
        bar.classList.add('bg-yellow-600');
      } else {
        bar.classList.remove('bg-blue-600');
        bar.classList.add('bg-green-600');
      }
    });

    const allBars = document.querySelectorAll('.rounded-t, .rounded-full');
    allBars.forEach((bar) => {
      bar.classList.add('transition-all', 'duration-500');
    });

    this.calculateTrends();
  }, 100);
}

  private calculateTrends(): void {
    if (!this.report?.monthlyTurnover || this.report.monthlyTurnover.length < 2) return;

    // Calculate if turnover is trending up or down
    const lastThreeMonths = this.report.monthlyTurnover
      .slice(-3)
      .filter(m => m.turnoverRate !== undefined && m.turnoverRate !== null);

    if (lastThreeMonths.length < 2) return;

    const firstRate = lastThreeMonths[0].turnoverRate || 0;
    const lastRate = lastThreeMonths[lastThreeMonths.length - 1].turnoverRate || 0;

    // Calculate trend direction and percentage change
    const trend = lastRate > firstRate ? 'up' : 'down';
    const percentChange = Math.abs(((lastRate - firstRate) / firstRate) * 100);

    console.log(`Turnover trend: ${trend}, Change: ${percentChange.toFixed(1)}%`);
  }
downloadReport(): void {
    const year = this.filterForm.get('year')?.value;
    const format = 'PDF';

    this.loading = true;

    let params: any = {
      reportType: 'turnover',
      year: year,
      format: format
    };

    // Utiliser la méthode generateReportBlob
    this.rapportsService.generateReportBlob(params).subscribe({
      next: (response: HttpResponse<Blob>) => {
        this.loading = false;

        if (response.body) {
          // Extraire le nom de fichier de l'en-tête Content-Disposition
          const contentDisposition = response.headers.get('Content-Disposition');
          let filename = `rapport-turnover-${year}.${format.toLowerCase()}`;

          if (contentDisposition) {
            const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
            const matches = filenameRegex.exec(contentDisposition);
            if (matches != null && matches[1]) {
              filename = matches[1].replace(/['"]/g, '');
            }
          }

          // Créer le blob et le lien de téléchargement
          const blob = new Blob([response.body], {
            type: response.headers.get('Content-Type') || 'application/octet-stream'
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
        this.error = 'Impossible de générer le rapport de turnover';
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
      }
    });
  }



  getMonthName(month: number): string {
    const monthNames = [
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
    ];
    return monthNames[month - 1] || '';
  }
getBarHeight(turnoverRate: number): string {
  if (!turnoverRate || turnoverRate === 0) {
    return '2%';
  }

  // Échelle logarithmique pour mieux visualiser les petites variations
  const minHeight = 2; // 2% minimum
  const maxHeight = 100; // 100% maximum
  const logScale = Math.log10(turnoverRate + 1) * 40; // Ajustez le multiplicateur selon vos besoins

  let height = minHeight + logScale;
  height = Math.min(height, maxHeight);

  return `${height}%`;
}
}
