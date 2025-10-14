// admin.guard.ts
import { CanActivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { RoleService } from '../../services/services/role.service';


export const adminGuard: CanActivateFn = (route, state) => {
  const roleService = inject(RoleService);
  const router = inject(Router);

  if (roleService.isAdmin()) {
    return true;
  }

  // Rediriger vers la page non autorisée ou le dashboard employé
  router.navigate(['/unauthorized']);
  return false;
};
