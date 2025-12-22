// employee-dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './employee-dashboard.component.html',
  styleUrls: ['./employee-dashboard.component.css'],
})
export class EmployeeDashboardComponent implements OnInit {
  constructor(private router: Router) {}

  ngOnInit(): void {
    // Redirection automatique vers le profil après un court délai
    // Cela permet au système d'authentification de se stabiliser après le login
    setTimeout(() => {
      this.router.navigate(['/employee/profile'], { replaceUrl: true });
    }, 100);
  }
}
