import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ReglesSalarialesService } from '../../../../services/services/regles-salariales.service';
import { RegleSalarialeDTO, CategorieRegle } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-regle-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './regle-list.component.html',
  styleUrl: './regle-list.component.css'
})
export class RegleListComponent implements OnInit {
  regles: RegleSalarialeDTO[] = [];
  filteredRegles: RegleSalarialeDTO[] = [];

  // Filtres
  searchTerm: string = '';
  filterActive: boolean | null = null;
  filterCategorie: CategorieRegle | null = null;

  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;

  // État
  loading: boolean = true;
  error: string | null = null;

  // Options pour filtres
  categories = Object.values(CategorieRegle);

  constructor(private reglesService: ReglesSalarialesService) { }

  ngOnInit(): void {
    this.loadRegles();
  }

  loadRegles(): void {
    this.loading = true;
    this.error = null;

    this.reglesService.getAllRegles({
      page: this.currentPage,
      size: this.pageSize,
      sort: ['nom,asc']
    }).subscribe({
      next: (response) => {
        this.regles = response.content || [];
        this.filteredRegles = [...this.regles];
        this.totalItems = response.totalElements || 0;
        this.totalPages = response.totalPages || 0;
        this.loading = false;
        this.applyFilters();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des règles salariales', error);
        this.error = 'Impossible de charger la liste des règles. Veuillez réessayer.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredRegles = this.regles.filter(regle => {
      const matchesSearch = !this.searchTerm ||
        regle.nom?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        regle.code?.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchesActive = this.filterActive === null || regle.active === this.filterActive;
      const matchesCategorie = !this.filterCategorie || regle.categorie === this.filterCategorie;

      return matchesSearch && matchesActive && matchesCategorie;
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterActive = null;
    this.filterCategorie = null;
    this.applyFilters();
  }

  changePage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadRegles();
    }
  }

  toggleRegleStatus(regle: RegleSalarialeDTO): void {
    if (!regle.id || !regle.nom || !regle.code || !regle.categorie) return;

    const newStatus = !regle.active;
    const updateDto: any = {
      nom: regle.nom,
      code: regle.code,
      categorie: regle.categorie,
      description: regle.description,
      formule: regle.formule,
      taux: regle.taux,
      montantFixe: regle.montantFixe,
      plafond: regle.plafond,
      active: newStatus,
      apparaitSurBulletin: regle.apparaitSurBulletin,
      registreContribution: regle.registreContribution,
      estDeduction: regle.estDeduction
    };

    this.reglesService.updateRegle(regle.id, updateDto).subscribe({
      next: (updatedRegle) => {
        const index = this.regles.findIndex(r => r.id === regle.id);
        if (index !== -1) {
          this.regles[index] = updatedRegle;
          this.applyFilters();
        }
      },
      error: (error) => {
        console.error('Erreur lors de la mise à jour du statut', error);
        regle.active = !newStatus;
      }
    });
  }

  deleteRegle(id: number | undefined): void {
    if (!id) return;

    if (confirm('Êtes-vous sûr de vouloir supprimer cette règle ? Cette action est irréversible.')) {
      this.reglesService.deleteRegle(id).subscribe({
        next: () => {
          this.regles = this.regles.filter(r => r.id !== id);
          this.applyFilters();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression de la règle', error);
          if (error?.status === 400) {
            alert('Cette règle ne peut pas être supprimée car elle est utilisée dans des structures salariales.');
          } else {
            alert('Une erreur est survenue lors de la suppression de la règle.');
          }
        }
      });
    }
  }

  getCategorieLabel(categorie: CategorieRegle | undefined): string {
    if (!categorie) return '';
    const labels: { [key in CategorieRegle]: string } = {
      [CategorieRegle.BASIQUE]: 'Basique',
      [CategorieRegle.ALLOCATION]: 'Allocation',
      [CategorieRegle.BRUT]: 'Brut',
      [CategorieRegle.CHARGES_SALARIALES]: 'Charges Salariales',
      [CategorieRegle.CONTRIBUTION_SOCIALE]: 'Contribution Sociale',
      [CategorieRegle.IMPOT]: 'Impôt',
      [CategorieRegle.NET]: 'Net',
      [CategorieRegle.AUTRE_ALLOCATION]: 'Autre Allocation',
      [CategorieRegle.AUTRE_DEDUCTION]: 'Autre Déduction'
    };
    return labels[categorie] || categorie;
  }

  protected readonly Math = Math;
}
