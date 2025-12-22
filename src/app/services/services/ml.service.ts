/* tslint:disable */
/* eslint-disable */
import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map, filter } from 'rxjs/operators';

import { BaseService } from '../base-service';
import { ApiConfiguration } from '../api-configuration';
import { StrictHttpResponse } from '../strict-http-response';
import { RequestBuilder } from '../request-builder';

/**
 * Interface pour la requête de prédiction ML
 */
export interface LeaveForecastRequest {
  month: number;
  department: string;
  teamSize: number;
  avgTenure: number;
  previousMonthAbsences?: number;
}

/**
 * Interface pour la réponse de prédiction ML
 */
export interface LeaveForecastResponse {
  predictedAbsences: number;
  predictedPercentage: number;
  riskLevel: string;
  confidence: number;
  recommendations: string[];
  details: {
    month: number;
    monthName: string;
    department: string;
    teamSize: number;
    absenceRate: number;
    modelName: string;
  };
}

/**
 * Interface pour la santé du service ML
 */
export interface MLHealthResponse {
  available: boolean;
  status: boolean;
}

/**
 * Service ML pour les prédictions de charge de congés
 *
 * @author PFE RH Management
 * @version 1.0
 */
@Injectable({ providedIn: 'root' })
export class MlService extends BaseService {
  constructor(config: ApiConfiguration, http: HttpClient) {
    super(config, http);
  }

  /** Path part for operation `getActiveDepartments()` */
  static readonly GetActiveDepartmentsPath = '/ml/departments';

  /** Path part for operation `predictLeaveLoad()` */
  static readonly PredictLeaveLoadPath = '/ml/predictions';

  /**
   * Récupère les départements actifs
   *
   * This method provides access to the full `HttpResponse`, allowing access to response headers.
   * To access only the response body, use `getActiveDepartments()` instead.
   *
   * This method doesn't expect any request body.
   */
  getActiveDepartments$Response(
    context?: HttpContext
  ): Observable<StrictHttpResponse<Array<any>>> {
    const rb = new RequestBuilder(
      this.rootUrl,
      MlService.GetActiveDepartmentsPath,
      'get'
    );

    return this.http
      .request(
        rb.build({ responseType: 'json', accept: 'application/json', context })
      )
      .pipe(
        filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
        map((r: HttpResponse<any>): StrictHttpResponse<Array<any>> => {
          return r as StrictHttpResponse<Array<any>>;
        }),
        catchError((error: any) => this.handleError(error))
      );
  }

  /**
   * Récupère les départements actifs
   *
   * This method provides access only to the response body.
   * To access the full response (for headers, for example), `getActiveDepartments$Response()` instead.
   *
   * This method doesn't expect any request body.
   */
  getActiveDepartments(context?: HttpContext): Observable<Array<any>> {
    return this.getActiveDepartments$Response(context).pipe(
      map((r: StrictHttpResponse<Array<any>>): Array<any> => r.body)
    );
  }

  /**
   * Prédire la charge de congés (tout calculé automatiquement)
   *
   * Utilise les données de la BDD pour calculer automatiquement tous les paramètres
   *
   * This method provides access to the full `HttpResponse`, allowing access to response headers.
   * To access only the response body, use `predictLeaveLoad()` instead.
   *
   * This method doesn't expect any request body.
   */
  predictLeaveLoad$Response(
    params: {
      departmentId: number;
      month: number;
    },
    context?: HttpContext
  ): Observable<StrictHttpResponse<LeaveForecastResponse>> {
    const rb = new RequestBuilder(
      this.rootUrl,
      MlService.PredictLeaveLoadPath,
      'post'
    );
    if (params) {
      rb.query('departmentId', params.departmentId, {});
      rb.query('month', params.month, {});
    }

    return this.http
      .request(
        rb.build({ responseType: 'json', accept: 'application/json', context })
      )
      .pipe(
        filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
        map(
          (r: HttpResponse<any>): StrictHttpResponse<LeaveForecastResponse> => {
            return r as StrictHttpResponse<LeaveForecastResponse>;
          }
        ),
        catchError((error: any) => this.handleError(error))
      );
  }

  /**
   * Prédire la charge de congés (tout calculé automatiquement)
   *
   * Utilise les données de la BDD pour calculer automatiquement tous les paramètres
   *
   * This method provides access only to the response body.
   * To access the full response (for headers, for example), `predictLeaveLoad$Response()` instead.
   *
   * This method doesn't expect any request body.
   */
  predictLeaveLoad(
    params: {
      departmentId: number;
      month: number;
    },
    context?: HttpContext
  ): Observable<LeaveForecastResponse> {
    return this.predictLeaveLoad$Response(params, context).pipe(
      map(
        (r: StrictHttpResponse<LeaveForecastResponse>): LeaveForecastResponse =>
          r.body
      )
    );
  }

