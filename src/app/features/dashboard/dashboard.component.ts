import { AfterViewInit, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EmployeeService } from '../../services/services/employee.service';
import { DepartementsService } from '../../services/services/departements.service';
import { PositionsService } from '../../services/services/positions.service';
import { ContratsService } from '../../services/services/contrats.service';
import { ContractDto } from '../../services/models/contract-dto';
import { EmployeeDto } from '../../services/models/employee-dto';
import { PendingLeavesWidgetComponent } from './widgets/pending-leaves-widget.component';
import { Chart, registerables } from 'chart.js';

// Register Chart.js components
Chart.register(...registerables);

interface StatCard {
  title: string;
  value: string;
  change: string;
  changeType: 'increase' | 'decrease';
  icon: string;
  bgColor: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, PendingLeavesWidgetComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit, AfterViewInit {
  today = new Date();
  stats: StatCard[] = [];
  recentHires: EmployeeDto[] = [];
  expiringContracts: ContractDto[] = [];
  departmentStats: any[] = [];
  monthlyHeadcountData: any[] = [];
  attendanceRateData: any = null;
  loading = true;
  error = false;
  currentYear = new Date().getFullYear();
  pendingLeavesCount = 0;
  private charts: { [key: string]: Chart } = {};

  private readonly colors = {
    primary: '#1E5BA8',
    success: '#28a745',
    danger: '#dc3545',
    warning: '#ffc107',
    info: '#17a2b8',
    secondary: '#6c757d',
  };

  constructor(
    private employeeService: EmployeeService,
    private departementsService: DepartementsService,
    private positionsService: PositionsService,
    private contratsService: ContratsService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  ngAfterViewInit(): void {
    // Charts will be initialized after data is loaded
  }

  loadDashboardData(): void {
    this.loading = true;
    this.error = false;

    forkJoin({
      activeEmployeeCount: this.employeeService.getActiveEmployeeCount(),
      recentHires: this.employeeService.getRecentHires(),
      expiringContracts: this.contratsService.getExpiringContracts({
        days: 30,
      }),
      departmentStats: this.employeeService.getEmployeeStatsByDepartment(),
      monthlyHeadcount: this.employeeService.getMonthlyHeadcountEvolution({
        year: this.currentYear,
      }),
      attendanceRate: this.employeeService.getAttendanceRate({
        year: this.currentYear,
      }),
    }).subscribe({
      next: (results) => {
        this.updateStatsCards(results);
        this.recentHires = results.recentHires;
        this.expiringContracts = results.expiringContracts;
        this.departmentStats = results.departmentStats;
        this.monthlyHeadcountData = results.monthlyHeadcount;
        this.attendanceRateData = results.attendanceRate;
        this.loading = false;

        // Initialize charts after data is loaded
        setTimeout(() => this.initializeCharts(), 100);
      },
      error: (error) => {
        console.error(
          'Erreur lors du chargement des données du dashboard',
          error
        );
        this.loading = false;
        this.error = true;
      },
    });
  }

  updateStatsCards(results: any): void {
    const totalEmployees = results.activeEmployeeCount;
    const contractsCount = results.expiringContracts.length;
    const recentHiresCount = results.recentHires.length;
    const attendanceRate = results.attendanceRate?.overallAttendanceRate || 0;
    const attendanceRateFormatted = `${attendanceRate.toFixed(1)}%`;

    this.stats = [
      {
        title: 'Effectif Total',
        value: totalEmployees.toString(),
        change: '+12%',
        changeType: 'increase',
        icon: 'users',
        bgColor: 'bg-primary',
      },
      {
        title: 'Nouveaux Contrats',
        value: contractsCount.toString(),
        change: '+8%',
        changeType: 'increase',
        icon: 'file-contract',
        bgColor: 'bg-success',
      },
      {
        title: 'Taux de Présence',
        value: attendanceRateFormatted,
        change: '+2.4%',
        changeType: 'increase',
        icon: 'check-circle',
        bgColor: 'bg-warning',
      },
      {
        title: 'Recrues ce Mois',
        value: recentHiresCount.toString(),
        change: '+18%',
        changeType: 'increase',
        icon: 'user-plus',
        bgColor: 'bg-info',
      },
    ];
  }

  onPendingLeavesCountChanged(count: number): void {
    this.pendingLeavesCount = count;
  }

  getStatColor(index: number): string {
    const colors = [
      'text-blue-600',
      'text-amber-600',
      'text-green-600',
      'text-purple-600',
    ];
    return colors[index] || 'text-gray-600';
  }

  getStatBgColor(index: number): string {
    const bgColors = [
      'bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-xl shadow-lg',
      'bg-gradient-to-br from-amber-500 to-amber-600 p-3 rounded-xl shadow-lg',
      'bg-gradient-to-br from-green-500 to-green-600 p-3 rounded-xl shadow-lg',
      'bg-gradient-to-br from-purple-500 to-purple-600 p-3 rounded-xl shadow-lg',
    ];
    return bgColors[index] || 'bg-gray-500 p-3 rounded-xl';
  }

  /**
   * Retourne la classe pour la barre de couleur en haut de chaque carte
   */
  getStatHeaderColor(index: number): string {
    const colors = [
      'bg-gradient-to-r from-blue-600 to-blue-700',
      'bg-gradient-to-r from-amber-500 to-amber-600',
      'bg-gradient-to-r from-green-500 to-green-600',
      'bg-gradient-to-r from-purple-500 to-purple-600',
    ];
    return colors[index] || 'bg-gradient-to-r from-gray-500 to-gray-600';
  }

  /**
   * Retourne la couleur du texte de la valeur statistique
   */
  getStatTextColor(index: number): string {
    const colors = [
      'text-blue-700',
      'text-amber-700',
      'text-green-700',
      'text-purple-700',
    ];
    return colors[index] || 'text-gray-700';
  }

  /**
   * Retourne le gradient de fond pour l'icône
   */
  getStatBgGradient(index: number): string {
    const gradients = [
      'bg-gradient-to-br from-blue-500 to-blue-700 p-4 rounded-xl shadow-lg',
      'bg-gradient-to-br from-amber-500 to-amber-700 p-4 rounded-xl shadow-lg',
      'bg-gradient-to-br from-green-500 to-green-700 p-4 rounded-xl shadow-lg',
      'bg-gradient-to-br from-purple-500 to-purple-700 p-4 rounded-xl shadow-lg',
    ];
    return gradients[index] || 'bg-gray-500 p-4 rounded-xl';
  }

  getSparklinePoints(index: number): string {
    // Données simulées pour les sparklines
    const data = [
      [10, 15, 13, 17, 14, 19, 16, 22, 18, 25], // Effectif
      [5, 8, 6, 10, 7, 9, 8, 12, 10, 15], // Contrats
      [20, 19, 21, 20, 22, 21, 23, 22, 24, 23], // Présence
      [2, 3, 4, 3, 5, 4, 6, 5, 7, 8], // Recrues
    ];

    const values = data[index] || data[0];
    const max = Math.max(...values);
    const points = values
      .map((val, i) => {
        const x = (i / (values.length - 1)) * 100;
        const y = 30 - (val / max) * 25;
        return `${x},${y}`;
      })
      .join(' ');

    return points;
  }

  getSparklineColor(index: number): string {
    const colors = [
      'rgb(30, 91, 168)', // Bleu ETAP
      'rgb(245, 158, 11)', // Amber
      'rgb(16, 185, 129)', // Green
      'rgb(139, 92, 246)', // Purple
    ];
    return colors[index] || 'rgb(107, 114, 128)';
  }

  getSparklineFill(index: number): string {
    const fills = [
      'url(#gradient-blue)',
      'url(#gradient-amber)',
      'url(#gradient-green)',
      'url(#gradient-purple)',
    ];
    return fills[index] || 'url(#gradient-gray)';
  }

  getInitials(firstName?: string, lastName?: string): string {
    if (!firstName && !lastName) return 'N/A';
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return `${first}${last}`;
  }

  formatDate(dateString: string | null | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  getDaysUntilExpiry(endDate: string | null | undefined): number {
    if (!endDate) return 0;
    const today = new Date();
    const expiry = new Date(endDate);
    const diff = expiry.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'TERMINATED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getContractStatusClass(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'EXPIRED':
      case 'TERMINATED':
        return 'bg-red-100 text-red-800';
      case 'RENEWED':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  // ========================================
  // CHART.JS METHODS
  // ========================================

  initializeCharts(): void {
    // Ne pas créer les sparklines - design seulement
    this.createRepartitionDepartementChart();
    this.createEvolutionEffectifsChart();
    this.createRepartitionDepartementChart();
    // Pas de graphique de présence - données non disponibles
    // Pas de graphique types contrats - données non disponibles
  }

  // Sparklines supprimés - n'étaient que décoratives sans données réelles

  createEvolutionEffectifsChart(): void {
    const canvas = document.getElementById(
      'evolution-effectifs'
    ) as HTMLCanvasElement;
    if (!canvas) return;

    // Utiliser les vraies données mensuelles
    const monthlyData = this.monthlyHeadcountData.map(
      (item: any) => item.activeEmployees || 0
    );

    // ✅ Détruire le graphique existant avant d'en créer un nouveau
    if (this.charts['evolution-effectifs']) {
      this.charts['evolution-effectifs'].destroy();
    }

    this.charts['evolution-effectifs'] = new Chart(canvas, {
      type: 'line',
      data: {
        labels: [
          'Jan',
          'Fév',
          'Mar',
          'Avr',
          'Mai',
          'Jun',
          'Jul',
          'Aoû',
          'Sep',
          'Oct',
          'Nov',
          'Déc',
        ],
        datasets: [
          {
            label: "Nombre d'employés actifs",
            data: monthlyData,
            borderColor: this.colors.primary,
            backgroundColor: `${this.colors.primary}20`,
            borderWidth: 3,
            tension: 0.3,
            fill: true,
            pointRadius: 5,
            pointHoverRadius: 7,
            pointBackgroundColor: this.colors.primary,
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              font: { size: 12, weight: 'bold' as const },
              color: '#23272b',
              usePointStyle: true,
              padding: 15,
            },
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            padding: 15,
            titleFont: { size: 14, weight: 'bold' },
            bodyFont: { size: 13 },
            borderColor: this.colors.primary,
            borderWidth: 1,
            callbacks: {
              title: (context) => {
                return `${context[0].label} ${this.currentYear}`;
              },
              label: (context) => {
                const index = context.dataIndex;
                const monthData = this.monthlyHeadcountData[index];
                if (!monthData) return `Effectif: ${context.parsed.y}`;

                const lines = [
                  `Effectif total: ${context.parsed.y} employés actifs`,
                  `Nouvelles embauches: ${monthData.newHires || 0}`,
                  `Départs: ${monthData.departures || 0}`,
                  `Variation nette: ${monthData.netChange >= 0 ? '+' : ''}${
                    monthData.netChange || 0
                  }`,
                ];
                return lines;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.06)',
            },
            ticks: {
              font: { size: 11 },
              color: '#6c757d',
              callback: (value) => `${value} emp.`,
            },
            title: {
              display: true,
              text: "Nombre d'employés",
              font: { size: 12, weight: 'bold' as const },
              color: '#23272b',
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              font: { size: 11 },
              color: '#6c757d',
            },
          },
        },
      },
    });
  }

  createRepartitionDepartementChart(): void {
    const canvas = document.getElementById(
      'repartition-departement'
    ) as HTMLCanvasElement;
    if (!canvas) return;

    // Vérifier si on a des données réelles
    if (!this.departmentStats || this.departmentStats.length === 0) {
      console.warn('Aucune donnée de département disponible');
      return;
    }

    const labels = this.departmentStats.map(
      (d: any) => d.departmentName || 'Inconnu'
    );
    const data = this.departmentStats.map(
      (d: any) => d.activeEmployees || d.totalEmployees || 0
    );
    const totalEmployees = data.reduce((sum, val) => sum + val, 0);

    // Générer des couleurs dynamiquement
    const colorPalette = [
      this.colors.primary,
      this.colors.success,
      this.colors.warning,
      this.colors.info,
      this.colors.danger,
      '#9C27B0', // Purple
      '#FF9800', // Orange
      '#00BCD4', // Cyan
      '#4CAF50', // Green
      '#795548', // Brown
    ];

    // ✅ Détruire le graphique existant avant d'en créer un nouveau
    if (this.charts['repartition-departement']) {
      this.charts['repartition-departement'].destroy();
    }

    this.charts['repartition-departement'] = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Employés par département',
            data: data,
            backgroundColor: colorPalette.slice(0, labels.length),
            borderWidth: 2,
            borderColor: '#fff',
            hoverBorderWidth: 3,
            hoverOffset: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 12,
              font: { size: 11, weight: 'bold' as const },
              color: '#23272b',
              generateLabels: (chart) => {
                const datasets = chart.data.datasets;
                return chart.data.labels!.map((label, i) => {
                  const value = datasets[0].data[i] as number;
                  const percentage = ((value / totalEmployees) * 100).toFixed(
                    1
                  );
                  const bgColors = datasets[0].backgroundColor as string[];
                  return {
                    text: `${label}: ${value} (${percentage}%)`,
                    fillStyle: bgColors[i],
                    hidden: false,
                    index: i,
                  };
                });
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            padding: 15,
            titleFont: { size: 14, weight: 'bold' },
            bodyFont: { size: 13 },
            borderColor: '#1E5BA8',
            borderWidth: 1,
            callbacks: {
              title: (context) => {
                return `Département: ${context[0].label}`;
              },
              label: (context) => {
                const value = context.parsed as number;
                const percentage = ((value / totalEmployees) * 100).toFixed(1);
                return [
                  `Employés actifs: ${value}`,
                  `Pourcentage: ${percentage}% du total`,
                  `Total entreprise: ${totalEmployees} employés`,
                ];
              },
            },
          },
        },
      },
    });
  }

  createTauxPresenceChart(): void {
    const canvas = document.getElementById(
      'taux-presence'
    ) as HTMLCanvasElement;
    if (!canvas) return;

    // ✅ Détruire le graphique existant avant d'en créer un nouveau
    if (this.charts['taux-presence']) {
      this.charts['taux-presence'].destroy();
    }

    this.charts['taux-presence'] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'],
        datasets: [
          {
            label: 'Présence (%)',
            data: [95, 94, 96, 95, 97, 95],
            backgroundColor: this.colors.success,
            borderRadius: 4,
          },
          {
            label: 'Absences (%)',
            data: [5, 6, 4, 5, 3, 5],
            backgroundColor: this.colors.danger,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: 'rgba(0, 0, 0, 0.08)',
            },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
  }

  createTypesContratsChart(): void {
    const canvas = document.getElementById(
      'types-contrats'
    ) as HTMLCanvasElement;
    if (!canvas) return;

    // ✅ Détruire le graphique existant avant d'en créer un nouveau
    if (this.charts['types-contrats']) {
      this.charts['types-contrats'].destroy();
    }

    this.charts['types-contrats'] = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['CDI', 'CDD', 'Stage', 'Freelance'],
        datasets: [
          {
            data: [65, 25, 8, 2],
            backgroundColor: [
              this.colors.primary,
              this.colors.warning,
              this.colors.info,
              this.colors.secondary,
            ],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { display: false },
        },
      },
    });
  }

  // Utility Methods for New Design
  getStatColorClass(index: number): string {
    const classes = ['primary', 'success', 'warning', 'info'];
    return classes[index] || 'primary';
  }

  getSparklineChartColor(index: number): string {
    const colors = [
      this.colors.primary,
      this.colors.success,
      this.colors.info,
      this.colors.warning,
    ];
    return colors[index] || this.colors.primary;
  }

  getDaysUntilExpiration(endDate: Date | string | undefined): number {
    if (!endDate) return 0;
    const end = new Date(endDate);
    const today = new Date();
    const diff = end.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 3600 * 24));
  }

  getContractBadgeClass(endDate: Date | string | undefined): string {
    const days = this.getDaysUntilExpiration(endDate);
    if (days <= 30) return 'badge-soft-danger';
    if (days <= 60) return 'badge-soft-warning';
    return 'badge-soft-success';
  }

  getLargestDepartment(): string {
    if (!this.departmentStats || this.departmentStats.length === 0) return '-';
    const largest = this.departmentStats.reduce((prev: any, current: any) => {
      const prevCount =
        prev.activeEmployees ||
        prev.totalEmployees ||
        prev.employeeCount ||
        prev.count ||
        0;
      const currentCount =
        current.activeEmployees ||
        current.totalEmployees ||
        current.employeeCount ||
        current.count ||
        0;
      return prevCount > currentCount ? prev : current;
    });
    const name = largest.departmentName || largest.name || '-';
    const count =
      largest.activeEmployees ||
      largest.totalEmployees ||
      largest.employeeCount ||
      largest.count ||
      0;
    return `${name} (${count})`;
  }

  ngOnDestroy(): void {
    // Cleanup charts
    Object.values(this.charts).forEach((chart) => chart.destroy());
  }
}
