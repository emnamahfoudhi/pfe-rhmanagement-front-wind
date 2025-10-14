// role.service.ts
import { Injectable } from '@angular/core';
import { TokenService } from '../token.service';

@Injectable({
  providedIn: 'root',
})
export class RoleService {
  constructor(private tokenService: TokenService) {}

  // Vérifier si l'utilisateur a un rôle spécifique
  hasRole(role: string): boolean {
    const user = this.tokenService.getUser();
    return user && user.roles && user.roles.includes(role);
  }

  // Vérifier si l'utilisateur est un administrateur
  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  // Vérifier si l'utilisateur est un employé
  isEmployee(): boolean {
    return this.hasRole('EMPLOYEE');
  }

  // Obtenir tous les rôles de l'utilisateur
  getRoles(): string[] {
    const user = this.tokenService.getUser();
    return user && user.roles ? user.roles : [];
  }
}
