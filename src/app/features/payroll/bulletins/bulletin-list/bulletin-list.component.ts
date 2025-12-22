import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BulletinsService } from '../../../../services/services/bulletins.service';
import {
  BulletinDTO,
  StatutBulletin,
} from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-bulletin-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './bulletin-list.component.html',
  styleUrl: './bulletin-list.component.css',
})
export class BulletinListComponent implements OnInit {
  bulletins: BulletinDTO[] = [];
  filteredBulletins: BulletinDTO[] = [];

  // Filtres
  searchTerm: string = '';
  filterMois: number | null = null;
  filterAnnee: number | null = null;
  filterStatut: StatutBulletin | null = null;

  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;

  // État
  loading: boolean = true;
  error: string | null = null;

  // Options
  statuts = Object.values(StatutBulletin);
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

  constructor(private bulletinsService: BulletinsService) {
    const currentYear = new Date().getFullYear();
    // ✅ Inclure année suivante (2026) pour prévoir les bulletins futurs
    for (let i = currentYear + 1; i >= currentYear - 5; i--) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {
    this.loadBulletins();
  }

  loadBulletins(): void {
    this.loading = true;
    this.error = null;

    this.bulletinsService
      .getAllBulletins({
        page: this.currentPage,
        size: this.pageSize,
        sort: ['annee,desc', 'mois,desc', 'createdDate,desc'],
      })
      .subscribe({
        next: (response) => {
          this.bulletins = response.content || [];
          this.filteredBulletins = [...this.bulletins];
          this.totalItems = response.totalElements || 0;
          this.totalPages = response.totalPages || 0;
          this.loading = false;
          this.applyFilters();
        },
        error: (error) => {
          console.error('Erreur lors du chargement des bulletins', error);
          this.error =
            'Impossible de charger la liste des bulletins. Veuillez réessayer.';
          this.loading = false;
        },
      });
  }

  applyFilters(): void {
    // ✅ FIX: Si des filtres sont actifs, recharger depuis le backend avec pagination correcte
    if (this.hasActiveFilters()) {
      this.currentPage = 0; // Reset à la première page
      this.loadBulletinsWithFilters();
    } else {
      // Pas de filtres: afficher tous les bulletins de la page actuelle
      this.filteredBulletins = [...this.bulletins];
    }
  }

  hasActiveFilters(): boolean {
    return !!(
      this.searchTerm ||
      this.filterMois !== null ||
      this.filterAnnee !== null ||
      this.filterStatut
    );
  }

  loadBulletinsWithFilters(): void {
    this.loading = true;
    this.error = null;

    // Utiliser la méthode de recherche backend avec filtres
    this.bulletinsService
      .searchBulletins({
        employeeId: undefined,
        mois: this.filterMois || undefined,
        annee: this.filterAnnee || undefined,
        statut: this.filterStatut || undefined,
        page: this.currentPage,
        size: this.pageSize,
      })
      .subscribe({
        next: (response) => {
          this.bulletins = response.content || [];
          this.filteredBulletins = this.bulletins.filter((bulletin) => {
            // Appliquer le filtre de recherche texte côté client (nom/référence)
            return (
              !this.searchTerm ||
              bulletin.employeeFullName
                ?.toLowerCase()
                .includes(this.searchTerm.toLowerCase()) ||
              bulletin.reference
                ?.toLowerCase()
                .includes(this.searchTerm.toLowerCase())
            );
          });
          this.totalItems = response.totalElements || 0;
          this.totalPages = response.totalPages || 0;
          this.loading = false;
        },
        error: (error) => {
          console.error('Erreur lors du filtrage des bulletins', error);
          this.error =
            'Impossible de filtrer les bulletins. Veuillez réessayer.';
          this.loading = false;
        },
      });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterMois = null;
    this.filterAnnee = null;
    this.filterStatut = null;
    this.applyFilters();
  }

  changePage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadBulletins();
    }
  }

  confirmerBulletin(bulletin: BulletinDTO): void {
    if (!bulletin.id || bulletin.statut !== 'BROUILLON') return;

    if (
      confirm(
        `Confirmer le bulletin ${bulletin.reference} ? Cette action est irréversible.`
      )
    ) {
      this.bulletinsService.confirmerBulletin(bulletin.id).subscribe({
        next: (updatedBulletin) => {
          const index = this.bulletins.findIndex((b) => b.id === bulletin.id);
          if (index !== -1) {
            this.bulletins[index] = updatedBulletin;
            this.applyFilters();
          }
        },
        error: (error) => {
          console.error('Erreur lors de la confirmation', error);
          alert('Erreur lors de la confirmation du bulletin.');
        },
      });
    }
  }

  annulerBulletin(bulletin: BulletinDTO): void {
    if (!bulletin.id) return;

    if (confirm(`Annuler le bulletin ${bulletin.reference} ?`)) {
      this.bulletinsService.annulerBulletin(bulletin.id).subscribe({
        next: (updatedBulletin) => {
          const index = this.bulletins.findIndex((b) => b.id === bulletin.id);
          if (index !== -1) {
            this.bulletins[index] = updatedBulletin;
            this.applyFilters();
          }
        },
        error: (error) => {
          console.error("Erreur lors de l'annulation", error);
          alert("Erreur lors de l'annulation du bulletin.");
        },
      });
    }
  }

  deleteBulletin(bulletin: BulletinDTO): void {
    if (!bulletin.id || bulletin.statut !== 'BROUILLON') return;

    if (
      confirm(
        `Supprimer le bulletin ${bulletin.reference} ? Cette action est irréversible.`
      )
    ) {
      this.bulletinsService.deleteBulletin(bulletin.id).subscribe({
        next: () => {
          this.bulletins = this.bulletins.filter((b) => b.id !== bulletin.id);
          this.applyFilters();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression', error);
          alert('Erreur lors de la suppression du bulletin.');
        },
      });
    }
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
      },
    });
  }

  getStatutClass(statut: StatutBulletin | undefined): string {
    switch (statut) {
      case 'BROUILLON':
        return 'bg-yellow-100 text-yellow-800';
      case 'CONFIRME':
        return 'bg-green-100 text-green-800';
      case 'ANNULE':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getMoisLabel(mois: number | undefined): string {
    if (!mois) return '';
    const m = this.mois.find((mo) => mo.value === mois);
    return m ? m.label : mois.toString();
  }

  protected readonly Math = Math;
}
