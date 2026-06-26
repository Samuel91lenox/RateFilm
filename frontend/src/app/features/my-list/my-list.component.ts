import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { WatchlistService } from '../../core/services/watchlist.service';
import { WatchlistItem } from '../../core/models/watchlist.model';

type WatchlistTab = 'movie' | 'series';
type WatchlistStatusFilter = 'all' | 'watched' | 'pending' | 'in-progress' | 'completed';

@Component({
  selector: 'app-my-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTabsModule,
  ],
  template: `
    <div class="rf-page rf-container">
      <h1 class="page-title">
        <mat-icon>playlist_play</mat-icon>
        Mi Lista
      </h1>

      @if (loading()) {
        <div class="loading-wrap">
          <mat-progress-spinner mode="indeterminate" diameter="44"></mat-progress-spinner>
        </div>
      } @else if (items().length === 0) {
        <div class="empty-state rf-card">
          <mat-icon>movie_filter</mat-icon>
          <h2>Tu lista está vacía</h2>
          <p class="text-muted">Añade películas y series desde su ficha para llevar seguimiento.</p>
          <a mat-raised-button color="primary" routerLink="/media">Explorar contenido</a>
        </div>
      } @else {
        <div class="filters-bar rf-card">
          <div class="tab-switcher">
            <button mat-button [class.is-active]="activeTab() === 'movie'" (click)="setActiveTab('movie')">
              Películas ({{ movieItems().length }})
            </button>
            <button mat-button [class.is-active]="activeTab() === 'series'" (click)="setActiveTab('series')">
              Series ({{ seriesItems().length }})
            </button>
          </div>

          <div class="status-filters">
            @for (filter of availableStatusFilters(); track filter.value) {
              <button mat-stroked-button [class.is-active]="statusFilter() === filter.value" (click)="setStatusFilter(filter.value)">
                {{ filter.label }}
              </button>
            }
          </div>
        </div>

        @if (filteredItems().length === 0) {
          <div class="empty-state rf-card compact-empty">
            <mat-icon>filter_alt_off</mat-icon>
            <h2>No hay resultados para ese filtro</h2>
            <p class="text-muted">Prueba con otra pestaña o cambia el estado seleccionado.</p>
          </div>
        } @else {
        <div class="grid">
          @for (item of filteredItems(); track item.id) {
            <mat-card class="item-card rf-card">
              <a [routerLink]="['/media', item.imdb_id]" class="card-link">
                @if (item.poster_url) {
                  <img [src]="item.poster_url" [alt]="item.title" class="poster" loading="lazy">
                } @else {
                  <div class="poster-ph"><mat-icon>movie</mat-icon></div>
                }
              </a>

              <div class="content">
                <a [routerLink]="['/media', item.imdb_id]" class="title-link">
                  <h3>{{ item.title }}</h3>
                </a>
                <p class="text-muted meta">
                  <span>{{ item.type === 'series' ? 'Serie' : 'Película' }}</span>
                  @if (item.year) { <span>· {{ item.year }}</span> }
                </p>

                @if (item.type === 'series') {
                  <div class="series-progress-visual">
                    <div class="progress-head">
                      <span>Progreso</span>
                      <strong>{{ getSeriesProgressLabel(item) }}</strong>
                    </div>
                    <div class="progress-track" aria-hidden="true">
                      <div class="progress-fill" [style.width.%]="getSeriesProgressPercent(item)"></div>
                    </div>
                    <p class="progress-caption text-muted">
                      {{ getSeriesProgressCaption(item) }}
                    </p>
                  </div>

                  <div class="progress-edit">
                    <label>
                      Temporada
                      <input
                        type="number"
                        min="1"
                        [ngModel]="item.current_season || 1"
                        (ngModelChange)="updateLocalSeriesProgress(item.id, 'season', $event)"
                      >
                    </label>
                    <label>
                      Episodio
                      <input
                        type="number"
                        min="1"
                        [ngModel]="item.current_episode || 1"
                        (ngModelChange)="updateLocalSeriesProgress(item.id, 'episode', $event)"
                      >
                    </label>
                    <button mat-stroked-button color="primary" (click)="saveSeriesProgress(item)">
                      Guardar progreso
                    </button>
                  </div>
                } @else {
                  <div class="movie-state-row">
                    <p class="badge-watched" [class.is-pending]="!item.watched">{{ item.watched ? 'Vista' : 'Pendiente' }}</p>
                    <div class="movie-actions">
                      <button mat-stroked-button [class.is-active]="item.watched" (click)="updateMovieStatus(item, true)">Vista</button>
                      <button mat-stroked-button [class.is-active]="!item.watched" (click)="updateMovieStatus(item, false)">Pendiente</button>
                    </div>
                  </div>
                }

                <button mat-button color="warn" (click)="remove(item)">
                  <mat-icon>remove_circle_outline</mat-icon>
                  Quitar de Mi Lista
                </button>
              </div>
            </mat-card>
          }
        </div>
        }
      }
    </div>
  `,
  styles: [`
    .page-title { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
    .loading-wrap { display: flex; justify-content: center; padding: 64px 0; }
    .empty-state { text-align: center; padding: 36px 20px; }
    .empty-state mat-icon {
      width: 52px;
      height: 52px;
      font-size: 52px;
      color: var(--rf-text-muted);
      margin-bottom: 8px;
    }
    .compact-empty { margin-top: 14px; }

    .filters-bar {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
      padding: 12px 14px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }
    .tab-switcher, .status-filters {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .filters-bar .is-active {
      border-color: var(--rf-accent);
      color: var(--rf-accent);
      background: color-mix(in srgb, var(--rf-accent) 12%, transparent);
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 14px;
    }
    .item-card {
      overflow: hidden;
      display: flex;
      flex-direction: column;
      min-height: 100%;
    }
    .card-link { display: block; }
    .poster {
      width: 100%;
      height: 220px;
      object-fit: cover;
      display: block;
    }
    .poster-ph {
      width: 100%;
      height: 220px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--rf-surface-2);
    }
    .poster-ph mat-icon { font-size: 46px; width: 46px; height: 46px; color: var(--rf-text-muted); }

    .content {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
    }
    .title-link { text-decoration: none; color: inherit; }
    .title-link h3 { margin: 0; font-size: 1.02rem; }
    .meta { margin: 0; font-size: 0.9rem; }

    .progress-edit {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      align-items: end;
    }
    .series-progress-visual {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--rf-surface) 88%, black 12%);
      border: 1px solid color-mix(in srgb, var(--rf-border) 70%, transparent);
    }
    .progress-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.9rem;
    }
    .progress-head strong {
      color: var(--rf-accent);
      font-size: 0.88rem;
    }
    .progress-track {
      width: 100%;
      height: 8px;
      overflow: hidden;
      border-radius: 999px;
      background: color-mix(in srgb, var(--rf-border) 65%, transparent);
    }
    .progress-fill {
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, color-mix(in srgb, var(--rf-accent) 78%, white 10%), var(--rf-accent));
    }
    .progress-caption {
      margin: 0;
      font-size: 0.82rem;
    }
    .progress-edit label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.85rem;
      color: var(--rf-text-muted);
    }
    .progress-edit input {
      width: 100%;
      border: 1px solid color-mix(in srgb, var(--rf-border) 80%, transparent);
      border-radius: 8px;
      background: transparent;
      color: var(--rf-text);
      padding: 8px 10px;
    }
    .progress-edit button { grid-column: 1 / span 2; }

    .badge-watched {
      margin: 0;
      display: inline-flex;
      align-items: center;
      width: fit-content;
      padding: 5px 10px;
      border-radius: 999px;
      color: #0b4;
      border: 1px solid color-mix(in srgb, #0b4 65%, transparent);
      font-size: 0.84rem;
      font-weight: 600;
    }
    .badge-watched.is-pending {
      color: #f59e0b;
      border-color: color-mix(in srgb, #f59e0b 70%, transparent);
    }
    .movie-state-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .movie-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .movie-actions .is-active {
      border-color: var(--rf-accent);
      color: var(--rf-accent);
      background: color-mix(in srgb, var(--rf-accent) 12%, transparent);
    }

    @media (max-width: 640px) {
      .progress-edit { grid-template-columns: 1fr; }
      .progress-edit button { grid-column: auto; }
    }
  `],
})
export class MyListComponent implements OnInit {
  private watchlistSvc = inject(WatchlistService);
  private snack = inject(MatSnackBar);

