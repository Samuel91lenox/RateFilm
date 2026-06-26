import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MediaService } from '../../core/services/media.service';
import { MediaCardComponent } from '../../shared/components/media-card/media-card.component';
import { Media } from '../../core/models/media.model';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatButtonModule, MatIconModule, MatTabsModule, MatProgressSpinnerModule,
    MediaCardComponent,
  ],
  template: `
    <div class="home-page">
      <!-- Hero -->
      <section class="hero">
        <div class="hero-content rf-container">
          <img src="assets/images/logo_Ratefilm.png" alt="RateFilm" class="hero-logo">
          <p class="hero-subtitle">
            Puntúa y comenta tus películas y series favoritas.<br>
            Descubre qué está valorando la comunidad.
          </p>
          @if (!auth.isLoggedIn()) {
            <div class="hero-actions">
              <a mat-raised-button color="accent" routerLink="/auth/register">
                <mat-icon>how_to_reg</mat-icon>
                Únete gratis
              </a>
              <a mat-stroked-button routerLink="/media">
                <mat-icon>explore</mat-icon>
                Explorar
              </a>
            </div>
          } @else {
            <a mat-raised-button color="accent" routerLink="/media">
              <mat-icon>search</mat-icon>
              Buscar películas y series
            </a>
          }
        </div>
      </section>

      <!-- Trending -->
      <section class="rf-container trending-section">
        <h2 class="section-title">
          <mat-icon>trending_up</mat-icon>
          Más valorados por la comunidad
        </h2>

        <mat-tab-group (selectedTabChange)="onTabChange($event.index)">
          <mat-tab label="Películas"></mat-tab>
          <mat-tab label="Series"></mat-tab>
        </mat-tab-group>

        @if (loading()) {
          <div class="loading-center">
            <mat-progress-spinner mode="indeterminate" diameter="48"></mat-progress-spinner>
          </div>
        } @else if (trending().length === 0) {
          <div class="empty-state">
            <mat-icon>movie_filter</mat-icon>
            <p>Aún no hay valoraciones. ¡Sé el primero en puntuar!</p>
            <a mat-raised-button color="primary" routerLink="/media">Explorar contenido</a>
          </div>
        } @else {
          <div class="media-grid">
            @for (item of trending(); track item.imdb_id) {
              <app-media-card [media]="item" />
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .home-page { padding-bottom: 48px; }

    .hero {
      background: linear-gradient(135deg, #050506 0%, #1a090d 50%, #050506 100%);
      padding: 80px 16px;
      text-align: center;
      border-bottom: 1px solid var(--rf-border);
    }
    .hero-logo {
      width: min(560px, 92%);
      height: auto;
      margin: 0 auto 16px;
      display: block;
      filter: drop-shadow(0 10px 30px rgba(0, 0, 0, 0.45));
    }
    .accent { color: var(--rf-accent); }
    .hero-subtitle {
      font-size: 1.1rem; color: var(--rf-text-muted);
      margin: 0 0 32px; line-height: 1.6;
    }
    .hero-actions { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; }

    .trending-section { margin-top: 48px; }
    .section-title {
      display: flex; align-items: center; gap: 8px;
      font-size: 1.4rem; margin-bottom: 16px;
    }

    .media-grid {
      display: flex; flex-wrap: wrap; gap: 16px;
      margin-top: 24px;
    }

    .loading-center {
      display: flex; justify-content: center; padding: 48px;
    }

    .empty-state {
      text-align: center; padding: 64px 16px;
      mat-icon { font-size: 64px; width: 64px; height: 64px; color: var(--rf-text-muted); }
      p { color: var(--rf-text-muted); margin: 16px 0; }
    }
  `],
})
export class HomeComponent implements OnInit {
  readonly auth     = inject(AuthService);
  private mediaSvc  = inject(MediaService);

  trending = signal<Media[]>([]);
  loading  = signal(false);
  activeType = 'movie';

  ngOnInit() {
    this.loadTrending();
  }

  onTabChange(index: number) {
    this.activeType = index === 0 ? 'movie' : 'series';
    this.loadTrending();
  }

  private loadTrending() {
    this.loading.set(true);
    this.mediaSvc.getTrending(this.activeType).subscribe({
      next: (data) => { this.trending.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
