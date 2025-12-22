import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import {
  MlService,
  LeaveForecastRequest,
  LeaveForecastResponse,
} from '../../services/services/ml.service';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);

/**
 * Interface pour les départements
 */
interface Department {
  id?: number;
  name: string;
  code?: string;
}

/**
 * Composant pour les prédictions ML de charge de congés
 *
 * @author PFE RH Management
 * @version 1.0
 */
@Component({
  selector: 'app-ml-predictions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './ml-predictions.component.html',
  styleUrls: ['./ml-predictions.component.scss'],
})
export class MlPredictionsComponent implements OnInit, OnDestroy {
  @ViewChild('leaveChart', { static: false })
  leaveChartRef?: ElementRef<HTMLCanvasElement>;

  predictionForm!: FormGroup;
  predictionResult: LeaveForecastResponse | null = null;
  isLoading = false;
  mlServiceAvailable = false;
  mlServiceChecked = false;

  // Gestion d'erreurs
  errorMessage: string | null = null;
  errorType:
    | 'empty_department'
    | 'service_unavailable'
    | 'invalid_data'
    | 'unknown'
    | null = null;
  showError = false;

  // Données
  departments: any[] = []; // Chargés depuis la BDD
  loadingDepartments = false;

  allMonths = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
  ];

  currentYear = new Date().getFullYear();
  currentMonth = new Date().getMonth() + 1;
  nextMonth = this.currentMonth === 12 ? 1 : this.currentMonth + 1;
  nextYear = this.currentMonth === 12 ? this.currentYear + 1 : this.currentYear;

  // Mois futurs complets (calculés une seule fois)
  months: Array<{ name: string; value: string; month: number; year: number }> =
    [];

  // Graphique
  chart: Chart | null = null;
  chartData: any = null;

  constructor(private fb: FormBuilder, private mlService: MlService) {}

  ngOnInit(): void {
    this.generateMonths();
    this.initForm();
    this.loadDepartments();
    this.checkMLServiceHealth();
  }

  /**
   * Génère la liste des mois futurs disponibles
   */
  generateMonths(): void {
    this.months = [];
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // 1-12

    console.log(
      '📅 Génération des mois - Mois actuel:',
      currentMonth,
      'Année:',
      currentYear
    );

    // Ajouter les mois restants de l'année en cours (après le mois actuel)
    for (let m = currentMonth + 1; m <= 12; m++) {
      const monthObj = {
        name: this.allMonths[m - 1],
        value: `${currentYear}-${m}`,
        month: m,
        year: currentYear,
      };
      this.months.push(monthObj);
      console.log(
        '  ➕ Ajout:',
        monthObj.name,
        monthObj.year,
        '- Value:',
        monthObj.value
      );
    }

    // Ajouter tous les mois de l'année suivante
    for (let m = 1; m <= 12; m++) {
      const monthObj = {
        name: this.allMonths[m - 1],
        value: `${currentYear + 1}-${m}`,
        month: m,
        year: currentYear + 1,
      };
      this.months.push(monthObj);
      console.log(
        '  ➕ Ajout:',
        monthObj.name,
        monthObj.year,
        '- Value:',
        monthObj.value
      );
    }

    console.log('✅ Total mois générés:', this.months.length);
    console.log('🎯 Premier mois:', this.months[0]);
  }

  /**
   * Initialise le formulaire (SIMPLIFIÉ: seulement département + mois)
   */
  initForm(): void {
    // Valeur par défaut: année-mois du prochain mois
    const defaultValue = `${this.nextYear}-${this.nextMonth}`;
    console.log('🔧 initForm - Valeur par défaut:', defaultValue);
    console.log(
      '🔧 Mois disponibles:',
      this.months.map((m) => m.value)
    );

    this.predictionForm = this.fb.group({
      departmentId: [null, [Validators.required]],
      month: [defaultValue, [Validators.required]],
    });

    // Log du changement de valeur
    this.predictionForm.get('month')?.valueChanges.subscribe((value) => {
      console.log('📝 Mois sélectionné changé:', value);
      const parsed = this.parseMonthValue(value);
      console.log('   Parsé:', parsed);
    });
  }

  /**
   * Vérifie la disponibilité du service ML
   */
  checkMLServiceHealth(): void {
    this.mlService.checkMLServiceHealth().subscribe({
      next: (response: any) => {
        this.mlServiceAvailable = response.available;
        this.mlServiceChecked = true;
        console.log('Service ML disponible:', this.mlServiceAvailable);
      },
      error: (error: any) => {
        console.error('Service ML indisponible', error);
        this.mlServiceAvailable = false;
        this.mlServiceChecked = true;
      },
    });
  }

  /**
   * Charge les départements actifs depuis la BDD
   */
  loadDepartments(): void {
    this.loadingDepartments = true;
    this.mlService.getActiveDepartments().subscribe({
      next: (deps: any[]) => {
        this.departments = deps;
        this.loadingDepartments = false;
        console.log('🏭 Départements chargés:', deps);

        // Sélectionner le premier département par défaut
        if (deps.length > 0) {
          this.predictionForm.patchValue({ departmentId: deps[0].id });
        }
      },
      error: (error: any) => {
        console.error('Erreur chargement départements:', error);
        this.loadingDepartments = false;
      },
    });
  }

  /**
   * Lance la prédiction (tout est calculé automatiquement côté backend)
   */
  onPredict(): void {
    if (this.predictionForm.invalid) {
      this.predictionForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    const formValue = this.predictionForm.value;

    // Extraire le mois de la valeur "YYYY-M"
    const { month } = this.parseMonthValue(formValue.month);

    this.mlService
      .predictLeaveLoad({
        departmentId: formValue.departmentId,
        month: month, // Envoyer seulement le numéro du mois
      })
      .subscribe({
        next: (response: LeaveForecastResponse) => {
          this.predictionResult = response;
          this.isLoading = false;
          console.log('🎯 Prédiction reçue:', response);

          // Créer le graphique après réception des données
          setTimeout(() => this.createChart(), 100);
        },
        error: (error: any) => {
          console.error('Erreur prédiction:', error);
          this.isLoading = false;
          this.handlePredictionError(error);
        },
      });
  }

  /**
   * Gestion professionnelle des erreurs de prédiction
   */
  handlePredictionError(error: any): void {
    this.showError = true;
    this.predictionResult = null;

    // Debug complet de l'erreur
    console.error('🔴 ERREUR COMPLÈTE:', error);
    console.error('🔴 error.error:', error.error);
    console.error('🔴 error.message:', error.message);
    console.error('🔴 error.status:', error.status);

    // Analyser le message d'erreur (plusieurs sources possibles)
    const errorMsg =
      error.error?.error ||
      error.error?.message ||
      error.error?.businessErrorDescription ||
      error.error?.errorMessage ||
      error.message ||
      error.statusText ||
      '';

    console.log('📝 Message extrait:', errorMsg);
    const lowerMsg = errorMsg.toLowerCase();
    console.log('📝 Message en minuscules:', lowerMsg);

    // Détection département vide
    if (
      lowerMsg.includes('aucun employé') ||
      lowerMsg.includes('no active employees') ||
      lowerMsg.includes('0 employés') ||
      lowerMsg.includes('vide') ||
      lowerMsg.includes('empty') ||
      lowerMsg.includes('aucun employ') ||
      lowerMsg.includes("pas d'employé") ||
      lowerMsg.includes('ne contient aucun') ||
      lowerMsg.includes('contains no') ||
      lowerMsg.includes('prédiction impossible')
    ) {
      this.errorType = 'empty_department';
      this.errorMessage = errorMsg;
      console.log('✅ Type détecté: empty_department');
    }
    // Détection service indisponible
    else if (
      lowerMsg.includes('indisponible') ||
      lowerMsg.includes('unavailable') ||
      lowerMsg.includes('service ml') ||
      error.status === 503
    ) {
      this.errorType = 'service_unavailable';
      this.errorMessage =
        'Le service de prédiction ML est temporairement indisponible.';
      console.log('✅ Type détecté: service_unavailable');
    }
    // Détection données invalides
    else if (error.status === 400) {
      this.errorType = 'invalid_data';
      this.errorMessage = errorMsg || 'Les données fournies sont invalides.';
      console.log('✅ Type détecté: invalid_data');
    }
    // Erreur inconnue
    else {
      this.errorType = 'unknown';
      this.errorMessage =
        errorMsg ||
        "Une erreur inattendue s'est produite lors de la prédiction.";
      console.log('⚠️ Type détecté: unknown');
    }

    console.log('🎯 errorType final:', this.errorType);
    console.log('🎯 errorMessage final:', this.errorMessage);

    // Auto-hide après 8 secondes
    setTimeout(() => {
      this.showError = false;
    }, 8000);
  }

  /**
   * Ferme le message d'erreur
   */
  closeError(): void {
    this.showError = false;
    this.errorMessage = null;
    this.errorType = null;
  }

  /**
   * Extrait le mois et l'année de la valeur "YYYY-M"
   */
  parseMonthValue(value: string): { month: number; year: number } {
    if (!value) return { month: this.nextMonth, year: this.nextYear };
    const [year, month] = value.split('-').map(Number);
    return { month, year };
  }

  /**
   * Obtient l'année du mois sélectionné
   */
  getSelectedMonthYear(): number {
    const selectedValue = this.predictionForm.get('month')?.value;
    const { year } = this.parseMonthValue(selectedValue);
    return year;
  }

  /**
   * Obtient le mois sélectionné (numéro 1-12)
   */
  getSelectedMonth(): number {
    const selectedValue = this.predictionForm.get('month')?.value;
    const { month } = this.parseMonthValue(selectedValue);
    return month;
  }

  /**
   * Réinitialise le formulaire
   */
  onReset(): void {
    const firstDeptId =
      this.departments.length > 0 ? this.departments[0].id : null;
    const defaultValue = `${this.nextYear}-${this.nextMonth}`;
    this.predictionForm.reset({
      departmentId: firstDeptId,
      month: defaultValue,
    });
    this.predictionResult = null;
    this.showError = false;
    this.errorMessage = null;
    this.errorType = null;
    this.destroyChart();
  }

  /**
   * Crée le graphique de répartition hebdomadaire
   */
  createChart(): void {
    if (!this.predictionResult || !this.leaveChartRef) {
      return;
    }

    // Détruire le graphique précédent
    this.destroyChart();

    const ctx = this.leaveChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Calculer la répartition hebdomadaire (simplifiée)
    const monthNumber = this.getSelectedMonth();
    const weeklyData = this.calculateWeeklyDistribution(
      this.predictionResult.predictedAbsences,
      monthNumber
    );

    const config: ChartConfiguration = {
      type: 'bar',
      data: {
        labels: ['Semaine 1', 'Semaine 2', 'Semaine 3', 'Semaine 4'],
        datasets: [
          {
            label: 'Absences prévues',
            data: weeklyData,
            backgroundColor: [
              'rgba(54, 162, 235, 0.6)',
              'rgba(255, 99, 132, 0.6)',
              'rgba(255, 206, 86, 0.6)',
              'rgba(75, 192, 192, 0.6)',
            ],
            borderColor: [
              'rgba(54, 162, 235, 1)',
              'rgba(255, 99, 132, 1)',
              'rgba(255, 206, 86, 1)',
              'rgba(75, 192, 192, 1)',
            ],
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: true,
            position: 'top',
          },
          title: {
            display: false,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: "Nombre d'absences",
            },
          },
        },
      },
    };

    this.chart = new Chart(ctx, config);
    this.chartData = weeklyData;
  }

  /**
   * Obtient le nom du département sélectionné
   */
  getSelectedDepartmentName(): string {
    const deptId = this.predictionForm.get('departmentId')?.value;
    const dept = this.departments.find((d) => d.id === deptId);
    return dept ? dept.name : '';
  }

  /**
   * Calcule la répartition hebdomadaire (logique simplifiée)
   */
  private calculateWeeklyDistribution(total: number, month: number): number[] {
    const isSummer = month >= 6 && month <= 8;
    const isHolidaySeason = month === 12 || month === 1;

    if (isSummer) {
      // En été, pic en semaines 2-3
      return [
        Math.round(total * 0.2),
        Math.round(total * 0.4),
        Math.round(total * 0.3),
        Math.round(total * 0.1),
      ];
    } else if (isHolidaySeason) {
      // En hiver, répartition plus uniforme
      return [
        Math.round(total * 0.3),
        Math.round(total * 0.25),
        Math.round(total * 0.25),
        Math.round(total * 0.2),
      ];
    } else {
      // Autres mois, répartition équilibrée
      return [
        Math.round(total * 0.25),
        Math.round(total * 0.25),
        Math.round(total * 0.25),
        Math.round(total * 0.25),
      ];
    }
  }

  /**
   * Détruit le graphique
   */
  destroyChart(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
  }

  /**
   * Retourne le nom du mois
   */
  getMonthName(month: number): string {
    return this.mlService.getMonthName(month);
  }

  /**
   * Retourne la classe CSS du risque
   */
  getRiskClass(riskLevel: string): string {
    return this.mlService.getRiskClass(riskLevel);
  }

  /**
   * Retourne l'icône du risque
   */
  getRiskIcon(riskLevel: string): string {
    return this.mlService.getRiskIcon(riskLevel);
  }

  ngOnDestroy(): void {
    this.destroyChart();
  }
}
