/* tslint:disable */
/* eslint-disable */

import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { StrictHttpResponse } from '../../strict-http-response';
import { RequestBuilder } from '../../request-builder';

import { PayrollStatisticsDto } from '../../models/payroll-statistics-dto';

export interface GetPayrollStatistics$Params {
  /**
   * Année pour le rapport
   */
  year: number;
  
  /**
   * Mois pour le rapport (optionnel, null = rapport annuel)
   */
  month?: number;
}

export function getPayrollStatistics(http: HttpClient, rootUrl: string, params: GetPayrollStatistics$Params, context?: HttpContext): Observable<StrictHttpResponse<PayrollStatisticsDto>> {
  const rb = new RequestBuilder(rootUrl, getPayrollStatistics.PATH, 'get');
  if (params) {
    rb.path('year', params.year, {});
    rb.query('month', params.month, {});
  }

  return http.request(
    rb.build({ responseType: 'json', accept: 'application/json', context })
  ).pipe(
    filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
    map((r: HttpResponse<any>) => {
      return r as StrictHttpResponse<PayrollStatisticsDto>;
    })
  );
}

getPayrollStatistics.PATH = '/reports/payroll/{year}';
