import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { PolitiquesDeCongesService } from '../../../services/services/politiques-de-conges.service';
import { LeavePolicyDto } from '../../../services/models';

@Component({
  selector: 'app-leave-policy-form',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './leave-policy-form.component.html',
  styleUrls: ['./leave-policy-form.component.css'],
})
export class LeavePolicyFormComponent implements OnInit {
  policyForm: FormGroup;
  isEditMode = false;
  policyId?: number;

  loading = false;
  submitting = false;
  error: string | null = null;

  leaveTypes = [
    { value: 'ANNUAL_LEAVE', label: 'Congés Payés' },
    { value: 'SICK_LEAVE', label: 'Maladie' },
    { value: 'MATERNITY_LEAVE', label: 'Maternité' },
    { value: 'PATERNITY_LEAVE', label: 'Paternité' },
    { value: 'UNPAID_LEAVE', label: 'Sans Solde' },
    { value: 'BEREAVEMENT_LEAVE', label: 'Décès' },
    { value: 'MARRIAGE_LEAVE', label: 'Mariage' },
    { value: 'TRAINING_LEAVE', label: 'Formation' },
    { value: 'SABBATICAL_LEAVE', label: 'Sabbatique' },
    { value: 'UNJUSTIFIED_ABSENCE', label: 'Absence Injustifiée' },
    { value: 'OTHER', label: 'Autre' },
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private policiesService: PolitiquesDeCongesService
  ) {
    this.policyForm = this.createForm();
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.isEditMode = true;
        this.policyId = +id;
        this.loadPolicy(+id);
      }
    });
  }

  createForm(): FormGroup {
    const currentYear = new Date().getFullYear();
    return this.fb.group({
      leaveType: ['ANNUAL_LEAVE', Validators.required],
      year: [
        currentYear,
        [Validators.required, Validators.min(2020), Validators.max(2050)],
      ],
      defaultDays: [25, [Validators.required, Validators.min(0)]],
      maxConsecutiveDays: [null],
      minRequestNoticeDays: [null],
      requiresApproval: [true],
      requiresDocumentation: [false],
      isPaid: [true],
      carryForwardAllowed: [false],
      maxCarryForwardDays: [null],
      description: [''],
    });
  }

  loadPolicy(id: number): void {
    this.loading = true;

    this.policiesService.getLeavePolicyById({ id }).subscribe({
      next: (policy) => {
        this.policyForm.patchValue({
          leaveType: policy.leaveType,
          year: policy.year,
          defaultDays: policy.defaultDays,
          maxConsecutiveDays: policy.maxConsecutiveDays,
          minRequestNoticeDays: policy.minRequestNoticeDays,
          requiresApproval: policy.requiresApproval,
          requiresDocumentation: policy.requiresDocumentation,
          isPaid: policy.isPaid,
          carryForwardAllowed: policy.carryForwardAllowed,
          maxCarryForwardDays: policy.maxCarryForwardDays,
          description: policy.description,
        });
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement de la politique', err);
        this.error = 'Impossible de charger la politique';
        this.loading = false;
      },
    });
  }

  onSubmit(): void {
    if (this.policyForm.invalid) {
      Object.keys(this.policyForm.controls).forEach((key) => {
        this.policyForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.submitting = true;
    this.error = null;

    const formValue = this.policyForm.value;

    if (this.isEditMode && this.policyId) {
      // Mode édition
      this.policiesService
        .updateLeavePolicy({
          id: this.policyId,
          body: formValue,
        })
        .subscribe({
          next: () => {
            this.router.navigate(['/admin/leaves/policies']);
          },
          error: (err) => {
            console.error('Erreur lors de la mise à jour', err);
            this.error = 'Impossible de mettre à jour la politique';
            this.submitting = false;
          },
        });
    } else {
      // Mode création
      this.policiesService.createLeavePolicy({ body: formValue }).subscribe({
        next: () => {
          this.router.navigate(['/admin/leaves/policies']);
        },
        error: (err) => {
          console.error('Erreur lors de la création', err);
          this.error =
            "Impossible de créer la politique. Vérifiez qu'une politique similaire n'existe pas déjà.";
          this.submitting = false;
        },
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/admin/leaves/policies']);
  }

  toggleSwitch(controlName: string): void {
    const control = this.policyForm.get(controlName);
    if (control) {
      control.setValue(!control.value);
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/leaves/policies']);
  }
}
