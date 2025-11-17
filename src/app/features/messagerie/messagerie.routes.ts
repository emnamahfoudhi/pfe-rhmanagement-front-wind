import { Routes } from '@angular/router';

export const MESSAGERIE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./admin-messagerie/admin-messagerie.component').then(m => m.AdminMessagerieComponent)
  }
];
