import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PaiementService, VirementDTO } from '../../../../services/paiement.service';

@Component({
  selector: 'app-virements-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './virements-list.component.html'
})
export class VirementsListComponent implements OnInit {
  virements: VirementDTO[] = [];
  selectedMois: number = new Date().getMonth() + 1;
  selectedAnnee: number = new Date().getFullYear();
  dateExecution: string = new Date().toISOString().split('T')[0];
  
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;
  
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
      this.chargerVirements();
    });
  }

  chargerVirements(): void {
    this.loading = true;
    this.error = null;

    this.paiementService.getVirementsAPreparer(this.selectedMois, this.selectedAnnee)
      .subscribe({
        next: (data) => {
          this.virements = data;
          this.calculerTotal();
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur chargement virements', err);
          this.error = 'Impossible de charger les virements';
          this.loading = false;
        }
      });
  }

  private calculerTotal(): void {
    this.totalMontant = this.virements.reduce((sum, v) => sum + v.montant, 0);
  }

  exporterSEPA(): void {
    this.loading = true;
    this.error = null;
    this.successMessage = null;

    this.paiementService.exporterVirementsSEPA(this.selectedMois, this.selectedAnnee, this.dateExecution)
      .subscribe({
        next: (blob) => {
          const filename = `VIREMENT_SALAIRES_${this.selectedAnnee}_${String(this.selectedMois).padStart(2, '0')}.xml`;
          this.paiementService.downloadBlob(blob, filename);
          this.successMessage = `Fichier SEPA ${filename} téléchargé avec succès`;
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur export SEPA', err);
          this.error = 'Impossible d\'exporter le fichier SEPA';
          this.loading = false;
        }
      });
  }

  exporterCSV(): void {
    this.loading = true;
    this.error = null;
    this.successMessage = null;

    this.paiementService.exporterVirementsCSV(this.selectedMois, this.selectedAnnee, this.dateExecution)
      .subscribe({
        next: (blob) => {
          const filename = `VIREMENT_SALAIRES_${this.selectedAnnee}_${String(this.selectedMois).padStart(2, '0')}.csv`;
          this.paiementService.downloadBlob(blob, filename);
          this.successMessage = `Fichier CSV ${filename} téléchargé avec succès`;
          this.loading = false;
        },
        error: (err) => {
          console.error('Erreur export CSV', err);
          this.error = 'Impossible d\'exporter le fichier CSV';
          this.loading = false;
        }
      });
  }

  getMoisLabel(): string {
    const m = this.mois.find(mo => mo.value === this.selectedMois);
    return m ? m.label : this.selectedMois.toString();
  }

  retourDashboard(): void {
    this.router.navigate(['/admin/payroll/paiements']);
  }
}
