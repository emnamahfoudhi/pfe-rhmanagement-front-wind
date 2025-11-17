/* tslint:disable */
/* eslint-disable */
import { MessageDto } from './message-dto';

export interface WebSocketMessageDto {
  type?: string;
  message?: MessageDto;
  conversationId?: number;
  userId?: number;
  data?: any;
}
