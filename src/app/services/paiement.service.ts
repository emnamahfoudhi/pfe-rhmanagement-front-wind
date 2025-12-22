import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from './api-configuration';

export interface PaiementInfoDTO {
  bulletinId: number;
  bulletinReference: string;
  employeeId: number;
  employeeFullName: string;
  employeeCIN?: string;
  modePaiement: 'VIREMENT' | 'CHEQUE' | 'ESPECES';
  montant: number;
  datePaiement?: string;
  rib?: string;
  banque?: string;
  agence?: string;
  numeroCheque?: string;
  statutCheque?: string;
  dateEmissionCheque?: string;
  numeroRecu?: string;
  recuSigne?: boolean;
  signatureEmploye?: string;
  paye: boolean;
  observations?: string;
}

export interface VirementDTO {
  rib: string;
  nomBeneficiaire: string;
  prenomBeneficiaire: string;
  montant: number;
  libelle: string;
  reference: string;
  dateExecution?: string;
  banque?: string;
  agence?: string;
  employeeId: number;
  employeeCIN?: string;
  bulletinId: number;
}

@Injectable({
  providedIn: 'root',
})
export class PaiementService {
  private apiUrl: string;

  constructor(private http: HttpClient, private apiConfig: ApiConfiguration) {
    // ✅ FIX: Retirer /api car rootUrl contient déjà /api/v1
    this.apiUrl = `${this.apiConfig.rootUrl}/paiements`;
  }

  /**
   * Récupérer les informations de paiement d'un bulletin
   */
  getPaiementInfo(bulletinId: number): Observable<PaiementInfoDTO> {
    return this.http.get<PaiementInfoDTO>(`${this.apiUrl}/${bulletinId}`);
  }

  /**
   * Liste des bulletins à payer groupés par mode de paiement
   */
  getBulletinsParMode(
    mois: number,
    annee: number
  ): Observable<{ [key: string]: PaiementInfoDTO[] }> {
    const params = new HttpParams()
      .set('mois', mois.toString())
      .set('annee', annee.toString());

    return this.http.get<{ [key: string]: PaiementInfoDTO[] }>(
      `${this.apiUrl}/par-mode`,
      { params }
    );
  }

  /**
   * Liste des virements à préparer pour une période
   */
  getVirementsAPreparer(
    mois: number,
    annee: number
  ): Observable<VirementDTO[]> {
    const params = new HttpParams()
      .set('mois', mois.toString())
      .set('annee', annee.toString());

    return this.http.get<VirementDTO[]>(`${this.apiUrl}/virements`, { params });
  }

  /**
   * Export fichier virement SEPA (XML)
   */
  exporterVirementsSEPA(
    mois: number,
    annee: number,
    dateExecution: string
  ): Observable<Blob> {
    const params = new HttpParams()
      .set('mois', mois.toString())
      .set('annee', annee.toString())
      .set('dateExecution', dateExecution);

    return this.http.get(`${this.apiUrl}/virements/export-sepa`, {
      params,
      responseType: 'blob',
    });
  }

  /**
   * Export fichier virement CSV format tunisien
   */
  exporterVirementsCSV(
    mois: number,
    annee: number,
    dateExecution: string
  ): Observable<Blob> {
    const params = new HttpParams()
      .set('mois', mois.toString())
      .set('annee', annee.toString())
      .set('dateExecution', dateExecution);

    return this.http.get(`${this.apiUrl}/virements/export-csv`, {
      params,
      responseType: 'blob',
    });
  }

  /**
   * Générer reçu de paiement espèces (PDF)
   */
  genererRecuEspeces(bulletinId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/especes/recu/${bulletinId}`, {
      responseType: 'blob',
    });
  }

  /**
   * Marquer des bulletins comme payés
   */
  marquerCommePayes(
    bulletinIds: number[],
    datePaiement: string
  ): Observable<void> {
    const params = new HttpParams().set('datePaiement', datePaiement);

    return this.http.post<void>(`${this.apiUrl}/marquer-payes`, bulletinIds, {
      params,
    });
  }

  /**
   * Utilitaire pour télécharger un blob
   */
  downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}
