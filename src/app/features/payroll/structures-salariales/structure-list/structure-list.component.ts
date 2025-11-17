import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StructuresSalarialesService } from '../../../../services/services/structures-salariales.service';
import { StructureSalarialeDTO } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-structure-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './structure-list.component.html',
  styleUrl: './structure-list.component.css'
})
export class StructureListComponent implements OnInit {
  structures: StructureSalarialeDTO[] = [];
  filteredStructures: StructureSalarialeDTO[] = [];
  
  // Filtres
  searchTerm: string = '';
  filterActive: boolean | null = null;
  
  // État
  loading: boolean = true;
  error: string | null = null;
  
  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalElements: number = 0;
  totalPages: number = 0;

  constructor(private structuresService: StructuresSalarialesService) {}

  ngOnInit(): void {
    this.loadStructures();
  }

  loadStructures(): void {
    this.loading = true;
    this.error = null;

    this.structuresService.searchStructures({
      keyword: this.searchTerm || undefined,
      active: this.filterActive ?? undefined,
      page: this.currentPage,
      size: this.pageSize,
      sort: ['nom,asc']
    }).subscribe({
      next: (response) => {
        this.structures = response.content || [];
        this.filteredStructures = [...this.structures];
        this.totalElements = response.totalElements || 0;
        this.totalPages = response.totalPages || 0;
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement structures', error);
        this.error = 'Impossible de charger les structures salariales.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.currentPage = 0;
    this.loadStructures();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterActive = null;
    this.applyFilters();
  }

  toggleActive(structure: StructureSalarialeDTO): void {
    if (!structure.id) return;

    // Temporaire: utiliser getStructureById puis updateStructure
    alert('Fonctionnalité toggle à implémenter via update');
    // TODO: Implémenter avec getStructureById + updateStructure
  }

  deleteStructure(structure: StructureSalarialeDTO): void {
    if (!structure.id) return;

    if (confirm(`Supprimer la structure "${structure.nom}" ? Cette action est irréversible.`)) {
      this.structuresService.deleteStructure(structure.id).subscribe({
        next: () => {
          this.loadStructures();
        },
        error: (error) => {
          console.error('Erreur suppression', error);
          alert('Erreur lors de la suppression de la structure.');
        }
      });
    }
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.loadStructures();
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i);
  }
}
