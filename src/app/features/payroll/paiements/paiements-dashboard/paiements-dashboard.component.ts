import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PaiementService, PaiementInfoDTO } from '../../../../services/paiement.service';

interface StatistiquesPaiement {
  totalAPayer: number;
  virements: { montant: number; count: number };
  cheques: { montant: number; count: number };
  especes: { montant: number; count: number };
}

@Component({
  selector: 'app-paiements-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './paiements-dashboard.component.html'
})
export class PaiementsDashboardComponent implements OnInit {
  selectedMois: number = new Date().getMonth() + 1;
  selectedAnnee: number = new Date().getFullYear();
  
  stats: StatistiquesPaiement = {
    totalAPayer: 0,
    virements: { montant: 0, count: 0 },
    cheques: { montant: 0, count: 0 },
    especes: { montant: 0, count: 0 }
  };
  
  loading = false;
  error: string | null = null;
  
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
    private router: Router
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 1; i++) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {
    this.chargerStats();
  }

  chargerStats(): void {
    this.loading = true;
    this.error = null;

    this.paiementService.getBulletinsParMode(this.selectedMois, this.selectedAnnee)
      .subscribe({
        next: (data) => {
          this.calculerStats(data);
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur chargement stats paiements', err);
          this.error = 'Impossible de charger les statistiques';
          this.loading = false;
        }
      });
  }

  private calculerStats(data: {[key: string]: PaiementInfoDTO[]}): void {
    this.stats = {
      totalAPayer: 0,
      virements: { montant: 0, count: 0 },
      cheques: { montant: 0, count: 0 },
      especes: { montant: 0, count: 0 }
    };

    const virements = data['VIREMENT'] || [];
    const cheques = data['CHEQUE'] || [];
    const especes = data['ESPECES'] || [];

    this.stats.virements.count = virements.length;
    this.stats.virements.montant = virements.reduce((sum, p) => sum + p.montant, 0);

    this.stats.cheques.count = cheques.length;
    this.stats.cheques.montant = cheques.reduce((sum, p) => sum + p.montant, 0);

    this.stats.especes.count = especes.length;
    this.stats.especes.montant = especes.reduce((sum, p) => sum + p.montant, 0);

    this.stats.totalAPayer = this.stats.virements.montant + 
                            this.stats.cheques.montant + 
                            this.stats.especes.montant;
  }

  getMoisLabel(): string {
    const m = this.mois.find(mo => mo.value === this.selectedMois);
    return m ? m.label : this.selectedMois.toString();
  }

  naviguerVersVirements(): void {
    this.router.navigate(['/admin/payroll/paiements/virements'], {
      queryParams: { mois: this.selectedMois, annee: this.selectedAnnee }
    });
  }

  naviguerVersCheques(): void {
    this.router.navigate(['/admin/payroll/paiements/cheques'], {
      queryParams: { mois: this.selectedMois, annee: this.selectedAnnee }
    });
  }

  naviguerVersEspeces(): void {
    this.router.navigate(['/admin/payroll/paiements/especes'], {
      queryParams: { mois: this.selectedMois, annee: this.selectedAnnee }
    });
  }
}
