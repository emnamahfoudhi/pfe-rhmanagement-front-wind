import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { CongesService } from '../../../services/services/conges.service';
import { SoldesDeCongesService } from '../../../services/services/soldes-de-conges.service';
import { EmployeeService } from '../../../services/services/employee.service';
import { PolitiquesDeCongesService } from '../../../services/services/politiques-de-conges.service';
import {
  LeaveDto,
  LeaveBalanceDto,
  EmployeeDto,
  LeavePolicyDto,
} from '../../../services/models';
import { LeaveCreateDto } from '../../../services/models/leave-create-dto';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../../services/api-configuration';
import { DocumentManagementService } from '../../../services/services/document-management.service';
import { DocumentShortDto } from '../../../services/models/document-short-dto';

@Component({
  selector: 'app-leave-form',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './leave-form.component.html',
})
export class LeaveFormComponent implements OnInit {
  leaveForm: FormGroup;
  isEditMode = false;
  leaveId?: number;
  employeeId?: number;

  employees: EmployeeDto[] = [];
  leaveBalances: LeaveBalanceDto[] = [];
  selectedEmployeeBalances: LeaveBalanceDto[] = [];
  leavePolicies: LeavePolicyDto[] = [];

  loading = false;
  submitting = false;
  error: string | null = null;
  successMessage: string | null = null;

  // Propriétés pour l'upload de fichiers
  selectedFiles: File[] = [];
  documentType = 'LEAVE_DOCUMENT';
  documentName = '';
  uploadingFiles = false;
  showUploadForm = false;

