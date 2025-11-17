import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ReglesSalarialesService } from '../../../../services/services/regles-salariales.service';
import { RegleSalarialeDTO, CategorieRegle } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-regle-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './regle-detail.component.html',
  styleUrl: './regle-detail.component.css'
})
export class RegleDetailComponent implements OnInit {
  regle: RegleSalarialeDTO | null = null;
  loading: boolean = true;
  error: string | null = null;

  categorieLabels: { [key: string]: string } = {
    'BASIQUE': 'Basique',
    'ALLOCATION': 'Allocation',
    'AUTRE_ALLOCATION': 'Autre allocation',
    'CHARGES_SALARIALES': 'Charges salariales',
    'CHARGES_PATRONALES': 'Charges patronales',
    'CONTRIBUTION_SOCIALE': 'Contribution sociale',
    'IMPOT': 'Impôt',
    'BRUT': 'Brut',
    'NET': 'Net',
    'AUTRE_CUMUL': 'Autre cumul'
  };

  constructor(
    private reglesService: ReglesSalarialesService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const id = +params['id'];
      if (id) {
        this.loadRegle(id);
      }
    });
  }

  loadRegle(id: number): void {
    this.loading = true;
    this.error = null;

    this.reglesService.getRegleById(id).subscribe({
      next: (regle) => {
        this.regle = regle;
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement règle', error);
        this.error = 'Impossible de charger la règle. Veuillez réessayer.';
        this.loading = false;
      }
    });
  }

  deleteRegle(): void {
    if (!this.regle?.id) return;

    if (confirm(`Supprimer la règle "${this.regle.nom}" ? Cette action est irréversible.`)) {
      this.reglesService.deleteRegle(this.regle.id).subscribe({
        next: () => {
          this.router.navigate(['/admin/payroll/regles/list']);
        },
        error: (error) => {
          console.error('Erreur suppression', error);
          alert('Erreur lors de la suppression de la règle.');
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/payroll/regles/list']);
  }

  editRegle(): void {
    if (this.regle?.id) {
      this.router.navigate(['/admin/payroll/regles/edit', this.regle.id]);
    }
  }

  getCategorieClass(categorie: CategorieRegle | undefined): string {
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

  getCategorieLabel(categorie: CategorieRegle | undefined): string {
    if (!categorie) return '';
    return this.categorieLabels[categorie] || categorie;
  }
}
