// employee-sidebar.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth-wrapper-service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  children?: NavItem[];
  expanded?: boolean;
}

@Component({
  selector: 'app-employee-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './employee-sidebar.component.html',
  styleUrl: './employee-sidebar.component.css',
})
export class EmployeeSidebarComponent {
  @Input() isOpen = true;

  navItems: NavItem[] = [
    {
      label: 'Mon profil',
      icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
      route: '/employee/profile',
    },
    {
      label: 'Mon Contrat',
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      route: '/employee/contract',
    },

    {
      label: 'Messagerie',
      icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z',
      route: '/employee/messagerie',
    },
    {
      label: 'Mes congés',
      icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
      route: '/employee/leaves',
      children: [
        {
          label: 'Demander un congé',
          icon: '',
          route: '/employee/leaves/request',
        },
        { label: 'Mes demandes', icon: '', route: '/employee/leaves/list' },
        { label: 'Mon solde', icon: '', route: '/employee/leaves/balance' },
        {
          label: 'Mon calendrier',
          icon: '',
          route: '/employee/leaves/calendar',
        },
      ],
    },

    {
      label: 'Ma Paie',
      icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
      route: '/employee/payroll',
      children: [
        {
          label: 'Mes bulletins de paie',
          icon: '',
          route: '/employee/payroll/bulletins',
        },
        {
          label: 'Mes infos de paiement',
          icon: '',
          route: '/employee/payroll/payment-info',
        },
        {
          label: 'Historique des paiements',
          icon: '',
          route: '/employee/payroll/history',
        },
      ],
    },

  ];

  constructor(private authService: AuthService, public router: Router) {}

  toggleSubMenu(item: NavItem): void {
    item.expanded = !item.expanded;
  }

  isRouteActive(route: string): boolean {
    return this.router.isActive(route, false);
  }
}
