import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) {
    return true;
  }
  return router.createUrlTree(['/login']);
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasRole('admin')) {
    return true;
  }
  if (auth.hasRole('company')) {
    return router.createUrlTree(['/company']);
  }
  return router.createUrlTree(['/student']);
};

export const studentGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasRole('student')) {
    return true;
  }
  if (auth.hasRole('admin')) {
    return router.createUrlTree(['/admin']);
  }
  if (auth.hasRole('company')) {
    return router.createUrlTree(['/company']);
  }
  return router.createUrlTree(['/login']);
};

export const studentToolsGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasRole('student', 'admin')) {
    return true;
  }
  if (auth.hasRole('company')) {
    return router.createUrlTree(['/company']);
  }
  return router.createUrlTree(['/login']);
};

export const roleEntryGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasRole('admin')) {
    return router.createUrlTree(['/admin']);
  }
  if (auth.hasRole('company')) {
    return router.createUrlTree(['/company']);
  }
  if (auth.hasRole('student')) {
    return router.createUrlTree(['/student']);
  }
  return true;
};

export const companyGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasRole('company', 'admin')) {
    return true;
  }
  if (state.url === '/company' || state.url.startsWith('/company/')) {
    return true;
  }
  if (auth.hasRole('student')) {
    return router.createUrlTree(['/student']);
  }
  return router.createUrlTree(['/login']);
};
