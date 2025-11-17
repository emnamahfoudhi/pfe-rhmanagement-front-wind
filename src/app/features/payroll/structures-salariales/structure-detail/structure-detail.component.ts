import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { StructuresSalarialesService } from '../../../../services/services/structures-salariales.service';
import { StructureSalarialeDTO } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-structure-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './structure-detail.component.html',
  styleUrl: './structure-detail.component.css'
})
export class StructureDetailComponent implements OnInit {
  structure: StructureSalarialeDTO | null = null;
  loading: boolean = true;
  error: string | null = null;

  constructor(
    private structuresService: StructuresSalarialesService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const id = +params['id'];
      if (id) {
        this.loadStructure(id);
      }
    });
  }

  loadStructure(id: number): void {
    this.loading = true;
    this.error = null;

    this.structuresService.getStructureById(id).subscribe({
      next: (structure) => {
        this.structure = structure;
        if (this.structure.regles) {
          this.structure.regles.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement structure', error);
        this.error = 'Impossible de charger la structure. Veuillez réessayer.';
        this.loading = false;
      }
    });
  }

  deleteStructure(): void {
    if (!this.structure?.id) return;

    if (confirm(`Supprimer la structure "${this.structure.nom}" ? Cette action est irréversible.`)) {
      this.structuresService.deleteStructure(this.structure.id).subscribe({
        next: () => {
          this.router.navigate(['/admin/payroll/structures/list']);
        },
        error: (error) => {
          console.error('Erreur suppression', error);
          alert('Erreur lors de la suppression de la structure.');
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/payroll/structures/list']);
  }

  editStructure(): void {
    if (this.structure?.id) {
      this.router.navigate(['/admin/payroll/structures/edit', this.structure.id]);
    }
  }

  getCategorieClass(categorie: string | undefined): string {
    switch(categorie) {
      case 'BASIQUE': return 'bg-blue-100 text-blue-800';
      case 'ALLOCATION':
      case 'AUTRE_ALLOCATION': return 'bg-green-100 text-green-800';
      case 'CHARGES_SALARIALES':
      case 'CONTRIBUTION_SOCIALE': return 'bg-orange-100 text-orange-800';
      case 'IMPOT': return 'bg-red-100 text-red-800';
      case 'BRUT':
      case 'NET': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
}
