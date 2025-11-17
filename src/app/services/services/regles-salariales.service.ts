/* tslint:disable */
/* eslint-disable */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../api-configuration';
import { BaseService } from '../base-service';
import {
  RegleSalarialeDTO,
  RegleSalarialeCreateDTO,
  CategorieRegle,
  Page
} from '../models/payroll-models';

@Injectable({ providedIn: 'root' })
export class ReglesSalarialesService extends BaseService {
  constructor(config: ApiConfiguration, http: HttpClient) {
    super(config, http);
  }

  /**
   * Path part for operation getAllRegles
   */
  static readonly GetAllReglesPath = '/regles-salariales';

  /**
   * Liste paginée des règles salariales
   */
  getAllRegles(params: {
    page?: number;
    size?: number;
    sort?: string[];
  }): Observable<Page<RegleSalarialeDTO>> {
    return this.http.get<Page<RegleSalarialeDTO>>(
      `${this.rootUrl}${ReglesSalarialesService.GetAllReglesPath}`,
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
   * Liste des règles actives (non paginée)
   */
  getAllReglesActives(): Observable<RegleSalarialeDTO[]> {
    return this.http.get<RegleSalarialeDTO[]>(
      `${this.rootUrl}/regles-salariales/actives`
    );
  }

  /**
   * Détail d'une règle
   */
  getRegleById(id: number): Observable<RegleSalarialeDTO> {
    return this.http.get<RegleSalarialeDTO>(
      `${this.rootUrl}/regles-salariales/${id}`
    );
  }

  /**
   * Règle par code
   */
  getRegleByCode(code: string): Observable<RegleSalarialeDTO> {
    return this.http.get<RegleSalarialeDTO>(
      `${this.rootUrl}/regles-salariales/code/${code}`
    );
  }

  /**
   * Règles par catégorie
   */
  getReglesByCategorie(categorie: CategorieRegle): Observable<RegleSalarialeDTO[]> {
    return this.http.get<RegleSalarialeDTO[]>(
      `${this.rootUrl}/regles-salariales/categorie/${categorie}`
    );
  }

  /**
   * Recherche règles avec filtres
   */
  searchRegles(params: {
    keyword?: string;
    active?: boolean;
    categorie?: CategorieRegle;
    page?: number;
    size?: number;
    sort?: string[];
  }): Observable<Page<RegleSalarialeDTO>> {
    const queryParams: any = {
      page: params.page ?? 0,
      size: params.size ?? 20
    };

    if (params.keyword) queryParams.keyword = params.keyword;
    if (params.active !== undefined) queryParams.active = params.active;
    if (params.categorie) queryParams.categorie = params.categorie;
    if (params.sort) queryParams.sort = params.sort;

    return this.http.get<Page<RegleSalarialeDTO>>(
      `${this.rootUrl}/regles-salariales/search`,
      { params: queryParams }
    );
  }

  /**
   * Créer une nouvelle règle
   */
  createRegle(dto: RegleSalarialeCreateDTO): Observable<RegleSalarialeDTO> {
    return this.http.post<RegleSalarialeDTO>(
      `${this.rootUrl}/regles-salariales`,
      dto
    );
  }

  /**
   * Modifier une règle
   */
  updateRegle(id: number, dto: RegleSalarialeCreateDTO): Observable<RegleSalarialeDTO> {
    return this.http.put<RegleSalarialeDTO>(
      `${this.rootUrl}/regles-salariales/${id}`,
      dto
    );
  }

  /**
   * Supprimer une règle
   */
  deleteRegle(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.rootUrl}/regles-salariales/${id}`
    );
  }
}
