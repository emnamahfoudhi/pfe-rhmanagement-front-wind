import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TokenService } from '../../../../services/token.service';
import { BulletinsService } from '../../../../services/services/bulletins.service';
import { BulletinDTO, StatutBulletin } from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-payment-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payment-history.component.html',
  styleUrl: './payment-history.component.css'
})
export class PaymentHistoryComponent implements OnInit {
  bulletins: BulletinDTO[] = [];
  filteredBulletins: BulletinDTO[] = [];
  
  // Filtres
  filterAnnee: number | null = null;
  filterMode: string | null = null;
  
  // État
  loading: boolean = true;
  error: string | null = null;
  
  // Options
  annees: number[] = [];
  modes = ['VIREMENT', 'CHEQUE', 'ESPECES'];
  
  moisLabels: { [key: number]: string } = {
    1: 'Janvier', 2: 'Février', 3: 'Mars', 4: 'Avril',
    5: 'Mai', 6: 'Juin', 7: 'Juillet', 8: 'Août',
    9: 'Septembre', 10: 'Octobre', 11: 'Novembre', 12: 'Décembre'
  };
  
  modeIcons: { [key: string]: string } = {
    'VIREMENT': '💳',
    'CHEQUE': '📝',
    'ESPECES': '💵'
  };
  
  // Statistiques
  totalPaye: number = 0;
  nombrePaiements: number = 0;

  constructor(
    private tokenService: TokenService,
    private bulletinsService: BulletinsService
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear; i >= currentYear - 5; i--) {
      this.annees.push(i);
    }
  }

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    const employeeId = this.tokenService.getEmployeeId();
    
    if (!employeeId) {
      this.error = 'Impossible de récupérer vos informations.';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;

    // Charger UNIQUEMENT les bulletins CONFIRMÉS (payés)
    this.bulletinsService.getBulletinsByEmployee(employeeId, {
      page: 0,
      size: 200,
      sort: ['annee,desc', 'mois,desc']
    }).subscribe({
      next: (response) => {
        const allBulletins = response.content || [];
        // Filtrer pour n'avoir que les bulletins confirmés/payés
        this.bulletins = allBulletins.filter(b => b.statut === StatutBulletin.CONFIRME);
        this.filteredBulletins = [...this.bulletins];
        this.calculateStats();
        this.loading = false;
        this.applyFilters();
      },
      error: (error) => {
        console.error('Erreur chargement historique', error);
        this.error = 'Impossible de charger votre historique de paiements.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredBulletins = this.bulletins.filter(bulletin => {
      const matchesAnnee = this.filterAnnee === null || bulletin.annee === this.filterAnnee;
      const matchesMode = !this.filterMode || this.getModePaiement(bulletin) === this.filterMode;
      return matchesAnnee && matchesMode;
    });
    this.calculateStats();
  }

  resetFilters(): void {
    this.filterAnnee = null;
    this.filterMode = null;
    this.applyFilters();
  }

  calculateStats(): void {
    this.nombrePaiements = this.filteredBulletins.length;
    this.totalPaye = this.filteredBulletins.reduce((sum, b) => sum + (b.salaireNet || 0), 0);
  }

  getModePaiement(bulletin: BulletinDTO): string {
    // Le mode est dans le contrat lié au bulletin
    // Pour l'instant, on retourne une valeur par défaut
    // TODO: Récupérer depuis l'API si nécessaire
    return 'VIREMENT'; // Par défaut
  }

  getModeIcon(mode: string): string {
    return this.modeIcons[mode] || '💰';
  }

  getMoisLabel(mois: number | undefined): string {
    if (!mois) return '';
    return this.moisLabels[mois] || mois.toString();
  }

  telechargerPDF(bulletin: BulletinDTO): void {
    if (!bulletin.id) return;

    this.bulletinsService.telechargerBulletinPDF(bulletin.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bulletin_${bulletin.reference}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Erreur téléchargement PDF', error);
        alert('Erreur lors du téléchargement du PDF.');
      }
    });
  }
}
