import { Routes } from '@angular/router';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'home',
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'properties',
    loadComponent: () => import('./properties/properties.component').then(m => m.PropertiesComponent)
  },
  {
    path: 'property-details',
    loadComponent: () => import('./property-details/property-details.component').then(m => m.PropertyDetailsComponent)
  },

  {
    path: 'property-details/:id',
    loadComponent: () => import('./property-details/property-details.component').then(m => m.PropertyDetailsComponent)
  },
  {
    path: 'actualite',
    loadComponent: () => import('./actualite/actualite.component').then(m => m.ActualiteComponent)
  },
  {
    path: 'actualite/:id',
    loadComponent: () => import('./actualite/actualite.component').then(m => m.ActualiteComponent)
  },

  {
    path: 'contact',
    loadComponent: () => import('./contact/contact.component').then(m => m.ContactComponent)
  }
];
