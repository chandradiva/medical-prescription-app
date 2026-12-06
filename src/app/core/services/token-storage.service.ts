import { Injectable } from '@angular/core';
import { TokenResponse, UserDetail } from '../models/auth.model';

const ACCESS_TOKEN_KEY = 'mp_access_token';
const REFRESH_TOKEN_KEY = 'mp_refresh_token';
const USER_KEY = 'mp_user';

/** Keeps the tokens and the logged-in user in localStorage so a page reload keeps the session. */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {

  saveTokens(res: TokenResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, res.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
    if (res.user) {
      this.saveUser(res.user);
    }
  }

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  saveUser(user: UserDetail): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  getUser(): UserDetail | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UserDetail;
    } catch (e) {
      return null;
    }
  }

  clear(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
