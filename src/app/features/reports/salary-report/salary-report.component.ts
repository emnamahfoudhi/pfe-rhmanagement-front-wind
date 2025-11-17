import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { PayrollStatisticsDto } from '../../../services/models/payroll-statistics-dto';
import { RouterModule } from '@angular/router';
import { HttpResponse } from '@angular/common/http';

@Component({
  selector: 'app-salary-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './salary-report.component.html',
  styleUrls: ['./salary-report.component.scss']
})
export class SalaryReportComponent implements OnInit {
  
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
    { value: 12, label: 'Décembre' }
  ];

  // Données du rapport
  report: PayrollStatisticsDto | null = null;

  // États UI
  loading = false;
  error: string | null = null;

  constructor(
    private rapportsService: RapportsService,
    private fb: FormBuilder
  ) {
    this.filterForm = this.fb.group({
      year: [this.currentYear],
      month: [null] // null = rapport annuel
    });
  }

  ngOnInit(): void {
    this.loadReport();

    // Surveiller les changements de filtre
    this.filterForm.valueChanges.subscribe(() => {
      this.loadReport();
    });
  }

  loadReport(): void {
    this.loading = true;
    this.error = null;
    const year = this.filterForm.get('year')?.value;
    const month = this.filterForm.get('month')?.value;

    this.rapportsService.getPayrollStatistics({ year, month })
      .subscribe({
        next: (data) => {
          this.report = data;
          this.loading = false;
          console.log('📊 Statistiques de paie chargées:', this.report);
        },
        error: (err) => {
          console.error('❌ Erreur lors du chargement des statistiques de paie', err);
          this.error = 'Impossible de charger les données du rapport';
          this.loading = false;
          this.report = null;
        }
      });
  }

downloadReport(): void {
  const year = this.filterForm.get('year')?.value;
  const format = 'PDF';

  this.loading = true;

  let params: any = {
    reportType: 'salary',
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
        let filename = `rapport-salaires-${year}.${format.toLowerCase()}`;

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
      this.error = 'Impossible de générer le rapport de coûts salariaux';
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

  // ========== MÉTHODES HELPER POUR AFFICHAGE ==========
  
  /**
   * Formate un montant en dinars tunisiens
   */
  formatTND(montant: number | undefined): string {
    if (!montant) return '0.000 TND';
    return new Intl.NumberFormat('fr-TN', {
      style: 'currency',
      currency: 'TND',
      minimumFractionDigits: 3,
      maximumFractionDigits: 3
    }).format(montant);
  }

  /**
   * Formate un pourcentage
   */
  formatPercent(value: number | undefined): string {
    if (!value) return '0.00%';
    return value.toFixed(2) + '%';
  }

  /**
   * Retourne l'icône pour un mode de paiement
   */
  getModeIcon(mode: string): string {
    const icons: { [key: string]: string } = {
      'VIREMENT': '💳',
      'CHEQUE': '📝',
      'ESPECES': '💵'
    };
    return icons[mode] || '💰';
  }

  /**
   * Retourne le label pour un mode de paiement
   */
  getModeLabel(mode: string): string {
    const labels: { [key: string]: string } = {
      'VIREMENT': 'Virement bancaire',
      'CHEQUE': 'Chèque',
      'ESPECES': 'Espèces'
    };
    return labels[mode] || mode;
  }

  /**
   * Calcule la hauteur d'une barre dans le graphique mensuel
   */
  getBarHeight(cost: number | undefined): string {
    if (!cost || !this.report?.monthlyEvolution) return '0%';
    const max = Math.max(...this.report.monthlyEvolution.map(m => m.totalPayrollCost || 0));
    if (max === 0) return '0%';
    return ((cost / max) * 100) + '%';
  }

  /**
   * Retourne les clés d'un objet (pour *ngFor avec keyvalue)
   */
  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  /**
   * Détermine si le rapport est annuel (pas de mois sélectionné)
   */
  isAnnualReport(): boolean {
    return !this.filterForm.get('month')?.value;
  }

  /**
   * Retourne la couleur pour une barre de progression
   */
  getProgressColor(percentage: number | undefined): string {
    if (!percentage) return 'bg-gray-300';
    if (percentage > 0.3) return 'bg-blue-600';
    if (percentage > 0.2) return 'bg-blue-500';
    if (percentage > 0.1) return 'bg-blue-400';
    return 'bg-blue-300';
  }

  /**
   * Retourne la classe CSS pour l'écart de comparaison
   */
  getComparisonClass(difference: number | undefined): string {
    if (!difference) return '';
    return difference > 0 ? 'text-green-600' : 'text-red-600';
  }
}
