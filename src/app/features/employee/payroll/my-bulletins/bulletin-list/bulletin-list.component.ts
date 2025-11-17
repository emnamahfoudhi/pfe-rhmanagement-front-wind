import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BulletinsService } from '../../../../../services/services/bulletins.service';
import { BulletinDTO, StatutBulletin } from '../../../../../services/models/payroll-models';
import { TokenService } from '../../../../../services/token.service';

@Component({
  selector: 'app-bulletin-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './bulletin-list.component.html',
  styleUrl: './bulletin-list.component.css'
})
export class BulletinListComponent implements OnInit {
  bulletins: BulletinDTO[] = [];
  filteredBulletins: BulletinDTO[] = [];

  // Filtres
  filterAnnee: number | null = null;
  filterStatut: StatutBulletin | null = null;

  // État
  loading: boolean = true;
  error: string | null = null;

  // Options
  statuts = Object.values(StatutBulletin);
  annees: number[] = [];
  moisLabels: { [key: number]: string } = {
    1: 'Janvier', 2: 'Février', 3: 'Mars', 4: 'Avril',
    5: 'Mai', 6: 'Juin', 7: 'Juillet', 8: 'Août',
    9: 'Septembre', 10: 'Octobre', 11: 'Novembre', 12: 'Décembre'
  };

  // Récupération dynamique de l'ID employé
  currentEmployeeId: number | null = null;

  constructor(
    private bulletinsService: BulletinsService,
    private tokenService: TokenService
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear; i >= currentYear - 5; i--) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {
    // Récupérer l'employeeId depuis le token
    this.currentEmployeeId = this.tokenService.getEmployeeId();
    
    if (this.currentEmployeeId) {
      this.loadBulletins();
    } else {
      this.error = 'Impossible de récupérer votre identifiant employé.';
      this.loading = false;
    }
  }

  loadBulletins(): void {
    if (!this.currentEmployeeId) {
      this.error = 'Impossible de récupérer votre identifiant employé.';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;

    // Charger les bulletins de l'employé connecté avec pagination
    this.bulletinsService.getBulletinsByEmployee(this.currentEmployeeId, {
      page: 0,
      size: 100,
      sort: ['annee,desc', 'mois,desc']
    }).subscribe({
      next: (response) => {
        // Extraire le contenu de la page et FILTRER seulement les bulletins CONFIRMÉS
        // IMPORTANT: L'employé ne doit voir que ses bulletins validés/payés
        const allBulletins = response.content || [];
        this.bulletins = allBulletins.filter(b => b.statut === StatutBulletin.CONFIRME);
        this.filteredBulletins = [...this.bulletins];
        this.loading = false;
        this.applyFilters();
      },
      error: (error) => {
        console.error('Erreur chargement bulletins', error);
        this.error = 'Impossible de charger vos bulletins de paie.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredBulletins = this.bulletins.filter(bulletin => {
      const matchesAnnee = this.filterAnnee === null || bulletin.annee === this.filterAnnee;
      const matchesStatut = !this.filterStatut || bulletin.statut === this.filterStatut;
      return matchesAnnee && matchesStatut;
    });
  }

  resetFilters(): void {
    this.filterAnnee = null;
    this.filterStatut = null;
    this.applyFilters();
  }

  telechargerPDF(bulletin: BulletinDTO): void {
    if (!bulletin.id) return;

    this.bulletinsService.telechargerBulletinPDF(bulletin.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bulletin_${bulletin.reference}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Erreur téléchargement PDF', error);
        alert('Erreur lors du téléchargement du PDF.');
      }
    });
  }

  getStatutClass(statut: StatutBulletin | undefined): string {
    switch(statut) {
      case 'BROUILLON': return 'bg-yellow-100 text-yellow-800';
      case 'CONFIRME': return 'bg-green-100 text-green-800';
      case 'ANNULE': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  getMoisLabel(mois: number | undefined): string {
    if (!mois) return '';
    return this.moisLabels[mois] || mois.toString();
  }
}
