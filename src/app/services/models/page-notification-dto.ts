// services/models/page-notification-dto.ts
import { NotificationDTO } from './notification-dto';

export interface PageNotificationDTO {
  totalPages?: number;
  totalElements?: number;
  size?: number;
  content?: Array<NotificationDTO>;
  number?: number;
  sort?: {
    empty?: boolean;
    sorted?: boolean;
    unsorted?: boolean;
  };
  pageable?: {
    offset?: number;
    sort?: {
      empty?: boolean;
      sorted?: boolean;
      unsorted?: boolean;
    };
    pageNumber?: number;
    pageSize?: number;
    paged?: boolean;
    unpaged?: boolean;
  };
  first?: boolean;
  last?: boolean;
  numberOfElements?: number;
  empty?: boolean;
}
