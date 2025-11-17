/* tslint:disable */
/* eslint-disable */
import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { StrictHttpResponse } from '../../strict-http-response';
import { RequestBuilder } from '../../request-builder';
import { PageMessageDto } from '../../models/page-message-dto';



export interface GetConversationMessages$Params {
  conversationId: number;
  page?: number;
  size?: number;
}

export function getConversationMessages(http: HttpClient, rootUrl: string, params: GetConversationMessages$Params, context?: HttpContext): Observable<StrictHttpResponse<PageMessageDto>> {
  const rb = new RequestBuilder(rootUrl, getConversationMessages.PATH, 'get');
  if (params) {
    rb.path('conversationId', params.conversationId, {});
    rb.query('page', params.page, {});
    rb.query('size', params.size, {});
  }

  return http.request(
    rb.build({ responseType: 'json', accept: 'application/json', context })
  ).pipe(
    filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
    map((r: HttpResponse<any>) => {
      return r as StrictHttpResponse<PageMessageDto>;
    })
  );
}

getConversationMessages.PATH = '/messaging/conversations/{conversationId}/messages';
