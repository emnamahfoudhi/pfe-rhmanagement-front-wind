import { Routes } from '@angular/router';

export const EMPLOYEE_MESSAGERIE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./employee-messagerie/employee-messagerie.component').then(m => m.EmployeeMessagerieComponent)
  }
];
