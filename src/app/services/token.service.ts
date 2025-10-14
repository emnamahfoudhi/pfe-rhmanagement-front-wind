import { Injectable } from '@angular/core';
import { jwtDecode, JwtPayload } from 'jwt-decode';

// token.service.ts
@Injectable({
  providedIn: 'root'
})
export class TokenService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'current_user';

  constructor() { }

  saveToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  saveUser(user: any): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  getUser(): any {
    const user = localStorage.getItem(this.USER_KEY);
    return user ? JSON.parse(user) : null;
  }

  removeUser(): void {
    localStorage.removeItem(this.USER_KEY);
  }

  clearStorage(): void {
    this.removeToken();
    this.removeUser();
  }

  isTokenValid(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const decoded = jwtDecode<JwtPayload>(token);
      const now = Date.now() / 1000;
      return decoded.exp !== undefined && decoded.exp > now;
    } catch {
      return false;
    }
  }

  isAuthenticated(): boolean {
    return this.isTokenValid();
  }
  getDecodedToken(): any {
    const token = this.getToken();
    if (!token) return null;

    try {
      return jwtDecode(token);
    } catch {
      return null;
    }
  }

  // MÉTHODE CORRIGÉE POUR L'ID
  getUserId(): number | null {
    const user = this.getUser();
    console.log('🔍 User object in getUserId:', user); // Debug

    if (user) {
      // Essayer dans cet ordre :
      if (user.id && !isNaN(Number(user.id))) {
        return Number(user.id);
      }
      if (user.employeeId && !isNaN(Number(user.employeeId))) {
        return Number(user.employeeId);
      }
      if (user.userId && !isNaN(Number(user.userId))) {
        return Number(user.userId);
      }
    }

    // Fallback: essayer depuis le token décodé
    const decodedToken = this.getDecodedToken();
    if (decodedToken) {
      if (decodedToken.id && !isNaN(Number(decodedToken.id))) {
        return Number(decodedToken.id);
      }
      if (decodedToken.userId && !isNaN(Number(decodedToken.userId))) {
        return Number(decodedToken.userId);
      }
      if (decodedToken.sub && !isNaN(Number(decodedToken.sub))) {
        return Number(decodedToken.sub);
      }
    }

    console.error('❌ Aucun ID utilisateur valide trouvé:', user);
    return null;
  }

  // NOUVELLE MÉTHODE POUR RÉCUPÉRER L'EMPLOYÉ ID SPÉCIFIQUE
  getEmployeeId(): number | null {
    const user = this.getUser();
    console.log('🔍 User object in getEmployeeId:', user); // Debug

    if (user) {
      if (user.employeeId && !isNaN(Number(user.employeeId))) {
        return Number(user.employeeId);
      }
      // Si l'employé est imbriqué dans l'objet user
      if (user.employee && user.employee.id && !isNaN(Number(user.employee.id))) {
        return Number(user.employee.id);
      }
    }

    // Essayer depuis le token
    const decodedToken = this.getDecodedToken();
    if (decodedToken?.employeeId && !isNaN(Number(decodedToken.employeeId))) {
      return Number(decodedToken.employeeId);
    }

    console.warn('⚠️ Aucun employeeId trouvé');
    return null;
  }
}
