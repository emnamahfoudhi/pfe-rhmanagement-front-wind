import { Injectable } from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';

// Enregistrer tous les composants Chart.js
Chart.register(...registerables);

export interface ChartColors {
  primary: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  secondary: string;
}

@Injectable({
  providedIn: 'root',
})
export class ChartService {
  private charts: Map<string, Chart> = new Map();

  // Palette de couleurs ETAP
  readonly colors: ChartColors = {
    primary: '#1E5BA8',
    success: '#28a745',
    warning: '#ffc107',
    danger: '#dc3545',
    info: '#17a2b8',
    secondary: '#6c757d',
  };

  constructor() {}

  /**
   * Crée un graphique en ligne (Line Chart)
   */
  createLineChart(
    canvasId: string,
    labels: string[],
    datasets: Array<{
      label: string;
      data: number[];
      color?: string;
      fill?: boolean;
    }>,
    options?: any
  ): Chart | null {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) {
      console.warn(`Canvas ${canvasId} not found`);
      return null;
    }

    // Détruire le graphique existant si présent
    this.destroyChart(canvasId);

    const chartData = {
      labels,
      datasets: datasets.map((ds, index) => ({
        label: ds.label,
        data: ds.data,
        borderColor: ds.color || this.getColorByIndex(index),
        backgroundColor: ds.fill
          ? `${ds.color || this.getColorByIndex(index)}20`
          : 'transparent',
        borderWidth: 3,
        tension: 0.4,
        fill: ds.fill ?? false,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: ds.color || this.getColorByIndex(index),
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
      })),
    };

    const defaultOptions: ChartConfiguration['options'] = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: datasets.length > 1,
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
    };

    const chart = new Chart(canvas, {
      type: 'line',
      data: chartData,
      options: { ...defaultOptions, ...options },
    });

    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Crée un graphique en barres (Bar Chart)
   */
 createBarChart(
  canvasId: string,
  labels: string[],
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    color?: string; 
  }>,
  options?: any
): Chart | null {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) {
    console.warn(`Canvas ${canvasId} not found`);
    return null;
  }

  this.destroyChart(canvasId);

  const chartData = {
    labels,
    datasets: datasets.map((ds, index) => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: ds.backgroundColor || this.getColorByIndex(index),
      borderWidth: 0,
      borderRadius: 6,
      maxBarThickness: 50,
    })),
  };

  const defaultOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: datasets.length > 1,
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
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
      x: {
        grid: { display: false },
      },
    },
  };

  const chart = new Chart(canvas, {
    type: 'bar',
    data: chartData,
    options: { ...defaultOptions, ...options },
  });

  this.charts.set(canvasId, chart);
  return chart;
}


  /**
   * Crée un graphique en anneau (Doughnut Chart)
   */
  createDoughnutChart(
    canvasId: string,
    labels: string[],
    data: number[],
    options?: any
  ): Chart | null {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) {
      console.warn(`Canvas ${canvasId} not found`);
      return null;
    }

    this.destroyChart(canvasId);

    // Générer des couleurs pour chaque label
    const colors = labels.map((_, index) => this.getColorByIndex(index));

    const chartData = {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#fff',
          hoverBorderWidth: 3,
          hoverOffset: 10,
        },
      ],
    };

    const defaultOptions: ChartConfiguration['options'] = {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 11, weight: 'bold' as const },
            color: '#23272b',
            usePointStyle: true,
            padding: 12,
          },
        },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          padding: 15,
          titleFont: { size: 14, weight: 'bold' },
          bodyFont: { size: 13 },
          borderColor: this.colors.primary,
          borderWidth: 1,
        },
      },
    };

    const chart = new Chart(canvas, {
      type: 'doughnut',
      data: chartData,
      options: { ...defaultOptions, ...options },
    });

    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Crée un graphique polaire (Polar Chart)
   */
  createPolarChart(
    canvasId: string,
    labels: string[],
    data: number[],
    options?: any
  ): Chart | null {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) {
      console.warn(`Canvas ${canvasId} not found`);
      return null;
    }

    this.destroyChart(canvasId);

    const colors = labels.map((_, index) => this.getColorByIndex(index));

    const chartData = {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors.map((c) => `${c}80`),
          borderColor: colors,
          borderWidth: 2,
        },
      ],
    };
const defaultOptions: ChartConfiguration<'doughnut'>['options'] = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        font: { size: 11, weight: 'bold' as const },
        color: '#23272b',
        usePointStyle: true,
        padding: 12,
      },
    },
    tooltip: {
      backgroundColor: 'rgba(0, 0, 0, 0.85)',
      padding: 15,
      titleFont: { size: 14, weight: 'bold' },
      bodyFont: { size: 13 },
      borderColor: this.colors.primary,
      borderWidth: 1,
    },
  },
  cutout: '65%' as any,   // <-- Solution facile
};


    const chart = new Chart(canvas, {
      type: 'polarArea',
      data: chartData,
      options: { ...defaultOptions, ...options },
    });

    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Met à jour les données d'un graphique existant
   */
  updateChartData(canvasId: string, newData: any): void {
    const chart = this.charts.get(canvasId);
    if (chart) {
      chart.data = newData;
      chart.update();
    }
  }

  /**
   * Détruit un graphique spécifique
   */
  destroyChart(canvasId: string): void {
    const chart = this.charts.get(canvasId);
    if (chart) {
      chart.destroy();
      this.charts.delete(canvasId);
    }
  }

  /**
   * Détruit tous les graphiques
   */
  destroyAllCharts(): void {
    this.charts.forEach((chart) => chart.destroy());
    this.charts.clear();
  }

  /**
   * Retourne une couleur basée sur l'index
   */
  private getColorByIndex(index: number): string {
    const colorArray = [
      this.colors.primary,
      this.colors.success,
      this.colors.warning,
      this.colors.info,
      this.colors.danger,
      this.colors.secondary,
      '#9C27B0', // Purple
      '#FF9800', // Orange
      '#00BCD4', // Cyan
      '#4CAF50', // Green
    ];
    return colorArray[index % colorArray.length];
  }
}
