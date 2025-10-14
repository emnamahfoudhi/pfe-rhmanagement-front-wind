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
  styleUrl: './employee-sidebar.component.css'
})
export class EmployeeSidebarComponent {
  @Input() isOpen = true;

  navItems: NavItem[] = [
    {
      label: 'Tableau de bord',
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
      route: '/employee/dashboard'
    },
    {
      label: 'Mes congés',
      icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
      route: '/employee/leaves',
      children: [
        { label: 'Demander un congé', icon: '', route: '/employee/leaves/request' },
        { label: 'Mes demandes', icon: '', route: '/employee/leaves/list' },
        { label: 'Mon solde', icon: '', route: '/employee/leaves/balance' },
        { label: 'Mon calendrier', icon: '', route: '/employee/leaves/calendar' }

      ]
    },
    {
      label: 'Mon profil',
      icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
      route: '/employee/profile'
    },
    {
      label: 'Mon Contrat',
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      route: '/employee/contract'
    },
    {
      label: 'Mes documents',
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      route: '/employee/documents',
      children: [
        { label: 'Fiches de paie', icon: '', route: '/employee/documents/payslips' },

        { label: 'Attestations', icon: '', route: '/employee/documents/certificates' }
      ]
    }
  ];

  constructor(
    private authService: AuthService,
    public router: Router
  ) {}

  toggleSubMenu(item: NavItem): void {
    item.expanded = !item.expanded;
  }

  isRouteActive(route: string): boolean {
    return this.router.isActive(route, false);
  }
}
