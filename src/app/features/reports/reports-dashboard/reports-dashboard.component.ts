import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RapportsService } from '../../../services/services/rapports.service';
import { HttpResponse } from '@angular/common/http'; // Import ajouté

@Component({
  selector: 'app-reports-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './reports-dashboard.component.html'
})
export class ReportsDashboardComponent implements OnInit {
  // Année courante pour les filtres par défaut
  currentYear = new Date().getFullYear();

  // Formulaire pour les filtres généraux
  filterForm: FormGroup;

  // Données du tableau de bord
  dashboardSummary: any = null;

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
    this.loadDashboardSummary();
  }

  loadDashboardSummary(): void {
    this.loading = true;
    this.error = null;

    this.rapportsService.getDashboardSummary()
      .subscribe({
        next: (data) => {
          this.dashboardSummary = data;
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur lors du chargement du résumé du dashboard', err);
          this.error = 'Impossible de charger les données du tableau de bord';
          this.loading = false;
        }
      });
  }

  generateReport(reportType: string): void {
    const year = this.filterForm.get('year')?.value;
    const format = 'PDF';

    this.loading = true;

    let params: any = {
      reportType: reportType,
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
          let filename = `rapport-${reportType}-${year}.${format.toLowerCase()}`;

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
        this.error = `Impossible de générer le rapport ${reportType}`;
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

  // Méthode utilitaire pour gérer les erreurs de téléchargement
  private handleDownloadError(error: any, reportType: string): void {
    console.error('Erreur détaillée lors du téléchargement:', error);

    if (error.status === 0) {
      this.error = 'Erreur de connexion au serveur. Vérifiez votre connexion réseau.';
    } else if (error.status === 400) {
      this.error = 'Paramètres de requête invalides.';
    } else if (error.status === 404) {
      this.error = 'Service de rapport non trouvé.';
    } else if (error.status === 500) {
      this.error = 'Erreur interne du serveur lors de la génération du rapport.';
    } else {
      this.error = `Erreur inattendue: ${error.status} ${error.statusText}`;
    }

    // Essayez d'extraire le message d'erreur du corps de la réponse
    if (error.error instanceof Blob) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const errorObj = JSON.parse(e.target.result);
          this.error += ` Détails: ${errorObj.message || 'Aucun détail supplémentaire'}`;
        } catch (parseError) {
          // Si le parsing échoue, c'est probablement une erreur non JSON
          reader.onload = (e: any) => {
            this.error += ` Détails: ${e.target.result || 'Aucun détail supplémentaire'}`;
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
