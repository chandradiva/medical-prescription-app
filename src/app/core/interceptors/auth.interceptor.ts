import { Injectable } from '@angular/core';
import {
  HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest
} from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { TokenStorageService } from '../services/token-storage.service';

/**
 * 1. Adds "Authorization: Bearer <accessToken>" to every request sent to the API.
 * 2. On 401, calls /auth/refresh once (other requests wait), then retries with the new token.
 * 3. If the refresh fails, clears the session and sends the user to /login.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private isRefreshing = false;
  /** null = refresh in progress, '' = refresh failed, otherwise the new access token. */
  private refreshedToken$ = new BehaviorSubject<string | null>(null);

  constructor(
    private authService: AuthService,
    private tokenStorage: TokenStorageService,
    private router: Router
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.isApiRequest(req) || this.isPublicRequest(req)) {
      return next.handle(req);
    }

    const token = this.tokenStorage.getAccessToken();
    return next.handle(this.withToken(req, token)).pipe(
      catchError(err => {
        if (err instanceof HttpErrorResponse && err.status === 401 && this.tokenStorage.getRefreshToken()) {
          return this.handle401(req, next);
        }
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.authService.clearSession(this.router.url);
        }
        return throwError(err);
      })
    );
  }

  private handle401(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshedToken$.next(null);

      return this.authService.refreshToken().pipe(
        switchMap(res => {
          this.isRefreshing = false;
          this.refreshedToken$.next(res.accessToken);
          return next.handle(this.withToken(req, res.accessToken));
        }),
        catchError(err => {
          this.isRefreshing = false;
          this.refreshedToken$.next('');
          this.authService.clearSession(this.router.url);
          return throwError(err);
        })
      );
    }

    // A refresh is already running: wait for it, then retry with the new token.
    return this.refreshedToken$.pipe(
      filter(token => token !== null),
      take(1),
      switchMap(token => token
        ? next.handle(this.withToken(req, token))
        : throwError(new HttpErrorResponse({ status: 401, statusText: 'Session expired' })))
    );
  }

  private withToken(req: HttpRequest<any>, token: string | null): HttpRequest<any> {
    return token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req;
  }

  private isApiRequest(req: HttpRequest<any>): boolean {
    return req.url.indexOf(environment.apiUrl) === 0;
  }

  /** Public API paths (no token sent). Keep in sync with PUBLIC_PATHS in the API's SecurityConfig. */
  private static readonly PUBLIC_PATHS = ['/auth/login', '/auth/refresh', '/users/register', '/lovs'];

  private isPublicRequest(req: HttpRequest<any>): boolean {
    const path = req.url.substring(environment.apiUrl.length).split('?')[0];
    return AuthInterceptor.PUBLIC_PATHS.some(p => path === p || path.indexOf(p + '/') === 0);
  }
}
