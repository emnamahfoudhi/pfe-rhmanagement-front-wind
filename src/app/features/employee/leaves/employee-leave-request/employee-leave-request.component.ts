import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  LeaveBalanceDto,
  LeaveCreateDto,
  UserDto,
  LeavePolicyDto,
} from '../../../../services/models';
import {
  AuthenticationService,
  CongesService,
  SoldesDeCongesService,
  PolitiquesDeCongesService,
} from '../../../../services/services';
import { ApiConfiguration } from '../../../../services/api-configuration';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-employee-leave-request',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './employee-leave-request.component.html',
  styleUrls: ['./employee-leave-request.component.css'],
})
export class EmployeeLeaveRequestComponent implements OnInit {
  leaveForm: FormGroup;
  currentUser: UserDto | null = null;
  employeeId: number | null = null;
  leaveBalances: LeaveBalanceDto[] = [];
  leavePolicies: LeavePolicyDto[] = [];

  loading = false;
  submitting = false;
  error: string | null = null;
  successMessage: string | null = null;

  // Propriétés pour l'upload de fichiers
  selectedFiles: File[] = [];
  uploadingFiles = false;

  leaveTypes = [
    { value: 'ANNUAL_LEAVE', label: 'Congés payés' },
    { value: 'SICK_LEAVE', label: 'Maladie (justifiée)' },
    { value: 'MATERNITY_LEAVE', label: 'Maternité' },
    { value: 'PATERNITY_LEAVE', label: 'Paternité' },
    { value: 'UNPAID_LEAVE', label: 'Sans solde' },
    { value: 'BEREAVEMENT_LEAVE', label: 'Décès' },
    { value: 'MARRIAGE_LEAVE', label: 'Mariage' },
    { value: 'TRAINING_LEAVE', label: 'Formation' },
    { value: 'SABBATICAL_LEAVE', label: 'Sabbatique' },
    { value: 'OTHER', label: 'Autre' },
  ];

  // Propriété calculée pour le type de congé sélectionné
  get selectedLeaveTypeInfo() {
    const selectedType = this.leaveForm.get('leaveType')?.value;
    if (!selectedType) return null;

    const policy = this.leavePolicies.find((p) => p.leaveType === selectedType);
    const balance = this.leaveBalances.find(
      (b) => b.leaveType === selectedType
    );

    return {
      policy: policy,
      balance: balance?.currentBalance || 0,
      isPaid: policy?.isPaid || false,
      requiresDocument: policy?.requiresDocumentation || false,
    };
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private congesService: CongesService,
    private authService: AuthenticationService,
    private soldesService: SoldesDeCongesService,
    private policiesService: PolitiquesDeCongesService,
    private http: HttpClient,
    private apiConfig: ApiConfiguration
  ) {
    this.leaveForm = this.createLeaveForm();
  }

  ngOnInit(): void {
    this.loadCurrentUser();
  }

