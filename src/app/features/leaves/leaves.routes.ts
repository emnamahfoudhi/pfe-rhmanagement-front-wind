import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';

export const LEAVES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./leave-list/leave-list.component').then(
        (m) => m.LeaveListComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'calendar',
    loadComponent: () =>
      import('./leave-calendar/leave-calendar.component').then(
        (m) => m.LeaveCalendarComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'create',
    loadComponent: () =>
      import('./leave-form/leave-form.component').then(
        (m) => m.LeaveFormComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'edit/:id',
    loadComponent: () =>
      import('./leave-form/leave-form.component').then(
        (m) => m.LeaveFormComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'view/:id',
    loadComponent: () =>
      import('./leave-details/leave-details.component').then(
        (m) => m.LeaveDetailsComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'policies',
    loadComponent: () =>
      import('./leave-policies/leave-policies.component').then(
        (m) => m.LeavePoliciesComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'policies/create',
    loadComponent: () =>
      import('./leave-policy-form/leave-policy-form.component').then(
        (m) => m.LeavePolicyFormComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'policies/edit/:id',
    loadComponent: () =>
      import('./leave-policy-form/leave-policy-form.component').then(
        (m) => m.LeavePolicyFormComponent
      ),
    canActivate: [authGuard],
  },
  {
    path: 'balances',
    loadComponent: () =>
      import('./leave-balances/leave-balances.component').then(
        (m) => m.LeaveBalancesComponent
      ),
    canActivate: [authGuard],
  },
];
