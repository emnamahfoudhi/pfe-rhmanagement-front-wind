import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BulletinsService } from '../../../../services/services/bulletins.service';

// Interface pour les résultats
interface GenerationResult {
  employeeId: number;
  employeeName?: string;
  bulletinId?: number;
  success: boolean;
  message: string;
}

@Component({
  selector: 'app-bulletin-generate',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './bulletin-generate.component.html',
  styleUrl: './bulletin-generate.component.css',
})
export class BulletinGenerateComponent implements OnInit {
  // Sélection période
  selectedMois: number = new Date().getMonth() + 1;
  selectedAnnee: number = new Date().getFullYear();

  // Options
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

  // État
  generating: boolean = false;
  generated: boolean = false;
  results: GenerationResult[] = [];

  // Statistiques
  totalGenerated: number = 0;
  totalSuccess: number = 0;
  totalErrors: number = 0;

  constructor(
    private bulletinsService: BulletinsService,
    private router: Router
  ) {
    const currentYear = new Date().getFullYear();
    // ✅ Inclure année suivante (2026) + année courante + 2 années précédentes
    for (let i = currentYear + 1; i >= currentYear - 2; i--) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {}

  genererMasse(): void {
    if (
      confirm(
        `Générer les bulletins de ${this.getMoisLabel(this.selectedMois)} ${
          this.selectedAnnee
        } pour TOUS les employés actifs ?`
      )
    ) {
      this.generating = true;
      this.generated = false;
      this.results = [];

      this.bulletinsService
        .genererBulletinsMasse(this.selectedMois, this.selectedAnnee)
        .subscribe({
          next: (bulletins) => {
            this.generating = false;
            this.generated = true;

            // Construire les résultats
            this.results = bulletins.map((bulletin) => ({
              employeeId: bulletin.employeeId || 0,
              employeeName: bulletin.employeeFullName || 'Inconnu',
              bulletinId: bulletin.id,
              success: true,
              message: `Bulletin créé: ${bulletin.reference}`,
            }));

            this.calculateStats();
          },
          error: (error) => {
            console.error('Erreur génération masse', error);
            this.generating = false;
            this.generated = true;
            this.results = [
              {
                employeeId: 0,
                success: false,
                message: `Erreur: ${
                  error.error?.message || 'Impossible de générer les bulletins'
                }`,
              },
            ];
            this.calculateStats();
          },
        });
    }
  }

  calculateStats(): void {
    this.totalGenerated = this.results.length;
    this.totalSuccess = this.results.filter((r) => r.success).length;
    this.totalErrors = this.results.filter((r) => !r.success).length;
  }

  getMoisLabel(mois: number): string {
    const m = this.mois.find((mo) => mo.value === mois);
    return m ? m.label : mois.toString();
  }

  voirBulletin(bulletinId?: number): void {
    if (bulletinId) {
      this.router.navigate(['/admin/payroll/bulletins/view', bulletinId]);
    }
  }

  retourListe(): void {
    this.router.navigate(['/admin/payroll/bulletins/list']);
  }

  resetForm(): void {
    this.generated = false;
    this.results = [];
    this.totalGenerated = 0;
    this.totalSuccess = 0;
    this.totalErrors = 0;
  }
}
