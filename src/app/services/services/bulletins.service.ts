/* tslint:disable */
/* eslint-disable */
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../api-configuration';
import { BaseService } from '../base-service';
import {
  BulletinDTO,
  BulletinCreateDTO,
  StatutBulletin,
  Page
} from '../models/payroll-models';

@Injectable({ providedIn: 'root' })
export class BulletinsService extends BaseService {
  constructor(config: ApiConfiguration, http: HttpClient) {
    super(config, http);
  }

  /**
   * Liste paginée des bulletins
   */
  getAllBulletins(params: {
    page?: number;
    size?: number;
    sort?: string[];
  }): Observable<Page<BulletinDTO>> {
    return this.http.get<Page<BulletinDTO>>(
      `${this.rootUrl}/bulletins`,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          ...(params.sort && { sort: params.sort })
        }
      }
    );
  }

  /**
   * Détail d'un bulletin avec lignes
   */
  getBulletinById(id: number): Observable<BulletinDTO> {
    return this.http.get<BulletinDTO>(
      `${this.rootUrl}/bulletins/${id}`
    );
  }

  /**
   * Bulletins d'un employé (paginé)
   */
  getBulletinsByEmployee(employeeId: number, params: {
    page?: number;
    size?: number;
    sort?: string[];
  }): Observable<Page<BulletinDTO>> {
    return this.http.get<Page<BulletinDTO>>(
      `${this.rootUrl}/bulletins/employee/${employeeId}`,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          ...(params.sort && { sort: params.sort })
        }
      }
    );
  }

  /**
   * Bulletin d'un employé pour une période
   */
  getBulletinByEmployeeAndPeriode(
    employeeId: number,
    mois: number,
    annee: number
  ): Observable<BulletinDTO> {
    return this.http.get<BulletinDTO>(
      `${this.rootUrl}/bulletins/employee/${employeeId}/periode`,
      { params: { mois: mois.toString(), annee: annee.toString() } }
    );
  }

  /**
   * Tous les bulletins d'une période
   */
  getBulletinsByPeriode(mois: number, annee: number, params: {
    page?: number;
    size?: number;
  }): Observable<Page<BulletinDTO>> {
    return this.http.get<Page<BulletinDTO>>(
      `${this.rootUrl}/bulletins/periode`,
      {
        params: {
          mois: mois.toString(),
          annee: annee.toString(),
          page: params.page ?? 0,
          size: params.size ?? 20
        }
      }
    );
  }

  /**
   * Recherche bulletins avec filtres multiples
   */
  searchBulletins(params: {
    employeeId?: number;
    mois?: number;
    annee?: number;
    statut?: StatutBulletin;
    dateDebut?: string;
    dateFin?: string;
    page?: number;
    size?: number;
  }): Observable<Page<BulletinDTO>> {
    const queryParams: any = {
      page: params.page ?? 0,
      size: params.size ?? 20
    };

    if (params.employeeId) queryParams.employeeId = params.employeeId;
    if (params.mois) queryParams.mois = params.mois;
    if (params.annee) queryParams.annee = params.annee;
    if (params.statut) queryParams.statut = params.statut;
    if (params.dateDebut) queryParams.dateDebut = params.dateDebut;
    if (params.dateFin) queryParams.dateFin = params.dateFin;

    return this.http.get<Page<BulletinDTO>>(
      `${this.rootUrl}/bulletins/search`,
      { params: queryParams }
    );
  }

  /**
   * Créer un bulletin pour un employé
   */
  creerBulletin(dto: BulletinCreateDTO): Observable<BulletinDTO> {
    return this.http.post<BulletinDTO>(
      `${this.rootUrl}/bulletins`,
      dto
    );
  }

  /**
   * Générer bulletins pour tous les employés actifs
   */
  genererBulletinsMasse(mois: number, annee: number): Observable<BulletinDTO[]> {
    return this.http.post<BulletinDTO[]>(
      `${this.rootUrl}/bulletins/generer-masse`,
      null,
      { params: { mois: mois.toString(), annee: annee.toString() } }
    );
  }

  /**
   * Générer bulletins pour une sélection d'employés
   */
  genererBulletinsParLot(
    mois: number,
    annee: number,
    employeeIds: number[]
  ): Observable<BulletinDTO[]> {
    return this.http.post<BulletinDTO[]>(
      `${this.rootUrl}/bulletins/generer-par-lot`,
      employeeIds,
      { params: { mois: mois.toString(), annee: annee.toString() } }
    );
  }

  /**
   * Calculer/Recalculer un bulletin (BROUILLON uniquement)
   */
  calculerBulletin(id: number): Observable<BulletinDTO> {
    return this.http.put<BulletinDTO>(
      `${this.rootUrl}/bulletins/${id}/calculer`,
      null
    );
  }

  /**
   * Confirmer et payer le bulletin (BROUILLON → CONFIRME)
   */
  confirmerBulletin(id: number): Observable<BulletinDTO> {
    return this.http.put<BulletinDTO>(
      `${this.rootUrl}/bulletins/${id}/confirmer`,
      null
    );
  }

  /**
   * Annuler un bulletin
   */
  annulerBulletin(id: number): Observable<BulletinDTO> {
    return this.http.put<BulletinDTO>(
      `${this.rootUrl}/bulletins/${id}/annuler`,
      null
    );
  }

  /**
   * Recalculer un bulletin existant (BROUILLON uniquement)
   */
  recalculerBulletin(id: number): Observable<BulletinDTO> {
    return this.http.put<BulletinDTO>(
      `${this.rootUrl}/bulletins/${id}/recalculer`,
      null
    );
  }

  /**
   * Supprimer un bulletin (BROUILLON uniquement)
   */
  deleteBulletin(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.rootUrl}/bulletins/${id}`
    );
  }

  /**
   * Télécharger le bulletin en PDF
   */
  telechargerBulletinPDF(id: number): Observable<Blob> {
    return this.http.get(
      `${this.rootUrl}/bulletins/${id}/pdf`,
      {
        responseType: 'blob'
      }
    );
  }

  /**
   * Extraire le journal de paie (Excel)
   */
  extraireJournalPaie(
    mois: number,
    annee: number,
    employeeIds?: number[]
  ): Observable<Blob> {
    return this.http.post(
      `${this.rootUrl}/bulletins/journal-paie`,
      employeeIds || null,
      {
        params: { mois: mois.toString(), annee: annee.toString() },
        responseType: 'blob'
      }
    );
  }
}