  createLeaveForm(): FormGroup {
    return this.fb.group({
      leaveType: ['ANNUAL_LEAVE', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      halfDay: [false],
      reason: ['', Validators.required],
    });
  }

  loadCurrentUser(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        if (user && user.employeeId) {
          this.employeeId = user.employeeId;
          this.loadLeaveBalances();
        } else {
          this.error = 'Aucun employé associé à votre compte';
        }
      },
      error: (err) => {
        console.error("Erreur lors du chargement de l'utilisateur", err);
        this.error = 'Impossible de charger vos informations';
      },
    });
  }

  loadLeaveBalances(): void {
    if (!this.employeeId) return;

    const currentYear = new Date().getFullYear();

    this.soldesService
      .getEmployeeLeaveBalancesByYear({
        employeeId: this.employeeId,
        year: currentYear,
      })
      .subscribe({
        next: (balances) => {
          this.leaveBalances = balances;
        },
        error: (err) => {
          console.error('Erreur lors du chargement des soldes', err);
        },
      });

    // Charger aussi les politiques de congés
    this.policiesService
      .getLeavePoliciesByYear({ year: currentYear })
      .subscribe({
        next: (policies) => {
          this.leavePolicies = policies;
        },
        error: (err) => {
          console.error('Erreur lors du chargement des politiques', err);
        },
      });
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      this.selectedFiles = Array.from(input.files);
    }
  }

  removeFile(index: number): void {
    this.selectedFiles.splice(index, 1);
  }

  uploadDocuments(leaveId: number): void {
    if (this.selectedFiles.length === 0) {
      return;
    }

    this.uploadingFiles = true;
    const uploadObservables = [];

    for (const file of this.selectedFiles) {
      const formData = new FormData();
      formData.append('file', file);

      uploadObservables.push(
        this.http
          .post(
            `${
              this.apiConfig.rootUrl
            }/documents/leaves/${leaveId}?type=LEAVE_DOCUMENT&name=${encodeURIComponent(
              file.name
            )}`,
            formData
          )
          .pipe(
            catchError((err) => {
              console.error("Erreur lors de l'upload du document", err);
              return of(null);
            })
          )
      );
    }

    forkJoin(uploadObservables).subscribe({
      next: () => {
        this.uploadingFiles = false;
      },
      error: (err) => {
        console.error("Erreur lors de l'upload des documents", err);
        this.uploadingFiles = false;
      },
    });
  }

  onSubmit(): void {
    if (this.leaveForm.invalid || !this.employeeId) {
      Object.keys(this.leaveForm.controls).forEach((key) => {
        this.leaveForm.get(key)?.markAsTouched();
      });
      return;
    }

    // Validation du solde disponible (tous les types doivent avoir un solde > 0 pour l'employé)
    const selectedLeaveType = this.leaveForm.get('leaveType')?.value;
    if (selectedLeaveType) {
      const balance = this.leaveBalances.find(
        (b) => b.leaveType === selectedLeaveType
      );
      const currentBalance = balance?.currentBalance || 0;

      if (currentBalance <= 0) {
        this.error = `Solde insuffisant pour ce type de congé. Solde disponible : ${currentBalance} jour(s).`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    this.submitting = true;
    this.error = null;
    this.successMessage = null;

    const formValue = this.leaveForm.value;
    const leaveData: LeaveCreateDto = {
      employeeId: this.employeeId,
      startDate: formValue.startDate,
      endDate: formValue.endDate,
      halfDay: formValue.halfDay,
      leaveType: formValue.leaveType,
      reason: formValue.reason,
    };

    this.congesService.createLeave({ body: leaveData }).subscribe({
      next: (leave) => {
        // Upload des documents si la création du congé réussit
        if (leave.id && this.selectedFiles.length > 0) {
          this.uploadDocuments(leave.id);
        }

        this.successMessage =
          'Votre demande de congé a été soumise avec succès';
        this.submitting = false;

        // Rediriger après un court délai
        setTimeout(() => {
          this.router.navigate(['/employee/leaves']);
        }, 2000);
      },
      error: (err) => {
        console.error('Erreur lors de la création de la demande', err);
        this.error = 'Impossible de soumettre votre demande de congé';
        this.submitting = false;
      },
    });
  }

  calculateDuration(): void {
    const startDate = this.leaveForm.get('startDate')?.value;
    const endDate = this.leaveForm.get('endDate')?.value;
    const halfDay = this.leaveForm.get('halfDay')?.value;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      // Vérifier que la date de fin est après la date de début
      if (end < start) {
        this.leaveForm.get('endDate')?.setErrors({ invalidEndDate: true });
        return;
      } else {
        this.leaveForm.get('endDate')?.setErrors(null);
      }

      // Vérifier si les dates ne se chevauchent pas avec d'autres congés
      if (this.employeeId) {
        this.congesService
          .checkOverlappingLeave({
            employeeId: this.employeeId,
            startDate: startDate,
            endDate: endDate,
          })
          .subscribe({
            next: (hasOverlap) => {
              if (hasOverlap) {
                this.leaveForm
                  .get('startDate')
                  ?.setErrors({ overlapping: true });
                this.leaveForm.get('endDate')?.setErrors({ overlapping: true });
              }
            },
          });
      }
    }
  }

  getLeaveBalance(leaveType: string): number {
    const balance = this.leaveBalances.find((b) => b.leaveType === leaveType);
    return balance ? balance.currentBalance || 0 : 0;
  }

  getLeaveTypeDetails(leaveType: string): string {
    const balance = this.getLeaveBalance(leaveType);
    const policy = this.leavePolicies.find((p) => p.leaveType === leaveType);

    let details = `${balance} jour(s) disponible(s)`;

    if (policy) {
      // ✅ Ajouter préavis minimum
      if (
        policy.minRequestNoticeDays != null &&
        policy.minRequestNoticeDays > 0
      ) {
        details += ` • 📅 Demande ${policy.minRequestNoticeDays} jour(s) à l'avance minimum`;
      } else if (policy.minRequestNoticeDays === 0) {
        details += ` • 📅 Peut être demandé immédiatement`;
      }

      // ✅ Ajouter jours consécutifs max
      if (policy.maxConsecutiveDays != null) {
        details += ` • ⏱️ Maximum ${policy.maxConsecutiveDays} jours consécutifs`;
      }

      // Payé/Non payé
      details += policy.isPaid ? ' • 💰 Payé' : ' • ❌ Non payé';

      // Document obligatoire
      if (policy.requiresDocumentation) {
        details += ' • 📄 Document justificatif obligatoire';
      }

      // Approbation automatique
      if (policy.requiresApproval === false) {
        details += " • ✅ Droit automatique (pas d'approbation)";
      }
    }

    return details;
  }

  formatDateForInput(dateString: string | undefined | null): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  }
}
