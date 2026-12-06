import { Component, OnDestroy, OnInit, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Observable } from 'rxjs';
import { navItems } from '../../_nav';
import { AuthService } from '../../core/services/auth.service';
import { UserDetail } from '../../core/models/auth.model';


@Component({
  selector: 'app-dashboard',
  templateUrl: './default-layout.component.html'
})
export class DefaultLayoutComponent implements OnInit, OnDestroy {
  public navItems = navItems;
  public sidebarMinimized = true;
  private changes: MutationObserver;
  public element: HTMLElement;
  public currentUser$: Observable<UserDetail | null>;

  constructor(private authService: AuthService, @Inject(DOCUMENT) _document?: any) {
    this.currentUser$ = this.authService.currentUser$;

    this.changes = new MutationObserver((mutations) => {
      this.sidebarMinimized = _document.body.classList.contains('sidebar-minimized');
    });
    this.element = _document.body;
    this.changes.observe(<Element>this.element, {
      attributes: true,
      attributeFilter: ['class']
    });
  }

  ngOnInit(): void {
    // Validate the stored session and refresh the user detail (GET /auth/me).
    // An expired access token is refreshed automatically by the AuthInterceptor.
    this.authService.loadCurrentUser().subscribe(() => {}, () => {});
  }

  logout(): void {
    this.authService.logout();
  }

  ngOnDestroy(): void {
    this.changes.disconnect();
  }
}