  items = signal<WatchlistItem[]>([]);
  loading = signal(true);
  activeTab = signal<WatchlistTab>('series');
  statusFilter = signal<WatchlistStatusFilter>('in-progress');

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.watchlistSvc.getMyList().subscribe({
      next: (data) => {
        this.items.set(data);
        this.activeTab.set('series');
        this.statusFilter.set('in-progress');
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snack.open('No se pudo cargar Mi Lista', 'Cerrar', { duration: 3000 });
      },
    });
  }

  movieItems(): WatchlistItem[] {
    return this.items().filter((item) => item.type === 'movie');
  }

  seriesItems(): WatchlistItem[] {
    return this.items().filter((item) => item.type === 'series');
  }

  setActiveTab(tab: WatchlistTab) {
    this.activeTab.set(tab);
    this.statusFilter.set('all');
  }

  setStatusFilter(filter: WatchlistStatusFilter) {
    this.statusFilter.set(filter);
  }

  availableStatusFilters(): Array<{ value: WatchlistStatusFilter; label: string }> {
    return this.activeTab() === 'movie'
      ? [
          { value: 'all', label: 'Todas' },
          { value: 'watched', label: 'Vistas' },
          { value: 'pending', label: 'Pendientes' },
        ]
      : [
          { value: 'all', label: 'Todas' },
          { value: 'in-progress', label: 'En progreso' },
          { value: 'completed', label: 'Completadas' },
        ];
  }

  filteredItems(): WatchlistItem[] {
    const base = this.activeTab() === 'movie' ? this.movieItems() : this.seriesItems();
    const filter = this.statusFilter();

    if (filter === 'all') return base;
    if (filter === 'watched') return base.filter((item) => item.watched);
    if (filter === 'pending') return base.filter((item) => !item.watched);
    if (filter === 'in-progress') return base.filter((item) => (item.progress_percent ?? 0) < 100);
    if (filter === 'completed') return base.filter((item) => (item.progress_percent ?? 0) >= 100);

    return base;
  }

  updateLocalSeriesProgress(itemId: number, field: 'season' | 'episode', rawValue: string | number) {
    const value = Number(rawValue);
    const normalized = Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;

    this.items.update((list) => list.map((item) => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        current_season: field === 'season' ? normalized : (item.current_season || 1),
        current_episode: field === 'episode' ? normalized : (item.current_episode || 1),
      };
    }));
  }

  getSeriesProgressLabel(item: WatchlistItem): string {
    const season = item.current_season || 1;
    const episode = item.current_episode || 1;
    const totalSeasons = Number(item.total_seasons || 0);
    const suffix = totalSeasons > 0 ? ` de ${totalSeasons}` : '';

    return `T${season}${suffix} · E${episode}`;
  }

  getSeriesProgressPercent(item: WatchlistItem): number {
    const percent = item.progress_percent;
    if (typeof percent === 'number') {
      return Math.min(Math.max(percent, 1), 100);
    }

    return 1;
  }

  getSeriesProgressCaption(item: WatchlistItem): string {
    if (item.progress_label && typeof item.progress_percent === 'number') {
      return `${item.progress_percent}% completado · ${item.progress_label}`;
    }

    return 'Progreso pendiente de calcular';
  }

  saveSeriesProgress(item: WatchlistItem) {
    this.watchlistSvc.updateStatus(item.imdb_id, {
      in_list: true,
      current_season: item.current_season || 1,
      current_episode: item.current_episode || 1,
    }).subscribe({
      next: () => this.snack.open('Progreso actualizado', '', { duration: 1800 }),
      error: () => this.snack.open('No se pudo guardar el progreso', 'Cerrar', { duration: 3000 }),
    });
  }

  updateMovieStatus(item: WatchlistItem, watched: boolean) {
    this.watchlistSvc.updateStatus(item.imdb_id, {
      in_list: true,
      watched,
    }).subscribe({
      next: () => {
        this.items.update((list) => list.map((entry) => entry.id === item.id ? { ...entry, watched } : entry));
        this.snack.open(watched ? 'Película marcada como vista' : 'Película marcada como pendiente', '', { duration: 1800 });
      },
      error: () => this.snack.open('No se pudo actualizar el estado', 'Cerrar', { duration: 3000 }),
    });
  }

  remove(item: WatchlistItem) {
    this.watchlistSvc.remove(item.imdb_id).subscribe({
      next: () => {
        this.items.update((list) => list.filter((x) => x.id !== item.id));
        this.snack.open('Eliminado de Mi Lista', '', { duration: 1800 });
      },
      error: () => this.snack.open('No se pudo eliminar', 'Cerrar', { duration: 3000 }),
    });
  }
}
