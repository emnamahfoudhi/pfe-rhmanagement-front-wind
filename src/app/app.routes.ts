// app.routes.ts
import { Routes } from '@angular/router';
import { authGuard, loginGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { employeeGuard } from './core/guards/employee.guard';
import { HomeComponent } from './features/public/home/home.component';
import { PropertiesComponent } from './features/public/properties/properties.component';
import { PropertyDetailsComponent } from './features/public/property-details/property-details.component';
import { ContactComponent } from './features/public/contact/contact.component';
import { MlPredictionsComponent } from './features/ml-predictions/ml-predictions.component';

export const routes: Routes = [
  // Routes publiques
  {
    path: '',
    loadChildren: () =>
      import('./features/public/public.routes').then((m) => m.PUBLIC_ROUTES),
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent
      ),
    canActivate: [loginGuard],
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },
  {
    path: 'auth/reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
  },
  {
    path: 'auth/activate-account',
    loadComponent: () =>
      import(
        './features/auth/activate-account/activate-account.component'
      ).then((m) => m.ActivateAccountComponent),
  },
  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./features/unauthorized/unauthorized.component').then(
        (m) => m.UnauthorizedComponent
      ),
  },
  // Routes pour les administrateurs
  {
    path: 'admin',
    loadComponent: () =>
      import('./core/layout/main-layout/main-layout.component').then(
        (m) => m.MainLayoutComponent
      ),
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          ),
      },
      {
        path: 'employees',
        loadChildren: () =>
          import('./features/employees/employees.routes').then(
            (r) => r.EMPLOYEE_ROUTES
          ),
      },
      {
        path: 'departments',
        loadChildren: () =>
          import('./features/departments/departments.routes').then(
            (r) => r.DEPARTMENT_ROUTES
          ),
      },
      {
        path: 'positions',
        loadChildren: () =>
          import('./features/positions/positions.routes').then(
            (r) => r.POSITION_ROUTES
          ),
      },
      {
        path: 'leaves',
        loadChildren: () =>
          import('./features/leaves/leaves.routes').then(
            (r) => r.LEAVES_ROUTES
          ),
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import(
            './features/notification-list/notification-list.component'
          ).then((m) => m.NotificationListComponent),
      },
      {
        path: 'contracts',
        loadChildren: () =>
          import('./features/contracts/contracts.routes').then(
            (r) => r.CONTRACT_ROUTES
          ),
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./features/reports/reports.routes').then(
            (r) => r.REPORTS_ROUTES
          ),
      },
      {
        path: 'messagerie',
        loadChildren: () =>
          import('./features/messagerie/messagerie.routes').then(
            (r) => r.MESSAGERIE_ROUTES
          ),
      },
      {
        path: 'ml-predictions',
        loadComponent: () =>
          import('./features/ml-predictions/ml-predictions.component').then(
            (m) => m.MlPredictionsComponent
          ),
      },
      {
        path: 'payroll',
        loadChildren: () =>
          import('./features/payroll/payroll.routes').then(
            (r) => r.PAYROLL_ROUTES
          ),
      },
    ],
  },
  // Routes pour les employés
  {
    path: 'employee',
    loadComponent: () =>
      import('./core/layout/employee-layout/employee-layout.component').then(
        (m) => m.EmployeeLayoutComponent
      ),
    canActivate: [authGuard, employeeGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import(
            './features/employee/dashboard/employee-dashboard/employee-dashboard.component'
          ).then((m) => m.EmployeeDashboardComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import(
            './features/employee/profile/employee-profile/employee-profile.component'
          ).then((m) => m.EmployeeProfileComponent),
      },

      {
        path: 'leaves',
        loadChildren: () =>
          import('./features/employee/leaves/employee-leaves.routes').then(
            (r) => r.EMPLOYEE_LEAVES_ROUTES
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import(
            './features/employee/profile/employee-profile/employee-profile.component'
          ).then((m) => m.EmployeeProfileComponent),
      },
      {
        path: 'contract',
        loadComponent: () =>
          import(
            './features/employee/contract/employee-contract/employee-contract.component'
          ).then((m) => m.EmployeeContractComponent),
      },
      {
        path: 'documents',
        loadComponent: () =>
          import(
            './features/employee/documents/employee-documents/employee-documents.component'
          ).then((m) => m.EmployeeDocumentsComponent),
      },

      {
        path: 'notifications',
        loadComponent: () =>
          import(
            './features/employee/employee-notification-list/employee-notification-list.component'
          ).then((m) => m.EmployeeNotificationListComponent),
      },
      {
        path: 'messagerie',
        loadChildren: () =>
          import('./features/employee/messagerie/messagerie.routes').then(
            (r) => r.EMPLOYEE_MESSAGERIE_ROUTES
          ),
      },
      {
        path: 'payroll',
        loadChildren: () =>
          import('./features/employee/payroll/employee-payroll.routes').then(
            (r) => r.EMPLOYEE_PAYROLL_ROUTES
          ),
      },
    ],
  },
  // Route par défaut - rediriger vers login
  {
    path: '**',
    redirectTo: 'home',
  },
];
