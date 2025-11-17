import { Routes } from '@angular/router';
import { authGuard } from '../../../core/guards/auth.guard';

export const EMPLOYEE_PAYROLL_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'bulletins',
    pathMatch: 'full'
  },
  {
    path: 'bulletins',
    loadComponent: () => import('./my-bulletins/bulletin-list/bulletin-list.component').then(m => m.BulletinListComponent),
    canActivate: [authGuard],
    data: { title: 'Mes Bulletins de Paie' }
  },
  {
    path: 'bulletins/:id',
    loadComponent: () => import('./my-bulletins/bulletin-detail/bulletin-detail.component').then(m => m.BulletinDetailComponent),
    canActivate: [authGuard],
    data: { title: 'Détail Bulletin' }
  },
  {
    path: 'payment-info',
    loadComponent: () => import('./payment-info/payment-info.component').then(m => m.PaymentInfoComponent),
    canActivate: [authGuard],
    data: { title: 'Mes Informations de Paiement' }
  },
  {
    path: 'history',
    loadComponent: () => import('./payment-history/payment-history.component').then(m => m.PaymentHistoryComponent),
    canActivate: [authGuard],
    data: { title: 'Historique des Paiements' }
  }
];
