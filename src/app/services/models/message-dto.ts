/* tslint:disable */

import { EmployeeShortDto } from "./employee-short-dto";

/* eslint-disable */
export interface MessageDto {
  id?: number;
  content?: string;
  conversationId?: number;
  sender?: EmployeeShortDto;
  status?: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  read?: boolean;
  readAt?: string;
  attachmentUrl?: string;
  messageType?: string;
  createdDate?: string;
}
