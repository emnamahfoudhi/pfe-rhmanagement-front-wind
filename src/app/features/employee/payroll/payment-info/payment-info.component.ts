import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TokenService } from '../../../../services/token.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';

interface ContractPaymentInfo {
  contractId: number;
  modePaiement: 'VIREMENT' | 'CHEQUE' | 'ESPECES';
  banque?: string;
  agence?: string;
  // RIB masqué pour sécurité
  ribMasque?: string;
}

@Component({
  selector: 'app-payment-info',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-info.component.html',
  styleUrl: './payment-info.component.css'
})
export class PaymentInfoComponent implements OnInit {
  paymentInfo: ContractPaymentInfo | null = null;
  loading: boolean = true;
  error: string | null = null;

  modeIcons: { [key: string]: string } = {
    'VIREMENT': '💳',
    'CHEQUE': '📝',
    'ESPECES': '💵'
  };

  modeLabels: { [key: string]: string } = {
    'VIREMENT': 'Virement bancaire',
    'CHEQUE': 'Chèque',
    'ESPECES': 'Espèces'
  };

  constructor(
    private tokenService: TokenService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadPaymentInfo();
  }

  loadPaymentInfo(): void {
    const employeeId = this.tokenService.getEmployeeId();
    
    if (!employeeId) {
      this.error = 'Impossible de récupérer vos informations.';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;

    // Appel API pour récupérer les informations de paiement
    this.http.get<ContractPaymentInfo>(
      `${environment.apiUrl}/api/v1/employees/${employeeId}/payment-info`
    ).subscribe({
      next: (data) => {
        this.paymentInfo = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement info paiement', error);
        this.error = 'Impossible de charger vos informations de paiement.';
        this.loading = false;
      }
    });
  }

  getModeIcon(): string {
    return this.paymentInfo ? this.modeIcons[this.paymentInfo.modePaiement] || '💰' : '💰';
  }

  getModeLabel(): string {
    return this.paymentInfo ? this.modeLabels[this.paymentInfo.modePaiement] || 'Non défini' : 'Non défini';
  }
}
