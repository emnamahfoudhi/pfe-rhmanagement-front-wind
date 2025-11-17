// auth.service.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { TokenService } from './token.service';
import { AuthenticationResponse } from './models/authentication-response';
import { AuthenticationService } from './services/authentication.service';
import { AuthenticationRequest } from './models/authentication-request';
import { UserDto } from './models/user-dto';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor(
    private authenticationService: AuthenticationService,
    private tokenService: TokenService,
    private router: Router
  ) { }

  login(username: string, password: string): Observable<AuthenticationResponse> {
    let param: AuthenticationRequest = {
      email: username,
      password: password
    };

    return this.authenticationService.authenticate({ body: param })
      .pipe(
        tap(response => {
          this.tokenService.saveToken(response.token!);

          // Sauvegarder les informations utilisateur avec les rôles ET l'employeeId
          const userInfo = {
            email: response.email,
            fullName: response.fullName,
            roles: response.roles,
            employeeId: response.employeeId  // ✅ AJOUT DE L'EMPLOYEEID
          };

          this.tokenService.saveUser(userInfo);
        })
      );
  }

  logout(): Observable<void> {
    let authHeader = this.tokenService.getToken();
    return this.authenticationService.logout({
      Authorization: `Bearer ${authHeader}`
    })
      .pipe(
        tap(() => {
          this.tokenService.clearStorage();
          this.router.navigate(['/login']);
        })
      );
  }

  getCurrentUser(): Observable<UserDto> {
    return this.authenticationService.getCurrentUser();
  }

  isAuthenticated(): boolean {
    return this.tokenService.isAuthenticated();
  }

  getUser(): any {
    return this.tokenService.getUser();
  }

  // Méthode pour rediriger en fonction du rôle
  redirectBasedOnRole(): void {
    const user = this.getUser();

    if (!user || !user.roles) {
      this.router.navigate(['/login']);
      return;
    }

    if (user.roles.includes('ADMIN')) {
      this.router.navigate(['/admin/dashboard']);
    } else if (user.roles.includes('EMPLOYEE')) {
      this.router.navigate(['/employee/dashboard']);
    } else {
      // Redirection par défaut
      this.router.navigate(['/dashboard']);
    }
  }
}
