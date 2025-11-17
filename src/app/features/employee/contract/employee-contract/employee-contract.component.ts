import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  ContractDto,
  DocumentShortDto,
  UserDto,
} from '../../../../services/models';
import {
  AuthenticationService,
  ContratsService,
  DocumentManagementService,
} from '../../../../services/services';

@Component({
  selector: 'app-employee-contract',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './employee-contract.component.html',
  styleUrl: './employee-contract.component.css',
})
export class EmployeeContractComponent implements OnInit {
  currentUser: UserDto | null = null;
  activeContract: ContractDto | null = null;
  contractDocuments: DocumentShortDto[] = [];

  loading = true;
  error: string | null = null;
  successMessage: string | null = null;

  constructor(
    private authService: AuthenticationService,
    private contratsService: ContratsService,
    private documentService: DocumentManagementService
  ) {}

  ngOnInit(): void {
    this.loadCurrentUserAndContract();
  }

  loadCurrentUserAndContract(): void {
    this.loading = true;
    this.error = null;

    this.authService
      .getCurrentUser()
      .pipe(
        catchError((err) => {
          console.error("Erreur lors du chargement de l'utilisateur", err);
          this.error = 'Impossible de charger les informations utilisateur';
          return of(null);
        })
      )
      .subscribe((user) => {
        this.currentUser = user;

        if (user && user.employeeId) {
          this.loadActiveContract(user.employeeId);
        } else {
          this.error = 'Aucun employé associé à votre compte';
          this.loading = false;
        }
      });
  }

  loadActiveContract(employeeId: number): void {
    this.contratsService
      .getActiveEmployeeContract({ employeeId })
      .pipe(
        catchError((err) => {
          console.error('Erreur lors du chargement du contrat', err);
          this.error = 'Impossible de charger votre contrat';
          return of(null);
        })
      )
      .subscribe((contract) => {
        this.activeContract = contract;

        if (contract && contract.id) {
          this.loadContractDocuments(contract.id);
        } else {
          this.loading = false;
          this.error = 'Aucun contrat actif trouvé';
        }
      });
  }

  loadContractDocuments(contractId: number): void {
    this.documentService
      .getContractDocuments({ contractId })
      .pipe(
        catchError((err) => {
          console.error('Erreur lors du chargement des documents', err);
          return of([]);
        })
      )
      .subscribe((documents) => {
        this.contractDocuments = documents;
        this.loading = false;
      });
  }

  generateContractDocument(): void {
    if (!this.activeContract?.id) return;

    this.contratsService
      .generateContractDocument({ id: this.activeContract.id })
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `contrat-${this.activeContract?.id}.docx`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          a.remove();
          this.successMessage = 'Document généré avec succès';
          setTimeout(() => (this.successMessage = null), 3000);
        },
        error: (err) => {
          console.error('Erreur lors de la génération du document', err);
          this.error = 'Impossible de générer le document';
          setTimeout(() => (this.error = null), 3000);
        },
      });
  }

  downloadDocument(documentId: number): void {
    this.documentService.getDocumentContent({ id: documentId }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const doc = this.contractDocuments.find((d) => d.id === documentId);
        a.href = url;
        a.download = doc?.name || `document-${documentId}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      },
      error: (err) => {
        console.error('Erreur lors du téléchargement du document', err);
        this.error = 'Impossible de télécharger le document';
        setTimeout(() => (this.error = null), 3000);
      },
    });
  }

  formatDate(dateString: string | undefined | null): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  }

  getContractTypeName(type: string): string {
    const typeMap: { [key: string]: string } = {
      CDI: 'CDI',
      CDD: 'CDD',
      STAGE: 'Stage',
      INTERIM: 'Intérim',
      FREELANCE: 'Freelance',
      APPRENTICESHIP: 'Apprentissage',
      PART_TIME: 'Temps partiel',
    };
    return typeMap[type] || type;
  }

  getContractStatusName(status: string): string {
    const statusMap: { [key: string]: string } = {
      DRAFT: 'Brouillon',
      PENDING: 'En attente',
      ACTIVE: 'Actif',
      EXPIRED: 'Expiré',
      TERMINATED: 'Résilié',
      RENEWED: 'Renouvelé',
    };
    return statusMap[status] || status;
  }

  getDocumentTypeName(type: string): string {
    const typeMap: { [key: string]: string } = {
      CV: 'CV',
      IDENTITY: "Pièce d'identité",
      DIPLOMA: 'Diplôme',
      CONTRACT: 'Contrat',
      PAYSLIP: 'Bulletin de paie',
      CERTIFICATE: 'Certificat',
      ADMINISTRATIVE: 'Document administratif',
      OTHER: 'Autre',
    };
    return typeMap[type] || type;
  }
}
