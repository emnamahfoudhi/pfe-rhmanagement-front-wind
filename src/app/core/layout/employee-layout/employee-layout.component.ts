// employee-layout.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth-wrapper-service';
import { RoleService } from '../../../services/services/role.service';
import { EmployeeNavbarComponent } from '../../../shared/components/employee-navbar/employee-navbar.component';
import { EmployeeSidebarComponent } from '../../../shared/components/employee-sidebar/employee-sidebar.component';
import { ChatbotComponent } from '../../../features/chatbot/chatbot.component';

@Component({
  selector: 'app-employee-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, EmployeeNavbarComponent, EmployeeSidebarComponent, ChatbotComponent],
  templateUrl: './employee-layout.component.html',
  styleUrl: './employee-layout.component.css'
})
export class EmployeeLayoutComponent implements OnInit {
  isSidebarOpen = true;
  user: any;
  isEmployee: boolean = false;

  constructor(
    private authService: AuthService,
    private roleService: RoleService
  ) {}

  ngOnInit() {
    this.user = this.authService.getUser();
    this.isEmployee = this.roleService.isEmployee();
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
