import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReglesSalarialesService } from '../../../../services/services/regles-salariales.service';
import { RegleSalarialeCreateDTO, CategorieRegle } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-regle-form',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './regle-form.component.html',
  styleUrl: './regle-form.component.css'
})
export class RegleFormComponent implements OnInit {
  regleForm: FormGroup;
  isEditMode: boolean = false;
  regleId: number | null = null;
  loading: boolean = false;
  error: string | null = null;

  categories = Object.values(CategorieRegle);
  
  categorieLabels: { [key: string]: string } = {
    'BASIQUE': 'Basique',
    'ALLOCATION': 'Allocation',
    'AUTRE_ALLOCATION': 'Autre allocation',
    'CHARGES_SALARIALES': 'Charges salariales',
    'CONTRIBUTION_SOCIALE': 'Contribution sociale',
    'IMPOT': 'Impôt',
    'BRUT': 'Brut',
    'NET': 'Net',
    'AUTRE_CUMUL': 'Autre cumul'
  };

  constructor(
    private fb: FormBuilder,
    private reglesService: ReglesSalarialesService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.regleForm = this.fb.group({
      code: ['', [Validators.required, Validators.maxLength(50)]],
      nom: ['', [Validators.required, Validators.maxLength(100)]],
      description: [''],
      categorie: ['', Validators.required],
      formule: [''],
      taux: [null],
      montantFixe: [null],
      plafond: [null],
      estDeduction: [false],
      apparaitSurBulletin: [true],
      registreContribution: [''],
      active: [true]
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.regleId = +params['id'];
        this.loadRegle(this.regleId);
      }
    });
  }

  loadRegle(id: number): void {
    this.loading = true;
    this.reglesService.getRegleById(id).subscribe({
      next: (regle) => {
        this.regleForm.patchValue({
          code: regle.code,
          nom: regle.nom,
          description: regle.description,
          categorie: regle.categorie,
          formule: regle.formule,
          taux: regle.taux,
          montantFixe: regle.montantFixe,
          plafond: regle.plafond,
          estDeduction: regle.estDeduction,
          apparaitSurBulletin: regle.apparaitSurBulletin,
          registreContribution: regle.registreContribution,
          active: regle.active
        });
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement règle', error);
        this.error = 'Impossible de charger la règle.';
        this.loading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.regleForm.invalid) {
      this.regleForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = null;

    const regleData: RegleSalarialeCreateDTO = this.regleForm.value;

    if (this.isEditMode && this.regleId) {
      this.reglesService.updateRegle(this.regleId, regleData).subscribe({
        next: () => {
          this.router.navigate(['/admin/payroll/regles/list']);
        },
        error: (error) => {
          console.error('Erreur mise à jour', error);
          this.error = 'Erreur lors de la mise à jour de la règle.';
          this.loading = false;
        }
      });
    } else {
      this.reglesService.createRegle(regleData).subscribe({
        next: () => {
          this.router.navigate(['/admin/payroll/regles/list']);
        },
        error: (error) => {
          console.error('Erreur création', error);
          this.error = 'Erreur lors de la création de la règle.';
          this.loading = false;
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/payroll/regles/list']);
  }

  getCategorieLabel(categorie: string): string {
    return this.categorieLabels[categorie] || categorie;
  }
}
