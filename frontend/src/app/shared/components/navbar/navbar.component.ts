import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    RouterLink, RouterLinkActive,
    MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule,
  ],
  template: `
    <mat-toolbar color="primary" class="navbar">
      <a routerLink="/home" class="brand">
        <img src="assets/images/logo.png" alt="RateFilm" class="brand-logo">
        <span>RateFilm</span>
      </a>

      <span class="rf-spacer"></span>

      <nav class="nav-links">
        <a mat-button routerLink="/home" routerLinkActive="active">Inicio</a>
        <a mat-button routerLink="/media" routerLinkActive="active">Explorar</a>
        @if (auth.isLoggedIn()) {
          <a mat-button routerLink="/my-list" routerLinkActive="active">Mi Lista</a>
        }
      </nav>

      @if (auth.isLoggedIn()) {
        <button mat-icon-button [matMenuTriggerFor]="userMenu" aria-label="Menú de usuario">
          <mat-icon>account_circle</mat-icon>
        </button>
        <mat-menu #userMenu="matMenu">
          <button mat-menu-item routerLink="/profile">
            <mat-icon>person</mat-icon>
            <span>Mi perfil</span>
          </button>
          <button mat-menu-item (click)="logout()">
            <mat-icon>logout</mat-icon>
            <span>Cerrar sesión</span>
          </button>
        </mat-menu>
      } @else {
        <a mat-button routerLink="/auth/login">Entrar</a>
        <a mat-raised-button color="accent" routerLink="/auth/register">Registrarse</a>
      }
    </mat-toolbar>
  `,
  styles: [`
    .navbar { position: sticky; top: 0; z-index: 1000; }
    .brand {
      display: flex; align-items: center; gap: 8px;
      color: inherit; text-decoration: none; font-size: 1.2rem; font-weight: 500;
    }
    .brand-logo {
      width: 34px;
      height: 34px;
      object-fit: contain;
      border-radius: 8px;
      background: #ffffff;
      padding: 3px;
    }
    .nav-links { display: flex; gap: 4px; }
    a.active { background: rgba(255,255,255,0.15); border-radius: 4px; }
  `],
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private router = inject(Router);

  logout() {
    this.auth.logout();
  }
}
