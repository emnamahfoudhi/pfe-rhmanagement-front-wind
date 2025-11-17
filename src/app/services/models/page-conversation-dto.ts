/* tslint:disable */
/* eslint-disable */
import { ConversationDto } from './conversation-dto';

export interface PageConversationDto {
  content?: Array<ConversationDto>;
  empty?: boolean;
  first?: boolean;
  last?: boolean;
  number?: number;
  numberOfElements?: number;
  pageable?: any;
  size?: number;
  sort?: any;
  totalElements?: number;
  totalPages?: number;
}
