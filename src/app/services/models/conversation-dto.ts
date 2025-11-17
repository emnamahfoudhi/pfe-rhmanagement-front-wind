/* tslint:disable */
/* eslint-disable */
import { MessageDto } from './message-dto';
import { EmployeeShortDto } from './employee-short-dto';

export interface ConversationDto {
  id?: number;
  title?: string;
  admin?: EmployeeShortDto;
  employee?: EmployeeShortDto;
  lastMessageAt?: string;
  isActive?: boolean;
  unreadCount?: number;
  lastMessage?: MessageDto;
}
