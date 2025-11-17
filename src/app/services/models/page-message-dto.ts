/* tslint:disable */
/* eslint-disable */
import { MessageDto } from './message-dto';

export interface PageMessageDto {
  content?: Array<MessageDto>;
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
