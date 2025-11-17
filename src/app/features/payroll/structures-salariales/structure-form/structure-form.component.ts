import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { StructuresSalarialesService } from '../../../../services/services/structures-salariales.service';
import { ReglesSalarialesService } from '../../../../services/services/regles-salariales.service';
import { StructureSalarialeCreateDTO, RegleSalarialeDTO } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-structure-form',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './structure-form.component.html',
  styleUrl: './structure-form.component.css'
})
export class StructureFormComponent implements OnInit {
  structureForm: FormGroup;
  isEditMode: boolean = false;
  structureId: number | null = null;
  loading: boolean = false;
  error: string | null = null;

  reglesDisponibles: RegleSalarialeDTO[] = [];
  reglesSelectionnees: { regleId: number; sequence: number; regle?: RegleSalarialeDTO }[] = [];

  constructor(
    private fb: FormBuilder,
    private structuresService: StructuresSalarialesService,
    private reglesService: ReglesSalarialesService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.structureForm = this.fb.group({
      code: ['', [Validators.required, Validators.maxLength(50)]],
      nom: ['', [Validators.required, Validators.maxLength(100)]],
      description: [''],
      estParDefaut: [false],
      active: [true]
    });
  }

  ngOnInit(): void {
    this.loadReglesActives();
    
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.structureId = +params['id'];
        this.loadStructure(this.structureId);
      }
    });
  }

  loadReglesActives(): void {
    this.reglesService.getAllReglesActives().subscribe({
      next: (regles) => {
        this.reglesDisponibles = regles;
      },
      error: (error) => {
        console.error('Erreur chargement règles', error);
      }
    });
  }

  loadStructure(id: number): void {
    this.loading = true;
    this.structuresService.getStructureById(id).subscribe({
      next: (structure) => {
        this.structureForm.patchValue({
          code: structure.code,
          nom: structure.nom,
          description: structure.description,
          estParDefaut: structure.estParDefaut,
          active: structure.active
        });

        if (structure.regles) {
          this.reglesSelectionnees = structure.regles
            .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
            .map(sr => ({
              regleId: sr.regle?.id || 0,
              sequence: sr.sequence || 0,
              regle: sr.regle
            }));
        }

        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement structure', error);
        this.error = 'Impossible de charger la structure.';
        this.loading = false;
      }
    });
  }

  ajouterRegle(regleId: number): void {
    const regle = this.reglesDisponibles.find(r => r.id === regleId);
    if (!regle) return;

    const maxSequence = this.reglesSelectionnees.length > 0 
      ? Math.max(...this.reglesSelectionnees.map(r => r.sequence)) 
      : 0;

    this.reglesSelectionnees.push({
      regleId: regle.id!,
      sequence: maxSequence + 1,
      regle: regle
    });
  }

  retirerRegle(index: number): void {
    this.reglesSelectionnees.splice(index, 1);
    this.reglesSelectionnees.forEach((r, i) => r.sequence = i + 1);
  }

  monterRegle(index: number): void {
    if (index === 0) return;
    const temp = this.reglesSelectionnees[index];
    this.reglesSelectionnees[index] = this.reglesSelectionnees[index - 1];
    this.reglesSelectionnees[index - 1] = temp;
    this.reglesSelectionnees.forEach((r, i) => r.sequence = i + 1);
  }

  descendreRegle(index: number): void {
    if (index === this.reglesSelectionnees.length - 1) return;
    const temp = this.reglesSelectionnees[index];
    this.reglesSelectionnees[index] = this.reglesSelectionnees[index + 1];
    this.reglesSelectionnees[index + 1] = temp;
    this.reglesSelectionnees.forEach((r, i) => r.sequence = i + 1);
  }

  onSubmit(): void {
    if (this.structureForm.invalid) {
      this.structureForm.markAllAsTouched();
      return;
    }

    if (this.reglesSelectionnees.length === 0) {
      alert('Veuillez ajouter au moins une règle à la structure.');
      return;
    }

    this.loading = true;
    this.error = null;

    const structureData: StructureSalarialeCreateDTO = {
      ...this.structureForm.value,
      reglesIds: this.reglesSelectionnees.map(r => r.regleId)
    };

    const request = this.isEditMode && this.structureId
      ? this.structuresService.updateStructure(this.structureId, structureData)
      : this.structuresService.createStructure(structureData);

    request.subscribe({
      next: () => {
        this.router.navigate(['/admin/payroll/structures/list']);
      },
      error: (error) => {
        console.error('Erreur', error);
        this.error = `Erreur lors de ${this.isEditMode ? 'la mise à jour' : 'la création'} de la structure.`;
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/payroll/structures/list']);
  }

  getRegleNonSelectionnees(): RegleSalarialeDTO[] {
    const selectedIds = this.reglesSelectionnees.map(r => r.regleId);
    return this.reglesDisponibles.filter(r => !selectedIds.includes(r.id!));
  }
}
