import { EmployeeShortDto } from "./employee-short-dto";

// services/models/notification-dto.ts
export interface NotificationDTO {
  id?: number;
  title?: string;
  content?: string;
  type?: NotificationDTO.TypeEnum;
  priority?: NotificationDTO.PriorityEnum;
  sourceType?: string;
  sourceId?: number;
  actionUrl?: string;
  systemWide?: boolean;
  recipients?: Array<EmployeeShortDto>;
  read?: boolean;
  createdDate?: string;
  expirationDate?: string;
  active?: boolean;
}

export namespace NotificationDTO {
  export type TypeEnum = 'LEAVE_REQUEST' | 'LEAVE_APPROVED' | 'LEAVE_REJECTED' | 'SYSTEM' | 'ANNOUNCEMENT';
  export const TypeEnum = {
    LEAVE_REQUEST: 'LEAVE_REQUEST' as TypeEnum,
    LEAVE_APPROVED: 'LEAVE_APPROVED' as TypeEnum,
    LEAVE_REJECTED: 'LEAVE_REJECTED' as TypeEnum,
    SYSTEM: 'SYSTEM' as TypeEnum,
    ANNOUNCEMENT: 'ANNOUNCEMENT' as TypeEnum
  };

  export type PriorityEnum = 'LOW' | 'MEDIUM' | 'HIGH';
  export const PriorityEnum = {
    LOW: 'LOW' as PriorityEnum,
    MEDIUM: 'MEDIUM' as PriorityEnum,
    HIGH: 'HIGH' as PriorityEnum
  };
}
