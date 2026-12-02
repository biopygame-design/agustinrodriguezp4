
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../service/authservice/authservice';

export const permisoGuard: CanActivateFn = (route) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const permiso = route.data?.['permiso'] as string;

  if (authService.tienePermiso(permiso)) {
    return true;
  }

  console.log('No tenés permiso para acceder a esta ruta:', permiso);

  return router.parseUrl('/inicio');
};
