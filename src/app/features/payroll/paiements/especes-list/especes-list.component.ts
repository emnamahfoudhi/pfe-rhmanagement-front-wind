import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PaiementService, PaiementInfoDTO } from '../../../../services/paiement.service';

@Component({
  selector: 'app-especes-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './especes-list.component.html'
})
export class EspecesListComponent implements OnInit {
  paiements: PaiementInfoDTO[] = [];
  selectedMois: number = new Date().getMonth() + 1;
  selectedAnnee: number = new Date().getFullYear();
  
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;
  
  totalMontant = 0;
  LIMITE_LEGALE = 5000; // TND
  Math = Math; // Exposer Math pour le template
  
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
    { value: 12, label: 'Décembre' }
  ];

  annees: number[] = [];

  constructor(
    private paiementService: PaiementService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 1; i++) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['mois']) this.selectedMois = +params['mois'];
      if (params['annee']) this.selectedAnnee = +params['annee'];
      this.chargerPaiements();
    });
  }

  chargerPaiements(): void {
    this.loading = true;
    this.error = null;

    this.paiementService.getBulletinsParMode(this.selectedMois, this.selectedAnnee)
      .subscribe({
        next: (data) => {
          this.paiements = data['ESPECES'] || [];
          this.calculerTotal();
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur chargement paiements espèces', err);
          this.error = 'Impossible de charger les paiements espèces';
          this.loading = false;
        }
      });
  }

  private calculerTotal(): void {
    this.totalMontant = this.paiements.reduce((sum, p) => sum + p.montant, 0);
  }

  genererRecu(bulletinId: number): void {
    this.loading = true;
    this.error = null;
    this.successMessage = null;

    this.paiementService.genererRecuEspeces(bulletinId)
      .subscribe({
        next: (blob) => {
          const filename = `RECU_ESPECES_${bulletinId}.pdf`;
          this.paiementService.downloadBlob(blob, filename);
          this.successMessage = `Reçu ${filename} téléchargé avec succès`;
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur génération reçu', err);
          this.error = 'Impossible de générer le reçu';
          this.loading = false;
        }
      });
  }

  depasseLimiteLegale(montant: number): boolean {
    return montant > this.LIMITE_LEGALE;
  }

  pourcentageLimite(montant: number): number {
    return (montant / this.LIMITE_LEGALE) * 100;
  }

  getMoisLabel(): string {
    const m = this.mois.find(mo => mo.value === this.selectedMois);
    return m ? m.label : this.selectedMois.toString();
  }

  retourDashboard(): void {
    this.router.navigate(['/admin/payroll/paiements']);
  }
}
