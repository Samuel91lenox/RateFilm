import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatChipsModule } from '@angular/material/chips';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MediaService } from '../../../core/services/media.service';
import { MediaSearchItem } from '../../../core/models/media.model';

@Component({
  selector: 'app-media-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatSelectModule, MatProgressSpinnerModule,
    MatPaginatorModule, MatChipsModule,
  ],
  template: `
    <div class="rf-page rf-container">
      <h1 class="page-title">
        <mat-icon>explore</mat-icon>
        Explorar contenido
      </h1>

      <!-- Buscador -->
      <div class="search-bar">
        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Buscar película o serie...</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [formControl]="searchCtrl" autocomplete="off">
          @if (searchCtrl.value) {
            <button mat-icon-button matSuffix (click)="searchCtrl.reset()">
              <mat-icon>close</mat-icon>
            </button>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="type-select">
          <mat-label>Tipo</mat-label>
          <mat-select [formControl]="typeCtrl">
            <mat-option value="">Todos</mat-option>
            <mat-option value="movie">Películas</mat-option>
            <mat-option value="series">Series</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <!-- Resultados -->
      @if (loading()) {
        <div class="loading-center">
          <mat-progress-spinner mode="indeterminate" diameter="56"></mat-progress-spinner>
        </div>
      } @else if (error()) {
        <div class="error-state">
          <mat-icon>error_outline</mat-icon>
          <p>{{ error() }}</p>
        </div>
      } @else if (results().length > 0) {
        <div class="results-header">
          <span class="text-muted">{{ totalResults() }} resultados para "{{ lastQuery() }}"</span>
        </div>
        <div class="media-grid">
          @for (item of results(); track item.imdbID) {
            <a [routerLink]="['/media', item.imdbID]" class="card-link">
              <div class="search-card rf-card">
                @if (item.Poster && item.Poster !== 'N/A') {
                  <img [src]="item.Poster" [alt]="item.Title" class="card-poster" loading="lazy">
                } @else {
                  <div class="poster-ph"><mat-icon>movie</mat-icon></div>
                }
                <div class="card-info">
                  <h3 class="card-title">{{ item.Title }}</h3>
                  <p class="text-muted">{{ item.Year }} · {{ item.Type === 'series' ? 'Serie' : 'Película' }}</p>
                  <div class="rating-row">
                    <mat-icon class="star-icon">star</mat-icon>
                    <span class="avg">{{ item.rating_stats?.avg_score != null ? item.rating_stats?.avg_score + '/10' : '-/10' }}</span>
                    <span class="votes text-muted">({{ item.rating_stats?.total_votes ?? 0 }} votos)</span>
                  </div>
                </div>
              </div>
            </a>
          }
        </div>

        @if (totalResults() > pageSize) {
          <mat-paginator
            [length]="totalResults()"
            [pageSize]="pageSize"
            [pageIndex]="currentPage() - 1"
            [hidePageSize]="true"
            (page)="onPageChange($event)"
          />
        }
      } @else if (lastQuery()) {
        <div class="empty-state">
          <mat-icon>search_off</mat-icon>
          <p>No se encontraron resultados para "{{ lastQuery() }}"</p>
        </div>
      } @else {
        <div class="empty-state">
          <mat-icon>movie_filter</mat-icon>
          <p>Introduce un término de búsqueda para comenzar</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .page-title { display: flex; align-items: center; gap: 8px; margin-bottom: 24px; }

    .search-bar { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
    .search-field { flex: 1; min-width: 280px; }
    .type-select { width: 160px; }

    .results-header { margin-bottom: 12px; }

    .media-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 16px;
    }

    .card-link { text-decoration: none; color: inherit; }
    .search-card {
      cursor: pointer; overflow: hidden;
      transition: transform 0.2s;
      &:hover { transform: translateY(-4px); }
    }
    .card-poster { width: 100%; height: 250px; object-fit: cover; display: block; }
    .poster-ph {
      width: 100%; height: 250px;
      display: flex; align-items: center; justify-content: center;
      background: var(--rf-surface-2);
      mat-icon { font-size: 56px; color: var(--rf-text-muted); }
    }
    .card-info { padding: 8px 12px 12px; }
    .card-title { font-size: 0.9rem; margin: 0 0 4px; font-weight: 500;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rating-row { display: flex; align-items: center; gap: 4px; margin-top: 4px; }
    .star-icon { color: var(--rf-star-filled); font-size: 18px; width: 18px; height: 18px; }
    .avg { font-weight: 600; font-size: 0.9rem; }
    .votes { font-size: 0.75rem; }

    .loading-center { display: flex; justify-content: center; padding: 64px; }

    .empty-state, .error-state {
      text-align: center; padding: 64px 16px;
      mat-icon { font-size: 56px; width: 56px; height: 56px; color: var(--rf-text-muted); }
      p { color: var(--rf-text-muted); }
    }
    .error-state mat-icon { color: #f44336; }
  `],
})
export class MediaListComponent implements OnInit {
  private mediaSvc = inject(MediaService);

  searchCtrl = new FormControl('');
  typeCtrl   = new FormControl('');

  results      = signal<MediaSearchItem[]>([]);
  totalResults = signal(0);
  loading      = signal(false);
  error        = signal<string | null>(null);
  lastQuery    = signal('');
  currentPage  = signal(1);
  readonly pageSize = 20;

  ngOnInit() {
    this.searchCtrl.valueChanges.pipe(
      debounceTime(500),
      distinctUntilChanged(),
    ).subscribe(() => {
      this.currentPage.set(1);
      this.doSearch();
    });

    this.typeCtrl.valueChanges.subscribe(() => {
      this.currentPage.set(1);
      this.doSearch();
    });
  }

  onPageChange(event: PageEvent) {
    this.currentPage.set(event.pageIndex + 1);
    this.doSearch();
  }

  private doSearch() {
    const q = this.searchCtrl.value?.trim();
    if (!q || q.length < 2) {
      this.results.set([]);
      this.totalResults.set(0);
      this.lastQuery.set(q || '');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.lastQuery.set(q);

    this.mediaSvc.search(q, this.typeCtrl.value || undefined, this.currentPage()).subscribe({
      next: (data) => {
        this.results.set(data.results);
        this.totalResults.set(data.totalResults);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.error || 'Error al buscar. Verifica tu configuración de TMDB.');
        this.loading.set(false);
      },
    });
  }
}
