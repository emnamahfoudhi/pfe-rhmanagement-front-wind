import { Routes } from '@angular/router';
import { authGuard } from '../../../core/guards/auth.guard';
import { EmployeeLeavesComponent } from './employee-leaves/employee-leaves.component';
import { EmployeeLeaveRequestComponent } from './employee-leave-request/employee-leave-request.component';
import { EmployeeLeaveDetailsComponent } from './employee-leave-details/employee-leave-details.component';
import { EmployeeLeaveBalanceComponent } from './employee-leave-balance/employee-leave-balance.component';
import { EmployeeLeaveCalendarComponent } from './employee-leave-calendar/employee-leave-calendar.component';

export const EMPLOYEE_LEAVES_ROUTES: Routes = [
  { path: '', component: EmployeeLeavesComponent, canActivate: [authGuard] },
  {
    path: 'request',
    component: EmployeeLeaveRequestComponent,
    canActivate: [authGuard],
  },
  {
    path: 'list',
    component: EmployeeLeavesComponent,
    canActivate: [authGuard],
  },
  {
    path: 'balance',
    component: EmployeeLeaveBalanceComponent,
    canActivate: [authGuard],
  },
  {
    path: 'calendar',
    component: EmployeeLeaveCalendarComponent,
    canActivate: [authGuard],
  }, // ⬅️ avant :id
  {
    path: ':id',
    component: EmployeeLeaveDetailsComponent,
    canActivate: [authGuard],
  }, // ⬅️ dernier
];
