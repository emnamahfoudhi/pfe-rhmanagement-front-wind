import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CongesService } from '../../../services/services/conges.service';
import { DocumentManagementService } from '../../../services/services/document-management.service';
import { LeaveDto } from '../../../services/models/leave-dto';
import { DocumentShortDto } from '../../../services/models/document-short-dto';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-leave-details',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './leave-details.component.html',
})
export class LeaveDetailsComponent implements OnInit {
  leave?: LeaveDto;
  documents: DocumentShortDto[] = [];
  loading = true;
  error: string | null = null;

  // Upload document
  showUploadForm = false;
  selectedFile: File | null = null;
  documentType = 'LEAVE_DOCUMENT';
  documentName = '';
  uploadingDocument = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private congesService: CongesService,
    private documentService: DocumentManagementService
  ) {}

  ngOnInit(): void {
    const leaveId = this.route.snapshot.paramMap.get('id');

    if (leaveId) {
      this.loadLeaveData(+leaveId);
    } else {
      this.error = 'Identifiant de congé non fourni';
      this.loading = false;
    }
  }

  loadLeaveData(leaveId: number): void {
    this.loading = true;
    this.error = null;

    forkJoin({
      leave: this.congesService.getLeaveById({ id: leaveId }).pipe(
        catchError((err) => {
          console.error('Erreur lors du chargement du congé', err);
          this.error = 'Impossible de charger les détails de la demande de congé';
          return of(null);
        })
      ),
      documents: this.documentService.getLeaveDocuments({ leaveId }).pipe(
        catchError((err) => {
          console.error('Erreur lors du chargement des documents', err);
          return of([]);
        })
      ),
    }).subscribe((results) => {
      this.leave = results.leave || undefined;
      this.documents = results.documents;
      this.loading = false;
    });
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      this.selectedFile = input.files[0];
      if (!this.documentName) {
        this.documentName = this.selectedFile.name;
      }
    }
  }

  uploadDocument(): void {
    if (!this.selectedFile || !this.leave?.id) {
      return;
    }

    this.uploadingDocument = true;

    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.documentService
      .uploadLeaveDocument({
        leaveId: this.leave.id,
        type: this.documentType as any,
        name: this.documentName,
        body: formData,
      })
      .subscribe({
        next: () => {
          this.uploadingDocument = false;
          this.selectedFile = null;
          this.documentName = '';
          this.showUploadForm = false;
          this.loadLeaveData(this.leave!.id!);
        },
        error: (err) => {
          console.error("Erreur lors de l'upload du document", err);
          this.error = 'Impossible de télécharger le document';
          this.uploadingDocument = false;
        },
      });
  }

  downloadDocument(documentId: number): void {
    this.documentService.getDocumentContent({ id: documentId }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const doc = this.documents.find((d) => d.id === documentId);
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
      },
    });
  }

  deleteDocument(documentId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
      this.documentService.deleteDocument({ id: documentId }).subscribe({
        next: () => {
          this.loadLeaveData(this.leave!.id!);
        },
        error: (err) => {
          console.error('Erreur lors de la suppression du document', err);
          this.error = 'Impossible de supprimer le document';
        },
      });
    }
  }

  approveLeave(): void {
    if (!this.leave?.id) return;

    this.congesService.updateLeaveStatus({
      id: this.leave.id,
      body: {
        status: 'APPROVED'
      }
    }).subscribe({
      next: (leave) => {
        this.leave = leave;
      },
      error: (error) => {
        console.error('Erreur lors de l\'approbation du congé', error);
        this.error = 'Impossible d\'approuver la demande de congé';
      }
    });
  }

  rejectLeave(): void {
    if (!this.leave?.id) return;

    const reason = prompt('Motif du refus :');
    if (reason === null) return;

    this.congesService.updateLeaveStatus({
      id: this.leave.id,
      body: {
        status: 'REJECTED',
        rejectionReason: reason
      }
    }).subscribe({
      next: (leave) => {
        this.leave = leave;
      },
      error: (error) => {
        console.error('Erreur lors du refus du congé', error);
        this.error = 'Impossible de refuser la demande de congé';
      }
    });
  }

  cancelLeave(): void {
    if (!this.leave?.id) return;

    if (confirm('Êtes-vous sûr de vouloir annuler cette demande de congé ?')) {
      this.congesService.cancelLeave({ id: this.leave.id })
        .subscribe({
          next: (leave) => {
            this.leave = leave;
          },
          error: (error) => {
            console.error('Erreur lors de l\'annulation du congé', error);
            this.error = 'Impossible d\'annuler la demande de congé';
          }
        });
    }
  }

  formatDate(dateString: string | undefined | null): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  }

  getLeaveTypeName(type: string | undefined | null): string {
    if (!type) return '-';

    const typeMap: { [key: string]: string } = {
      'ANNUAL_LEAVE': 'Congés payés',
      'SICK_LEAVE': 'Maladie',
      'MATERNITY_LEAVE': 'Maternité',
      'PATERNITY_LEAVE': 'Paternité',
      'UNPAID_LEAVE': 'Sans solde',
      'BEREAVEMENT_LEAVE': 'Décès',
      'MARRIAGE_LEAVE': 'Mariage',
      'TRAINING_LEAVE': 'Formation',
      'SABBATICAL_LEAVE': 'Sabbatique',
      'OTHER': 'Autre'
    };
    return typeMap[type] || type;
  }

  getStatusName(status: string | undefined | null): string {
    if (!status) return '-';

    const statusMap: { [key: string]: string } = {
      'PENDING': 'En attente',
      'APPROVED': 'Approuvé',
      'REJECTED': 'Refusé',
      'CANCELLED': 'Annulé',
      'IN_PROGRESS': 'En cours',
      'COMPLETED': 'Terminé'
    };
    return statusMap[status] || status;
  }

  getStatusClass(status: string | undefined | null): string {
    if (!status) return '';

    const statusMap: { [key: string]: string } = {
      'PENDING': 'bg-yellow-100 text-yellow-800',
      'APPROVED': 'bg-green-100 text-green-800',
      'REJECTED': 'bg-red-100 text-red-800',
      'CANCELLED': 'bg-gray-100 text-gray-800',
      'IN_PROGRESS': 'bg-blue-100 text-blue-800',
      'COMPLETED': 'bg-purple-100 text-purple-800'
    };
    return statusMap[status] || '';
  }

  getDocumentTypeName(type: string | undefined | null): string {
    if (!type) return 'Inconnu';

    const typeMap: { [key: string]: string } = {
      'CV': 'CV',
      'IDENTITY': "Pièce d'identité",
      'DIPLOMA': 'Diplôme',
      'LEAVE_DOCUMENT': 'Document de congé',
      'CONTRACT': 'Contrat',
      'PAYSLIP': 'Bulletin de paie',
      'CERTIFICATE': 'Certificat',
      'ADMINISTRATIVE': 'Document administratif',
      'OTHER': 'Autre'
    };
    return typeMap[type] || type;
  }
}
