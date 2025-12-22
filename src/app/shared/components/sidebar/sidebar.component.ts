// sidebar.component.ts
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
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent {
  @Input() isOpen = true;

  navItems: NavItem[] = [
    {
      label: 'Tableau de bord',
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
      route: '/admin/dashboard', // ← Ajout du préfixe /admin
    },
    {
      label: 'Employés',
      icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
      route: '/admin/employees', // ← Ajout du préfixe /admin
      children: [
        {
          label: 'Liste des employés',
          icon: '',
          route: '/admin/employees/list',
        },
        {
          label: 'Ajouter un employé',
          icon: '',
          route: '/admin/employees/create',
        },
        {
          label: 'Organigramme',
          icon: '',
          route: '/admin/employees/org-chart',
        },
      ],
    },
    {
      label: 'Messagerie',
      icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z',
      route: '/admin/messagerie',
    },
    {
      label: 'Départements',
      icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
      route: '/admin/departments', // ← Ajout du préfixe /admin
      children: [
        {
          label: 'Liste des départements',
          icon: '',
          route: '/admin/departments/list',
        },
        {
          label: 'Ajouter un département',
          icon: '',
          route: '/admin/departments/create',
        },
      ],
    },
    {
      label: 'Postes',
      icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
      route: '/admin/positions', // ← Ajout du préfixe /admin
      children: [
        { label: 'Liste des postes', icon: '', route: '/admin/positions/list' },
        {
          label: 'Ajouter un poste',
          icon: '',
          route: '/admin/positions/create',
        },
      ],
    },
    {
      label: 'Congés',
      icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
      route: '/admin/leaves', // ← Ajout du préfixe /admin
      children: [
        { label: 'Liste des demandes', icon: '', route: '/admin/leaves' },
        { label: 'Calendrier', icon: '', route: '/admin/leaves/calendar' },
        { label: 'Nouvelle demande', icon: '', route: '/admin/leaves/create' },
        {
          label: 'Policies de Congés',
          icon: '',
          route: '/admin/leaves/policies',
        },
        {
          label: 'Balances de Congés',
          icon: '',
          route: '/admin/leaves/balances',
        },
      ],
    },
    {
      label: 'Contrats',
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      route: '/admin/contracts', // ← Ajout du préfixe /admin
    },
    {
      label: 'Rapports',
      icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      route: '/admin/reports', // ← Ajout du préfixe /admin
      children: [
        {
          label: 'Tableau de bord',
          icon: '',
          route: '/admin/reports/dashboard',
        },
        {
          label: 'Rotation du Personnel',
          icon: '',
          route: '/admin/reports/turnover',
        },
        { label: 'Absentéisme', icon: '', route: '/admin/reports/absenteeism' },
        {
          label: 'Gestion des Congés',
          icon: '',
          route: '/admin/reports/leave-management',
        },
        { label: 'Salaires', icon: '', route: '/admin/reports/salary' },
        {
          label: 'Distribution des employés',
          icon: '',
          route: '/admin/reports/distribution',
        },
      ],
    },
    {
      label: 'Prévisions ML',
      icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
      route: '/admin/ml-predictions',
    },
    {
      label: 'Paie',
      icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
      route: '/admin/payroll',
      children: [
        {
          label: 'Règles salariales',
          icon: '',
          route: '/admin/payroll/regles/list',
        },
        {
          label: 'Structures de paie',
          icon: '',
          route: '/admin/payroll/structures/list',
        },
        {
          label: 'Bulletins de paie',
          icon: '',
          route: '/admin/payroll/bulletins/list',
        },
        {
          label: 'Générer bulletins',
          icon: '',
          route: '/admin/payroll/bulletins/generate',
        },
        { label: '💰 Paiements', icon: '', route: '/admin/payroll/paiements' },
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