  /** Path part for operation `checkMLServiceHealth()` */
  static readonly CheckMLServiceHealthPath = '/ml/health';

  /**
   * Vérifier la santé du service ML
   *
   * Vérifie si le service ML Python est disponible
   *
   * This method provides access to the full `HttpResponse`, allowing access to response headers.
   * To access only the response body, use `checkMLServiceHealth()` instead.
   *
   * This method doesn't expect any request body.
   */
  checkMLServiceHealth$Response(
    context?: HttpContext
  ): Observable<StrictHttpResponse<MLHealthResponse>> {
    const rb = new RequestBuilder(
      this.rootUrl,
      MlService.CheckMLServiceHealthPath,
      'get'
    );

    return this.http
      .request(
        rb.build({ responseType: 'json', accept: 'application/json', context })
      )
      .pipe(
        filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
        map((r: HttpResponse<any>): StrictHttpResponse<MLHealthResponse> => {
          return r as StrictHttpResponse<MLHealthResponse>;
        }),
        catchError((error: any) => {
          console.error('Service ML indisponible', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Vérifier la santé du service ML
   *
   * Vérifie si le service ML Python est disponible
   *
   * This method provides access only to the response body.
   * To access the full response (for headers, for example), `checkMLServiceHealth$Response()` instead.
   *
   * This method doesn't expect any request body.
   */
  checkMLServiceHealth(context?: HttpContext): Observable<MLHealthResponse> {
    return this.checkMLServiceHealth$Response(context).pipe(
      map((r: StrictHttpResponse<MLHealthResponse>): MLHealthResponse => r.body)
    );
  }

  /** Path part for operation `getModelInfo()` */
  static readonly GetModelInfoPath = '/ml/model/info';

  /**
   * Obtenir les informations du modèle ML
   *
   * Retourne les métadonnées du modèle ML (nom, performances, etc.)
   *
   * This method provides access to the full `HttpResponse`, allowing access to response headers.
   * To access only the response body, use `getModelInfo()` instead.
   *
   * This method doesn't expect any request body.
   */
  getModelInfo$Response(
    context?: HttpContext
  ): Observable<StrictHttpResponse<any>> {
    const rb = new RequestBuilder(
      this.rootUrl,
      MlService.GetModelInfoPath,
      'get'
    );

    return this.http
      .request(
        rb.build({ responseType: 'json', accept: 'application/json', context })
      )
      .pipe(
        filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
        map((r: HttpResponse<any>): StrictHttpResponse<any> => {
          return r as StrictHttpResponse<any>;
        }),
        catchError((error: any) => this.handleError(error))
      );
  }

  /**
   * Obtenir les informations du modèle ML
   *
   * Retourne les métadonnées du modèle ML (nom, performances, etc.)
   *
   * This method provides access only to the response body.
   * To access the full response (for headers, for example), `getModelInfo$Response()` instead.
   *
   * This method doesn't expect any request body.
   */
  getModelInfo(context?: HttpContext): Observable<any> {
    return this.getModelInfo$Response(context).pipe(
      map((r: StrictHttpResponse<any>): any => r.body)
    );
  }

  /**
   * Gestion des erreurs
   */
  private handleError(error: any): Observable<never> {
    let errorMessage = 'Une erreur est survenue';

    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Erreur côté serveur
      errorMessage =
        error.error?.message ||
        `Code: ${error.status}, Message: ${error.message}`;
    }

    console.error('Erreur ML Service:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  /**
   * Obtenir le nom du mois
   */
  getMonthName(month: number): string {
    const months = [
      'Janvier',
      'Février',
      'Mars',
      'Avril',
      'Mai',
      'Juin',
      'Juillet',
      'Août',
      'Septembre',
      'Octobre',
      'Novembre',
      'Décembre',
    ];
    return months[month - 1] || '';
  }

  /**
   * Obtenir la classe CSS selon le niveau de risque
   */
  getRiskClass(riskLevel: string): string {
    const riskMap: { [key: string]: string } = {
      LOW: 'success',
      MODERATE: 'warning',
      HIGH: 'danger',
      CRITICAL: 'critical',
    };
    return riskMap[riskLevel] || 'secondary';
  }

  /**
   * Obtenir l'icône selon le niveau de risque
   */
  getRiskIcon(riskLevel: string): string {
    const iconMap: { [key: string]: string } = {
      LOW: 'fa-check-circle',
      MODERATE: 'fa-exclamation-triangle',
      HIGH: 'fa-exclamation-circle',
      CRITICAL: 'fa-times-circle',
    };
    return iconMap[riskLevel] || 'fa-info-circle';
  }
}
