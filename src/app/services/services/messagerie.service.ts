/* tslint:disable */
/* eslint-disable */
import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { BaseService } from '../base-service';
import { ApiConfiguration } from '../api-configuration';
import { StrictHttpResponse } from '../strict-http-response';

import { sendMessage } from '../fn/messagerie/send-message';
import { SendMessage$Params } from '../fn/messagerie/send-message';
import { getUserConversations } from '../fn/messagerie/get-user-conversations';
import { GetUserConversations$Params } from '../fn/messagerie/get-user-conversations';
import { getConversationMessages } from '../fn/messagerie/get-conversation-messages';
import { GetConversationMessages$Params } from '../fn/messagerie/get-conversation-messages';
import { markConversationAsRead } from '../fn/messagerie/mark-conversation-as-read';
import { MarkConversationAsRead$Params } from '../fn/messagerie/mark-conversation-as-read';
import { getUnreadConversationsCount } from '../fn/messagerie/get-unread-conversations-count';
import { GetUnreadConversationsCount$Params } from '../fn/messagerie/get-unread-conversations-count';
import { startConversation } from '../fn/messagerie/start-conversation';
import { StartConversation$Params } from '../fn/messagerie/start-conversation';

import { ConversationDto } from '../models/conversation-dto';
import { MessageDto } from '../models/message-dto';
import { PageConversationDto } from '../models/page-conversation-dto';
import { PageMessageDto } from '../models/page-message-dto';

@Injectable({ providedIn: 'root' })
export class MessagerieService extends BaseService {
  constructor(config: ApiConfiguration, http: HttpClient) {
    super(config, http);
  }

  /** Path part for operation `sendMessage()` */
  static readonly SendMessagePath = '/messaging/messages';

  sendMessage$Response(params: SendMessage$Params, context?: HttpContext): Observable<StrictHttpResponse<MessageDto>> {
    return sendMessage(this.http, this.rootUrl, params, context);
  }

  sendMessage(params: SendMessage$Params, context?: HttpContext): Observable<MessageDto> {
    return this.sendMessage$Response(params, context).pipe(
      map((r: StrictHttpResponse<MessageDto>): MessageDto => r.body)
    );
  }

  /** Path part for operation `getUserConversations()` */
  static readonly GetUserConversationsPath = '/messaging/conversations';

  getUserConversations$Response(params?: GetUserConversations$Params, context?: HttpContext): Observable<StrictHttpResponse<PageConversationDto>> {
    return getUserConversations(this.http, this.rootUrl, params, context);
  }

  getUserConversations(params?: GetUserConversations$Params, context?: HttpContext): Observable<PageConversationDto> {
    return this.getUserConversations$Response(params, context).pipe(
      map((r: StrictHttpResponse<PageConversationDto>): PageConversationDto => r.body)
    );
  }

  /** Path part for operation `getConversationMessages()` */
  static readonly GetConversationMessagesPath = '/messaging/conversations/{conversationId}/messages';

  getConversationMessages$Response(params: GetConversationMessages$Params, context?: HttpContext): Observable<StrictHttpResponse<PageMessageDto>> {
    return getConversationMessages(this.http, this.rootUrl, params, context);
  }

  getConversationMessages(params: GetConversationMessages$Params, context?: HttpContext): Observable<PageMessageDto> {
    return this.getConversationMessages$Response(params, context).pipe(
      map((r: StrictHttpResponse<PageMessageDto>): PageMessageDto => r.body)
    );
  }

  /** Path part for operation `markConversationAsRead()` */
  static readonly MarkConversationAsReadPath = '/messaging/conversations/{conversationId}/read';

  markConversationAsRead$Response(params: MarkConversationAsRead$Params, context?: HttpContext): Observable<StrictHttpResponse<void>> {
    return markConversationAsRead(this.http, this.rootUrl, params, context);
  }

  markConversationAsRead(params: MarkConversationAsRead$Params, context?: HttpContext): Observable<void> {
    return this.markConversationAsRead$Response(params, context).pipe(
      map((r: StrictHttpResponse<void>): void => r.body)
    );
  }

  /** Path part for operation `getUnreadConversationsCount()` */
  static readonly GetUnreadConversationsCountPath = '/messaging/conversations/unread/count';

  getUnreadConversationsCount$Response(params?: GetUnreadConversationsCount$Params, context?: HttpContext): Observable<StrictHttpResponse<number>> {
    return getUnreadConversationsCount(this.http, this.rootUrl, params, context);
  }

  getUnreadConversationsCount(params?: GetUnreadConversationsCount$Params, context?: HttpContext): Observable<number> {
    return this.getUnreadConversationsCount$Response(params, context).pipe(
      map((r: StrictHttpResponse<number>): number => r.body)
    );
  }

  /** Path part for operation `startConversation()` */
  static readonly StartConversationPath = '/messaging/conversations/start/{employeeId}';

  startConversation$Response(params: StartConversation$Params, context?: HttpContext): Observable<StrictHttpResponse<ConversationDto>> {
    return startConversation(this.http, this.rootUrl, params, context);
  }

  startConversation(params: StartConversation$Params, context?: HttpContext): Observable<ConversationDto> {
    return this.startConversation$Response(params, context).pipe(
      map((r: StrictHttpResponse<ConversationDto>): ConversationDto => r.body)
    );
  }
}
