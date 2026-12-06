import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, finalize, map, tap } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse, LoginRequest, TokenResponse, UserDetail } from '../models/auth.model';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly authUrl = environment.apiUrl + '/auth';

  private currentUserSubject: BehaviorSubject<UserDetail | null>;
  /** Emits the logged-in user (null when logged out). Use with the async pipe or subscribe. */
  public currentUser$: Observable<UserDetail | null>;

  constructor(
    private http: HttpClient,
    private router: Router,
    private tokenStorage: TokenStorageService
  ) {
    this.currentUserSubject = new BehaviorSubject<UserDetail | null>(this.tokenStorage.getUser());
    this.currentUser$ = this.currentUserSubject.asObservable();
  }

  get currentUser(): UserDetail | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.tokenStorage.getAccessToken();
  }

  hasRole(...roleCodes: string[]): boolean {
    const user = this.currentUser;
    if (!user || !user.role) {
      return false;
    }
    return roleCodes.some(code => code.toUpperCase() === (user.role.code || '').toUpperCase());
  }

  /** POST /auth/login */
  login(request: LoginRequest): Observable<UserDetail> {
    return this.http.post<ApiResponse<TokenResponse>>(this.authUrl + '/login', request).pipe(
      map(res => res.data),
      tap(data => {
        this.tokenStorage.saveTokens(data);
        this.currentUserSubject.next(data.user);
      }),
      map(data => data.user)
    );
  }

  /** POST /auth/refresh. Used by the interceptor when the access token has expired. */
  refreshToken(): Observable<TokenResponse> {
    return this.http.post<ApiResponse<TokenResponse>>(this.authUrl + '/refresh', {
      refreshToken: this.tokenStorage.getRefreshToken()
    }).pipe(
      map(res => res.data),
      tap(data => {
        this.tokenStorage.saveTokens(data);
        this.currentUserSubject.next(data.user);
      })
    );
  }

  /** GET /auth/me. Reloads the user detail from the server. */
  loadCurrentUser(): Observable<UserDetail> {
    return this.http.get<ApiResponse<UserDetail>>(this.authUrl + '/me').pipe(
      map(res => res.data),
      tap(user => {
        this.tokenStorage.saveUser(user);
        this.currentUserSubject.next(user);
      })
    );
  }

  /** POST /auth/logout, then clears the local session even if the API call fails. */
  logout(): void {
    if (!this.isLoggedIn()) {
      this.clearSession();
      return;
    }
    this.http.post(this.authUrl + '/logout', {}).pipe(
      catchError(() => of(null)),
      finalize(() => this.clearSession())
    ).subscribe();
  }

  /** Drops tokens locally and goes to the login page. */
  clearSession(returnUrl?: string): void {
    this.tokenStorage.clear();
    this.currentUserSubject.next(null);
    const extras = returnUrl ? { queryParams: { returnUrl: returnUrl } } : {};
    this.router.navigate(['/login'], extras);
  }
}
