import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';

export const PAYROLL_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'regles/list',
    pathMatch: 'full'
  },
  
  // Règles Salariales
  {
    path: 'regles/list',
    loadComponent: () => import('./regles-salariales/regle-list/regle-list.component').then(m => m.RegleListComponent),
    canActivate: [authGuard]
  },
  {
    path: 'regles/create',
    loadComponent: () => import('./regles-salariales/regle-form/regle-form.component').then(m => m.RegleFormComponent),
    canActivate: [authGuard]
  },
  {
    path: 'regles/edit/:id',
    loadComponent: () => import('./regles-salariales/regle-form/regle-form.component').then(m => m.RegleFormComponent),
    canActivate: [authGuard]
  },
  {
    path: 'regles/view/:id',
    loadComponent: () => import('./regles-salariales/regle-detail/regle-detail.component').then(m => m.RegleDetailComponent),
    canActivate: [authGuard]
  },

  // Structures Salariales
  {
    path: 'structures/list',
    loadComponent: () => import('./structures-salariales/structure-list/structure-list.component').then(m => m.StructureListComponent),
    canActivate: [authGuard]
  },
  {
    path: 'structures/create',
    loadComponent: () => import('./structures-salariales/structure-form/structure-form.component').then(m => m.StructureFormComponent),
    canActivate: [authGuard]
  },
  {
    path: 'structures/edit/:id',
    loadComponent: () => import('./structures-salariales/structure-form/structure-form.component').then(m => m.StructureFormComponent),
    canActivate: [authGuard]
  },
  {
    path: 'structures/view/:id',
    loadComponent: () => import('./structures-salariales/structure-detail/structure-detail.component').then(m => m.StructureDetailComponent),
    canActivate: [authGuard]
  },

  // Bulletins
  {
    path: 'bulletins/list',
    loadComponent: () => import('./bulletins/bulletin-list/bulletin-list.component').then(m => m.BulletinListComponent),
    canActivate: [authGuard]
  },
  {
    path: 'bulletins/generate',
    loadComponent: () => import('./bulletins/bulletin-generate/bulletin-generate.component').then(m => m.BulletinGenerateComponent),
    canActivate: [authGuard]
  },
  {
    path: 'bulletins/view/:id',
    loadComponent: () => import('./bulletins/bulletin-detail/bulletin-detail.component').then(m => m.BulletinDetailComponent),
    canActivate: [authGuard]
  },

  // Paiements
  {
    path: 'paiements',
    loadComponent: () => import('./paiements/paiements-dashboard/paiements-dashboard.component').then(m => m.PaiementsDashboardComponent),
    canActivate: [authGuard],
    data: { title: 'Gestion des Paiements' }
  },
  {
    path: 'paiements/virements',
    loadComponent: () => import('./paiements/virements-list/virements-list.component').then(m => m.VirementsListComponent),
    canActivate: [authGuard],
    data: { title: 'Virements Bancaires' }
  },
  {
    path: 'paiements/cheques',
    loadComponent: () => import('./paiements/cheques-list/cheques-list.component').then(m => m.ChequesListComponent),
    canActivate: [authGuard],
    data: { title: 'Chèques' }
  },
  {
    path: 'paiements/especes',
    loadComponent: () => import('./paiements/especes-list/especes-list.component').then(m => m.EspecesListComponent),
    canActivate: [authGuard],
    data: { title: 'Paiements Espèces' }
  }
];
