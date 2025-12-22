// employee-leave-calendar.component.ts - VERSION CORRIGÉE
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LeaveDto, UserDto } from '../../../../services/models';
import { CongesService } from '../../../../services/services';
import { AuthService } from '../../../../services/auth-wrapper-service';

@Component({
  selector: 'app-employee-leave-calendar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './employee-leave-calendar.component.html',
  styleUrls: ['./employee-leave-calendar.component.css'],
})
export class EmployeeLeaveCalendarComponent implements OnInit {
  leaves: LeaveDto[] = [];
  calendarDays: any[] = [];
  calendarEvents: any = {};

  currentMonth: number = new Date().getMonth();
  currentYear: number = new Date().getFullYear();
  months = [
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

  loading = true;
  error: string | null = null;
  employeeId?: number;
  currentUser?: UserDto;

  constructor(
    private congesService: CongesService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
  }

  loadCurrentUser(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        if (user && user.employeeId) {
          this.employeeId = user.employeeId;
          this.loadLeaves();
        } else {
          this.error = 'Aucun employé associé à votre compte';
          this.loading = false;
        }
      },
      error: (err) => {
        console.error("Erreur lors du chargement de l'utilisateur", err);
        this.error = 'Impossible de charger vos informations';
        this.loading = false;
      },
    });
  }

  loadLeaves(): void {
    if (!this.employeeId) {
      this.error = 'ID employé non disponible';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;

    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);

    // Utiliser la nouvelle méthode getEmployeeLeavesInPeriod
    this.congesService
      .getEmployeeLeavesInPeriod({
        employeeId: this.employeeId,
        startDate: this.formatDateForApi(firstDay),
        endDate: this.formatDateForApi(lastDay),
      })
      .subscribe({
        next: (leaves) => {
          // Filtrer pour afficher seulement APPROVED, IN_PROGRESS et COMPLETED
          this.leaves = leaves.filter(
            (leave) =>
              leave.status === 'APPROVED' ||
              leave.status === 'IN_PROGRESS' ||
              leave.status === 'COMPLETED'
          );
          this.buildCalendar();
          this.loading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement des congés', error);
          // Fallback: utiliser la méthode existante getEmployeeLeaves
          this.loadLeavesFallback();
        },
      });
  }

  loadLeavesFallback(): void {
    if (!this.employeeId) return;

    // CORRECTION : Utiliser la structure correcte de GetEmployeeLeaves$Params
    this.congesService
      .getEmployeeLeaves({
        employeeId: this.employeeId,
        pageable: {
          page: 0,
          size: 100,
          sort: ['startDate,asc'],
        },
      })
      .subscribe({
        next: (page) => {
          // Filtrer les congés pour le mois courant et par statut
          this.leaves =
            page.content?.filter(
              (leave) =>
                this.isLeaveInMonth(
                  leave,
                  this.currentMonth,
                  this.currentYear
                ) &&
                (leave.status === 'APPROVED' ||
                  leave.status === 'IN_PROGRESS' ||
                  leave.status === 'COMPLETED')
            ) || [];
          this.buildCalendar();
          this.loading = false;
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement des congés (fallback)',
            error
          );
          this.error = 'Impossible de charger vos congés pour cette période';
          this.loading = false;
        },
      });
  }

  isLeaveInMonth(leave: LeaveDto, month: number, year: number): boolean {
    if (!leave.startDate || !leave.endDate) return false;

    const startDate = new Date(leave.startDate);
    const endDate = new Date(leave.endDate);

    return (
      (startDate.getMonth() === month && startDate.getFullYear() === year) ||
      (endDate.getMonth() === month && endDate.getFullYear() === year) ||
      (startDate <= new Date(year, month, 1) &&
        endDate >= new Date(year, month + 1, 0))
    );
  }

  buildCalendar(): void {
    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);
    const numDays = lastDay.getDate();

    // Jours du calendrier
    this.calendarDays = [];

    // Ajouter les jours vides au début pour le décalage du premier jour du mois
    let startingDayOfWeek = firstDay.getDay();
    if (startingDayOfWeek === 0) startingDayOfWeek = 7;

    for (let i = 1; i < startingDayOfWeek; i++) {
      this.calendarDays.push({ day: null, isToday: false, isWeekend: false });
    }

    // Ajouter les jours du mois
    const today = new Date();
    for (let day = 1; day <= numDays; day++) {
      const date = new Date(this.currentYear, this.currentMonth, day);
      const dayOfWeek = date.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isToday =
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear();

      this.calendarDays.push({
        day,
        date,
        isToday,
        isWeekend,
      });
    }

    // Organiser les événements par jour
    this.calendarEvents = {};

    this.leaves.forEach((leave) => {
      if (!leave.startDate || !leave.endDate) return;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      // Pour chaque jour de la période de congé
      let currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        // Ne traiter que les jours dans le mois affiché
        if (
          currentDate.getMonth() === this.currentMonth &&
          currentDate.getFullYear() === this.currentYear
        ) {
          const dayKey = currentDate.getDate().toString();

          if (!this.calendarEvents[dayKey]) {
            this.calendarEvents[dayKey] = [];
          }

          // Ajouter l'événement pour ce jour
          this.calendarEvents[dayKey].push({
            id: leave.id,
            type: leave.leaveType,
            status: leave.status,
            halfDay:
              leave.halfDay &&
              (currentDate.getTime() === startDate.getTime() ||
                currentDate.getTime() === endDate.getTime()),
            reason: leave.reason,
          });
        }

        // Passer au jour suivant
        currentDate.setDate(currentDate.getDate() + 1);
      }
    });
  }

  previousMonth(): void {
    if (this.currentMonth === 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else {
      this.currentMonth--;
    }
    this.loadLeaves();
  }

  nextMonth(): void {
    if (this.currentMonth === 11) {
      this.currentMonth = 0;
      this.currentYear++;
    } else {
      this.currentMonth++;
    }
    this.loadLeaves();
  }

  formatDateForApi(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  getLeaveTypeColor(type: string): string {
    const colorMap: { [key: string]: string } = {
      ANNUAL_LEAVE: 'bg-blue-100 text-blue-800 border border-blue-200',
      SICK_LEAVE: 'bg-red-100 text-red-800 border border-red-200',
      UNJUSTIFIED_ABSENCE:
        'bg-red-600 text-white font-bold border-2 border-red-800', // ROUGE VIF
      MATERNITY_LEAVE: 'bg-pink-100 text-pink-800 border border-pink-200',
      PATERNITY_LEAVE: 'bg-purple-100 text-purple-800 border border-purple-200',
      UNPAID_LEAVE: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
      BEREAVEMENT_LEAVE: 'bg-gray-100 text-gray-800 border border-gray-200',
      MARRIAGE_LEAVE: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
      TRAINING_LEAVE: 'bg-green-100 text-green-800 border border-green-200',
      SABBATICAL_LEAVE:
        'bg-orange-100 text-orange-800 border border-orange-200',
      OTHER: 'bg-gray-100 text-gray-800 border border-gray-200',
    };
    return colorMap[type] || 'bg-gray-100 text-gray-800 border border-gray-200';
  }

  getShortLeaveType(type: string): string {
    const typeMap: { [key: string]: string } = {
      ANNUAL_LEAVE: 'CP',
      SICK_LEAVE: 'M',
      UNJUSTIFIED_ABSENCE: '⚠️ ABS', // Marquage visible
      MATERNITY_LEAVE: 'MAT',
      PATERNITY_LEAVE: 'PAT',
      UNPAID_LEAVE: 'SS',
      BEREAVEMENT_LEAVE: 'DC',
      MARRIAGE_LEAVE: 'MR',
      TRAINING_LEAVE: 'FOR',
      SABBATICAL_LEAVE: 'SAB',
      OTHER: 'AUT',
    };
    return typeMap[type] || type;
  }

  getStatusBadge(status: string): string {
    const statusMap: { [key: string]: string } = {
      PENDING: 'bg-yellow-100 text-yellow-800 text-xs px-1 rounded',
      APPROVED: 'bg-green-100 text-green-800 text-xs px-1 rounded',
      REJECTED: 'bg-red-100 text-red-800 text-xs px-1 rounded',
      CANCELLED: 'bg-gray-100 text-gray-800 text-xs px-1 rounded',
      IN_PROGRESS: 'bg-blue-100 text-blue-800 text-xs px-1 rounded',
      COMPLETED: 'bg-green-100 text-green-800 text-xs px-1 rounded',
    };
    return (
      statusMap[status] || 'bg-gray-100 text-gray-800 text-xs px-1 rounded'
    );
  }

  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      PENDING: 'En attente',
      APPROVED: 'Approuvé',
      REJECTED: 'Rejeté',
      CANCELLED: 'Annulé',
      IN_PROGRESS: 'En cours',
      COMPLETED: 'Terminé',
    };
    return statusMap[status] || status;
  }
}
