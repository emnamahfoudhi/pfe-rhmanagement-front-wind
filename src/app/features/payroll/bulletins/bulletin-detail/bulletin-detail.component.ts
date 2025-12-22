import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { BulletinsService } from '../../../../services/services/bulletins.service';
import {
  BulletinDTO,
  LignePaieDTO,
  StatutBulletin,
  CategorieRegle,
} from '../../../../services/models/payroll-models';

@Component({
  selector: 'app-bulletin-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './bulletin-detail.component.html',
  styleUrl: './bulletin-detail.component.css',
})
export class BulletinDetailComponent implements OnInit {
  bulletin: BulletinDTO | null = null;
  loading: boolean = true;
  error: string | null = null;
  actionLoading: boolean = false;

  moisLabels: { [key: number]: string } = {
    1: 'Janvier',
    2: 'Février',
    3: 'Mars',
    4: 'Avril',
    5: 'Mai',
    6: 'Juin',
    7: 'Juillet',
    8: 'Août',
    9: 'Septembre',
    10: 'Octobre',
    11: 'Novembre',
    12: 'Décembre',
  };

  constructor(
    private bulletinsService: BulletinsService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const id = +params['id'];
      if (id) {
        this.loadBulletin(id);
      }
    });
  }

  loadBulletin(id: number): void {
    this.loading = true;
    this.error = null;

    this.bulletinsService.getBulletinById(id).subscribe({
      next: (bulletin) => {
        this.bulletin = bulletin;
        // Trier les lignes par séquence
        if (this.bulletin.lignes) {
          this.bulletin.lignes.sort(
            (a, b) => (a.sequence || 0) - (b.sequence || 0)
          );
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur chargement bulletin', error);
        this.error = 'Impossible de charger le bulletin. Veuillez réessayer.';
        this.loading = false;
      },
    });
  }

  recalculerBulletin(): void {
    if (!this.bulletin?.id || this.bulletin.statut !== 'BROUILLON') return;

    if (confirm('Recalculer le bulletin ? Les montants seront recalculés.')) {
      this.actionLoading = true;
      this.bulletinsService.recalculerBulletin(this.bulletin.id).subscribe({
        next: (updatedBulletin) => {
          this.bulletin = updatedBulletin;
          if (this.bulletin.lignes) {
            this.bulletin.lignes.sort(
              (a, b) => (a.sequence || 0) - (b.sequence || 0)
            );
          }
          this.actionLoading = false;
        },
        error: (error) => {
          console.error('Erreur recalcul', error);
          alert('Erreur lors du recalcul du bulletin.');
          this.actionLoading = false;
        },
      });
    }
  }

  confirmerBulletin(): void {
    if (!this.bulletin?.id || this.bulletin.statut !== 'BROUILLON') return;

    if (
      confirm(
        `Confirmer le bulletin ${this.bulletin.reference} ? Cette action est irréversible.`
      )
    ) {
      this.actionLoading = true;
      this.bulletinsService.confirmerBulletin(this.bulletin.id).subscribe({
        next: (updatedBulletin) => {
          this.bulletin = updatedBulletin;
          this.actionLoading = false;
          alert('Bulletin confirmé avec succès!');
        },
        error: (error) => {
          console.error('Erreur confirmation', error);
          alert('Erreur lors de la confirmation du bulletin.');
          this.actionLoading = false;
        },
      });
    }
  }

  annulerBulletin(): void {
    if (!this.bulletin?.id) return;

    if (confirm(`Annuler le bulletin ${this.bulletin.reference} ?`)) {
      this.actionLoading = true;
      this.bulletinsService.annulerBulletin(this.bulletin.id).subscribe({
        next: (updatedBulletin) => {
          this.bulletin = updatedBulletin;
          this.actionLoading = false;
          alert('Bulletin annulé.');
        },
        error: (error) => {
          console.error('Erreur annulation', error);
          alert("Erreur lors de l'annulation du bulletin.");
          this.actionLoading = false;
        },
      });
    }
  }

  deleteBulletin(): void {
    if (!this.bulletin?.id || this.bulletin.statut !== 'BROUILLON') return;

    if (
      confirm(
        `Supprimer le bulletin ${this.bulletin.reference} ? Cette action est irréversible.`
      )
    ) {
      this.bulletinsService.deleteBulletin(this.bulletin.id).subscribe({
        next: () => {
          this.router.navigate(['/admin/payroll/bulletins/list']);
        },
        error: (error) => {
          console.error('Erreur suppression', error);
          alert('Erreur lors de la suppression du bulletin.');
        },
      });
    }
  }

  telechargerPDF(): void {
    if (!this.bulletin?.id) return;

    this.bulletinsService.telechargerBulletinPDF(this.bulletin.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bulletin_${this.bulletin!.reference}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Erreur téléchargement PDF', error);
        alert('Erreur lors du téléchargement du PDF.');
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/payroll/bulletins/list']);
  }

  getStatutClass(statut: StatutBulletin | undefined): string {
    switch (statut) {
      case 'BROUILLON':
        return 'bg-yellow-100 text-yellow-800';
      case 'CONFIRME':
        return 'bg-green-100 text-green-800';
      case 'ANNULE':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getCategorieClass(categorie: CategorieRegle | undefined): string {
    switch (categorie) {
      case 'BASIQUE':
        return 'bg-blue-100 text-blue-800';
      case 'ALLOCATION':
      case 'AUTRE_ALLOCATION':
        return 'bg-green-100 text-green-800';
      case 'CHARGES_SALARIALES':
      case 'CONTRIBUTION_SOCIALE':
        return 'bg-orange-100 text-orange-800';
      case 'IMPOT':
        return 'bg-red-100 text-red-800';
      case 'BRUT':
      case 'NET':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getMoisLabel(mois: number | undefined): string {
    if (!mois) return '';
    return this.moisLabels[mois] || mois.toString();
  }

  getLignesByCategorie(categorie: string): LignePaieDTO[] {
    if (!this.bulletin?.lignes) return [];
    return this.bulletin.lignes.filter((l) => l.categorie === categorie);
  }

  /**
   * ✅ NOUVEAU: Calcule le total des déductions pour jours non payés
   */
  getTotalUnpaidDeductions(): number {
    if (!this.bulletin?.unpaidDaysDetails) return 0;
    return this.bulletin.unpaidDaysDetails.reduce((sum, detail) => {
      return sum + (detail.deductedAmount || 0);
    }, 0);
  }
}
