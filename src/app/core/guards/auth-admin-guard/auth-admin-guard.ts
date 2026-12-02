import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../service/authservice/authservice';

export const AuthAdminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.tienePermiso('funciones.ver')) {
    return true;
  }

  console.log('No tenés permiso para acceder a esta ruta');

  return router.parseUrl('/inicio');
};