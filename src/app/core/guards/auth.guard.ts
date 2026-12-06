import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot, CanActivate, CanActivateChild, Router, RouterStateSnapshot, UrlTree
} from '@angular/router';

import { AuthService } from '../services/auth.service';

/**
 * Protects pages that need a logged-in user.
 * Optional role check: route `data: { roles: ['ADMIN'] }`.
 */
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    if (!this.authService.isLoggedIn()) {
      return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }

    const roles: string[] = route.data && route.data.roles;
    if (roles && roles.length && !this.authService.hasRole(...roles)) {
      return this.router.createUrlTree(['/dashboard']);
    }
    return true;
  }

  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.canActivate(route, state);
  }
}

/** Keeps logged-in users away from the login page. */
@Injectable({ providedIn: 'root' })
export class GuestGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    return this.authService.isLoggedIn() ? this.router.createUrlTree(['/dashboard']) : true;
  }
}
