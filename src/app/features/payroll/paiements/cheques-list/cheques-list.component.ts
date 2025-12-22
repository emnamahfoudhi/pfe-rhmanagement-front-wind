import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import {
  PaiementService,
  PaiementInfoDTO,
} from '../../../../services/paiement.service';

@Component({
  selector: 'app-cheques-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './cheques-list.component.html',
})
export class ChequesListComponent implements OnInit {
  paiements: PaiementInfoDTO[] = [];
  selectedMois: number = new Date().getMonth() + 1;
  selectedAnnee: number = new Date().getFullYear();

  loading = false;
  error: string | null = null;
  successMessage: string | null = null;
  downloading = false;

  totalMontant = 0;

  mois = [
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

  annees: number[] = [];

  constructor(
    private paiementService: PaiementService,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 1; i++) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['mois']) this.selectedMois = +params['mois'];
      if (params['annee']) this.selectedAnnee = +params['annee'];
      this.chargerPaiements();
    });
  }

  chargerPaiements(): void {
    this.loading = true;
    this.error = null;

    this.paiementService
      .getBulletinsParMode(this.selectedMois, this.selectedAnnee)
      .subscribe({
        next: (data) => {
          this.paiements = data['CHEQUE'] || [];
          this.calculerTotal();
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur chargement chèques', err);
          this.error = 'Impossible de charger les chèques';
          this.loading = false;
        },
      });
  }

  private calculerTotal(): void {
    this.totalMontant = this.paiements.reduce((sum, p) => sum + p.montant, 0);
  }

  imprimerRegistre(): void {
    this.downloading = true;
    this.error = null;

    // ✅ FIX: Utiliser le bon contexte /api/v1
    const apiUrl = `/api/v1/paiements/cheques/registre?mois=${this.selectedMois}&annee=${this.selectedAnnee}`;

    console.log('📄 Téléchargement registre chèques:', apiUrl);

    this.http
      .get(apiUrl, {
        responseType: 'blob',
        observe: 'response',
      })
      .subscribe({
        next: (response) => {
          console.log(
            ' Réponse reçue:',
            response.status,
            response.headers.get('Content-Type')
          );

          // Créer un blob à partir de la réponse
          const blob = response.body;
          if (blob) {
            console.log(' Blob reçu, taille:', blob.size, 'bytes');

            // S'assurer que le blob est de type PDF
            const pdfBlob = new Blob([blob], { type: 'application/pdf' });

            // Créer un URL pour le blob
            const url = window.URL.createObjectURL(pdfBlob);

            // Créer un lien de téléchargement
            const link = document.createElement('a');
            link.href = url;
            link.download = `REGISTRE_CHEQUES_${this.selectedAnnee}_${String(
              this.selectedMois
            ).padStart(2, '0')}.pdf`;

            // Ajouter au DOM temporairement pour compatibilité
            document.body.appendChild(link);

            // Déclencher le téléchargement
            link.click();

            // Nettoyer
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            console.log(' Téléchargement déclenché');

            this.successMessage =
              ' Registre des chèques téléchargé avec succès !';
            setTimeout(() => {
              this.successMessage = null;
            }, 3000);
          } else {
            console.error(' Blob vide reçu');
            this.error = 'Le fichier PDF est vide';
          }
          this.downloading = false;
        },
        error: (err) => {
          console.error(' Erreur téléchargement registre:', err);
          console.error('Statut:', err.status);
          console.error('Message:', err.message);

          if (err.status === 404) {
            this.error = 'Aucun chèque trouvé pour cette période';
          } else if (err.status === 401 || err.status === 403) {
            this.error = 'Accès non autorisé. Veuillez vous reconnecter.';
          } else {
            this.error =
              'Impossible de télécharger le registre des chèques. Veuillez réessayer.';
          }
          this.downloading = false;
        },
      });
  }

  getMoisLabel(): string {
    const m = this.mois.find((mo) => mo.value === this.selectedMois);
    return m ? m.label : this.selectedMois.toString();
  }

  retourDashboard(): void {
    this.router.navigate(['/admin/payroll/paiements']);
  }
}
