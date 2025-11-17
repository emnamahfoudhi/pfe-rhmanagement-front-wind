/* tslint:disable */
/* eslint-disable */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../api-configuration';
import { BaseService } from '../base-service';
import {
  StructureSalarialeDTO,
  StructureSalarialeCreateDTO,
  Page
} from '../models/payroll-models';

@Injectable({ providedIn: 'root' })
export class StructuresSalarialesService extends BaseService {
  constructor(config: ApiConfiguration, http: HttpClient) {
    super(config, http);
  }

  /**
   * Liste paginée des structures salariales
   */
  getAllStructures(params: {
    page?: number;
    size?: number;
    sort?: string[];
  }): Observable<Page<StructureSalarialeDTO>> {
    return this.http.get<Page<StructureSalarialeDTO>>(
      `${this.rootUrl}/structures-salariales`,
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
   * Détail d'une structure avec ses règles
   */
  getStructureById(id: number): Observable<StructureSalarialeDTO> {
    return this.http.get<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/${id}`
    );
  }

  /**
   * Structure par code
   */
  getStructureByCode(code: string): Observable<StructureSalarialeDTO> {
    return this.http.get<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/code/${code}`
    );
  }

  /**
   * Structure par défaut
   */
  getStructureParDefaut(): Observable<StructureSalarialeDTO> {
    return this.http.get<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/par-defaut`
    );
  }

  /**
   * Recherche structures avec filtres
   */
  searchStructures(params: {
    keyword?: string;
    active?: boolean;
    page?: number;
    size?: number;
    sort?: string[];
  }): Observable<Page<StructureSalarialeDTO>> {
    const queryParams: any = {
      page: params.page ?? 0,
      size: params.size ?? 20
    };

    if (params.keyword) queryParams.keyword = params.keyword;
    if (params.active !== undefined) queryParams.active = params.active;
    if (params.sort) queryParams.sort = params.sort;

    return this.http.get<Page<StructureSalarialeDTO>>(
      `${this.rootUrl}/structures-salariales/search`,
      { params: queryParams }
    );
  }

  /**
   * Créer une nouvelle structure avec règles
   */
  createStructure(dto: StructureSalarialeCreateDTO): Observable<StructureSalarialeDTO> {
    return this.http.post<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales`,
      dto
    );
  }

  /**
   * Modifier une structure
   */
  updateStructure(id: number, dto: StructureSalarialeCreateDTO): Observable<StructureSalarialeDTO> {
    return this.http.put<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/${id}`,
      dto
    );
  }

  /**
   * Supprimer une structure
   */
  deleteStructure(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.rootUrl}/structures-salariales/${id}`
    );
  }

  /**
   * Ajouter une règle à la structure
   */
  ajouterRegle(structureId: number, regleId: number, sequence: number): Observable<StructureSalarialeDTO> {
    return this.http.put<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/${structureId}/regles/${regleId}`,
      null,
      { params: { sequence: sequence.toString() } }
    );
  }

  /**
   * Retirer une règle de la structure
   */
  retirerRegle(structureId: number, regleId: number): Observable<StructureSalarialeDTO> {
    return this.http.delete<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/${structureId}/regles/${regleId}`
    );
  }

  /**
   * Réordonner les règles
   */
  reordonnerRegles(structureId: number, regleSequences: { [key: number]: number }): Observable<StructureSalarialeDTO> {
    return this.http.put<StructureSalarialeDTO>(
      `${this.rootUrl}/structures-salariales/${structureId}/regles/reordonner`,
      regleSequences
    );
  }
}