  leaveTypes = [
    { value: 'ANNUAL_LEAVE', label: 'Congés payés' },
    { value: 'SICK_LEAVE', label: 'Maladie (justifiée)' },
    { value: 'UNJUSTIFIED_ABSENCE', label: '⚠️ Absence non justifiée' },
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
    const balance = this.selectedEmployeeBalances.find(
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
    private route: ActivatedRoute,
    private router: Router,
    private congesService: CongesService,
    private soldesService: SoldesDeCongesService,
    private employeeService: EmployeeService,
    private policiesService: PolitiquesDeCongesService,
    private documentService: DocumentManagementService,
    private http: HttpClient,
    private apiConfig: ApiConfiguration
  ) {
    this.leaveForm = this.createLeaveForm();
  }

  ngOnInit(): void {
    this.loading = true;

    // Charger les politiques de congés
    const currentYear = new Date().getFullYear();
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

    // Déterminer si nous sommes en mode édition
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.isEditMode = true;
        this.leaveId = +id;
        this.loadLeaveData(+id);
      } else {
        this.loadFormData();
      }
    });

    // Surveiller les changements d'employé pour mettre à jour les soldes
    this.leaveForm.get('employeeId')?.valueChanges.subscribe((employeeId) => {
      if (employeeId) {
        this.employeeId = +employeeId;
        this.updateEmployeeBalances(+employeeId);
      } else {
        this.selectedEmployeeBalances = [];
      }
    });

    // Calculer la durée quand les dates changent
    this.leaveForm
      .get('startDate')
      ?.valueChanges.subscribe(() => this.calculateDuration());
    this.leaveForm
      .get('endDate')
      ?.valueChanges.subscribe(() => this.calculateDuration());
    this.leaveForm
      .get('halfDay')
      ?.valueChanges.subscribe(() => this.calculateDuration());
  }

  createLeaveForm(): FormGroup {
    const currentYear = new Date().getFullYear();
    return this.fb.group({
      employeeId: ['', Validators.required],
      leaveType: ['ANNUAL_LEAVE', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      halfDay: [false],
      reason: [''],
    });
  }

  loadFormData(): void {
    this.loading = true;

    // Récupération des employés actifs ET en congé
    // Note: On charge tous les employés puis on filtre côté client
    this.employeeService
      .searchEmployees({
        pageable: { page: 0, size: 1000 },
      })
      .subscribe({
        next: (response) => {
          // Filtrer pour inclure ACTIVE et ON_LEAVE uniquement
          this.employees = (response.content || []).filter(
            (emp) => emp.status === 'ACTIVE' || emp.status === 'ON_LEAVE'
          );
          this.loading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement des employés', error);
          this.error =
            'Impossible de charger la liste des employés. Veuillez réessayer.';
          this.loading = false;
        },
      });
  }

  loadLeaveData(leaveId: number): void {
    this.loading = true;

    forkJoin({
      leave: this.congesService.getLeaveById({ id: leaveId }),
      employees: this.employeeService
        .searchEmployees({
          pageable: { page: 0, size: 1000 },
        })
        .pipe(
          catchError((error) => {
            console.error('Erreur lors du chargement des employés', error);
            return of({ content: [] });
          })
        ),
    }).subscribe({
      next: (results) => {
        // Filtrer pour inclure ACTIVE et ON_LEAVE uniquement
        this.employees = (results.employees.content || []).filter(
          (emp) => emp.status === 'ACTIVE' || emp.status === 'ON_LEAVE'
        );

        const leave = results.leave;
        this.employeeId = leave.employee?.id;

        // Charger les soldes de congés pour cet employé
        if (this.employeeId) {
          this.updateEmployeeBalances(this.employeeId);
        }

        // Pré-remplir le formulaire
        this.leaveForm.patchValue({
          employeeId: leave.employee?.id,
          leaveType: leave.leaveType,
          startDate: this.formatDateForInput(leave.startDate),
          endDate: this.formatDateForInput(leave.endDate),
          halfDay: leave.halfDay,
          reason: leave.reason,
        });

        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des données de congé', error);
        this.error =
          'Impossible de charger les données de la demande de congé.';
        this.loading = false;
      },
    });
  }

  updateEmployeeBalances(employeeId: number): void {
    const currentYear = new Date().getFullYear();

    this.soldesService
      .getEmployeeLeaveBalancesByYear({
        employeeId: employeeId,
        year: currentYear,
      })
      .subscribe({
        next: (balances) => {
          this.selectedEmployeeBalances = balances;
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement des soldes de congés',
            error
          );
          this.selectedEmployeeBalances = [];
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
            excludeLeaveId: this.leaveId,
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

      // Calculer le nombre de jours ouvrés
      let days = 0;
      const currentDate = new Date(start);

      while (currentDate <= end) {
        const dayOfWeek = currentDate.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          // Pas de weekend
          days++;
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }

      // Ajustement pour demi-journée
      if (halfDay && days > 0) {
        days -= 0.5;
      }
    }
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
  onSubmit(): void {
    if (this.leaveForm.invalid) {
      Object.keys(this.leaveForm.controls).forEach((key) => {
        this.leaveForm.get(key)?.markAsTouched();
      });
      return;
    }

    // Validation du solde disponible (sauf pour UNJUSTIFIED_ABSENCE)
    const selectedLeaveType = this.leaveForm.get('leaveType')?.value;
    if (selectedLeaveType && selectedLeaveType !== 'UNJUSTIFIED_ABSENCE') {
      const balance = this.selectedEmployeeBalances.find(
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
    const formData = new FormData();

    // Créer l'objet leaveData au format attendu par le backend
    const leaveData = {
      employeeId: Number(formValue.employeeId),
      startDate: formValue.startDate,
      endDate: formValue.endDate,
      leaveType: formValue.leaveType,
      reason: formValue.reason,
      halfDay: formValue.halfDay || false,
      documents: [], // Initialiser avec un tableau vide
    };

    // Ajouter les données du formulaire
    formData.append(
      'leaveData',
      new Blob([JSON.stringify(leaveData)], {
        type: 'application/json',
      })
    );

    // Ajouter les fichiers
    this.selectedFiles.forEach((file, index) => {
      formData.append('files', file, file.name);
    });

    // Appel HTTP personnalisé pour créer le congé avec documents
    this.http
      .post<LeaveDto>(
        `${this.apiConfig.rootUrl}/leaves/with-documents`,
        formData
      )
      .subscribe({
        next: (response) => {
          this.successMessage = 'Demande de congé créée avec succès.';
          this.submitting = false;
          setTimeout(() => {
            this.router.navigate(['/admin/leaves']);
          }, 1500);
        },
        error: (error) => {
          console.error(
            'Erreur lors de la création de la demande de congé',
            error
          );
          this.error = 'Impossible de créer la demande de congé.';
          this.submitting = false;
        },
      });
  }

  getLeaveBalance(leaveType: string): number {
    const balance = this.selectedEmployeeBalances.find(
      (b) => b.leaveType === leaveType
    );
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

  getDocumentTypeName(type: string): string {
    const typeMap: { [key: string]: string } = {
      CV: 'CV',
      IDENTITY: "Pièce d'identité",
      DIPLOMA: 'Diplôme',
      LEAVE_DOCUMENT: 'Document de congé',
      CONTRACT: 'Contrat',
      PAYSLIP: 'Bulletin de paie',
      CERTIFICATE: 'Certificat',
      ADMINISTRATIVE: 'Document administratif',
      OTHER: 'Autre',
    };
    return typeMap[type] || type;
  }
}
