import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MediaService } from '../../../core/services/media.service';
import { RatingService } from '../../../core/services/rating.service';
import { CommentService } from '../../../core/services/comment.service';
import { AuthService } from '../../../core/services/auth.service';
import { WatchlistService } from '../../../core/services/watchlist.service';
import { Media, MediaEpisode } from '../../../core/models/media.model';
import { Comment } from '../../../core/models/comment.model';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { CommentCardComponent } from '../../../shared/components/comment-card/comment-card.component';

@Component({
  selector: 'app-media-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatChipsModule,
    MatProgressSpinnerModule, MatDividerModule,
    MatFormFieldModule, MatInputModule, MatSnackBarModule, MatSlideToggleModule,
    StarRatingComponent, CommentCardComponent,
  ],
  template: `
    @if (loading()) {
      <div class="loading-center">
        <mat-progress-spinner mode="indeterminate" diameter="56"></mat-progress-spinner>
      </div>
    } @else if (media()) {
      <div class="detail-page">
        <!-- Cabecera con backdrop -->
        <div class="backdrop" [style.background-image]="media()!.poster_url ? 'url(' + media()!.poster_url + ')' : 'none'">
          <div class="backdrop-overlay"></div>
          <div class="rf-container header-content">
            @if (media()!.poster_url) {
              <img [src]="media()!.poster_url" [alt]="media()!.title" class="poster">
            }
            <div class="header-info">
              <div class="type-chips">
                <mat-chip color="accent" selected>
                  {{ media()!.type === 'series' ? 'Serie' : 'Película' }}
                </mat-chip>
                @if (media()!.rated) {
                  <mat-chip>{{ media()!.rated }}</mat-chip>
                }
              </div>
              <h1 class="media-title">{{ media()!.title }}</h1>
              <div class="meta">
                @if (media()!.year) { <span>{{ media()!.year }}</span> }
                @if (media()!.runtime) { <span>·</span><span>{{ media()!.runtime }}</span> }
                @if (media()!.total_seasons) { <span>·</span><span>{{ media()!.total_seasons }} temporadas</span> }
              </div>
              @if (media()!.genre) {
                <p class="genre text-muted">{{ media()!.genre }}</p>
              }

              <!-- Puntuación comunidad -->
              @if (media()!.rating_stats?.total_votes) {
                <div class="community-rating">
                  <mat-icon class="star-icon">star</mat-icon>
                  <span class="score">{{ media()!.rating_stats!.avg_score }}</span>
                  <span class="text-muted">/10 ({{ media()!.rating_stats!.total_votes }} valoraciones)</span>
                </div>
              }

              @if (media()!.imdb_rating) {
                <div class="imdb-rating">
                  <mat-icon class="star-icon imdb">star</mat-icon>
                  <span class="score imdb-score">{{ media()!.imdb_rating }}</span>
                  <span class="text-muted">/10 IMDb</span>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Cuerpo -->
        <div class="rf-container detail-body">

          <!-- Sinopsis -->
          @if (media()!.plot) {
            <section class="section">
              <h2>Sinopsis</h2>
              <p class="plot">{{ media()!.plot }}</p>
            </section>
            <mat-divider></mat-divider>
          }

          <!-- Detalles técnicos -->
          <section class="section details-grid">
            @if (media()!.director) {
              <div class="detail-item">
                <span class="detail-label">Director</span>
                <span>{{ media()!.director }}</span>
              </div>
            }
            @if (media()!.actors) {
              <div class="detail-item">
                <span class="detail-label">Reparto</span>
                <span>{{ media()!.actors }}</span>
              </div>
            }
            @if (media()!.country) {
              <div class="detail-item">
                <span class="detail-label">País</span>
                <span>{{ media()!.country }}</span>
              </div>
            }
            @if (media()!.language) {
              <div class="detail-item">
                <span class="detail-label">Idioma</span>
                <span>{{ media()!.language }}</span>
              </div>
            }
          </section>

          @if (media()!.type === 'series' && media()!.seasons?.length) {
            <mat-divider></mat-divider>

            <section class="section">
              <h2>Temporadas y capítulos</h2>
              <div class="season-list">
                @for (season of media()!.seasons!; track season.season_number) {
                  <details class="season-card">
                    <summary>
                      <div class="season-summary">
                        <div>
                          <h3>{{ season.name || ('Temporada ' + season.season_number) }}</h3>
                          <p class="text-muted">
                            @if (season.air_date) {<span>{{ season.air_date }}</span>}
                            @if (season.air_date && season.episode_count) {<span> · </span>}
                            @if (season.episode_count) {<span>{{ season.episode_count }} capítulos</span>}
                          </p>
                        </div>
                        <mat-icon>expand_more</mat-icon>
                      </div>
                    </summary>

                    @if (season.overview) {
                      <p class="season-overview text-muted">{{ season.overview }}</p>
                    }

                    @if (season.episodes?.length) {
                      <div class="episode-filter-wrap">
                        <input
                          class="episode-filter"
                          type="text"
                          placeholder="Filtrar capítulos por nombre o número"
                          [value]="seasonFilters()[season.season_number] || ''"
                          (input)="onSeasonFilterInput(season.season_number, $any($event.target).value)"
                        >
                        @if (seasonFilters()[season.season_number]) {
                          <button
                            type="button"
                            class="episode-filter-clear"
                            (click)="clearSeasonFilter(season.season_number)">
                            Limpiar
                          </button>
                        }
                      </div>

                      @if (getFilteredEpisodes(season.season_number, season.episodes).length) {
                      <div class="episode-list">
                        @for (episode of getFilteredEpisodes(season.season_number, season.episodes); track episode.episode_number) {
                          <div class="episode-row">
                            <div class="episode-index">E{{ episode.episode_number }}</div>
                            <div class="episode-main">
                              <p class="episode-title">{{ episode.name || ('Capítulo ' + episode.episode_number) }}</p>
                              @if (episode.overview) {
                                <p class="episode-overview text-muted">{{ episode.overview }}</p>
                              }
                            </div>
                            <div class="episode-meta text-muted">
                              @if (episode.air_date) {
                                <span>{{ episode.air_date }}</span>
                              }
                              @if (episode.runtime) {
                                <span>{{ episode.runtime }} min</span>
                              }
                            </div>
                          </div>
                        }
                      </div>
                      } @else {
                        <p class="text-muted no-results">No hay capítulos que coincidan con el filtro.</p>
                      }
                    } @else {
                      <p class="text-muted">No hay capítulos disponibles para esta temporada.</p>
                    }
                  </details>
                }
              </div>
            </section>
          }

          <mat-divider></mat-divider>

          <section class="section">
            <h2>Mi Lista</h2>
            @if (auth.isLoggedIn()) {
              <div class="watchlist-block">
                <mat-slide-toggle
                  [checked]="inMyList()"
                  [disabled]="watchlistLoading()"
                  (change)="onToggleMyList($event.checked)">
                  {{ media()!.type === 'series' ? 'Seguir esta serie' : 'Añadir a Mi Lista' }}
                </mat-slide-toggle>

                @if (inMyList() && media()!.type === 'movie') {
                  <div class="movie-status-box">
                    <span class="movie-status-label">Estado de la película</span>
                    <div class="movie-status-actions">
                      <button mat-stroked-button [class.is-active]="movieWatched()" (click)="updateMovieWatchState(true)">
                        Vista
                      </button>
                      <button mat-stroked-button [class.is-active]="!movieWatched()" (click)="updateMovieWatchState(false)">
                        Pendiente
                      </button>
                    </div>
                  </div>
                }

                @if (inMyList() && media()!.type === 'series') {
                  <div class="series-progress-box">
                    <div class="series-progress-readonly">
                      <span class="progress-readonly-label">Temporada actual</span>
                      <strong>{{ seriesProgress().current_season }}</strong>
                    </div>
                    <div class="series-progress-readonly">
                      <span class="progress-readonly-label">Episodio actual</span>
                      <strong>{{ formatEpisodeNumber(seriesProgress().current_episode) }}</strong>
                    </div>
                    <button mat-stroked-button color="primary" (click)="markCurrentEpisodeAsWatched()" [disabled]="watchlistLoading() || !hasNextEpisode()">
                      {{ getAdvanceEpisodeButtonLabel() }}
                    </button>
                  </div>
                }
              </div>
            } @else {
              <p class="text-muted">
                <a routerLink="/auth/login">Inicia sesión</a> para añadir este contenido a Mi Lista.
              </p>
            }
          </section>

          <mat-divider></mat-divider>

          <!-- Tu valoración -->
          <section class="section">
            <h2>Tu valoración</h2>
            @if (auth.isLoggedIn()) {
              <div class="rating-section">
                <app-star-rating
                  [value]="myRating()"
                  [showValue]="true"
                  (rated)="onRate($event)"
                />
                @if (myRating() > 0) {
                  <button mat-button color="warn" (click)="deleteRating()">
                    <mat-icon>delete</mat-icon>
                    Eliminar valoración
                  </button>
                }
              </div>
            } @else {
              <p class="text-muted">
                <a routerLink="/auth/login">Inicia sesión</a> para valorar este contenido.
              </p>
            }
          </section>

          <mat-divider></mat-divider>

          <!-- Comentarios -->
          <section class="section">
            <h2>Comentarios ({{ comments().length }})</h2>

            @if (auth.isLoggedIn()) {
              <div class="new-comment">
                <mat-form-field appearance="outline" class="full-width">
                  <mat-label>Escribe un comentario...</mat-label>
                  <textarea matInput [formControl]="commentCtrl" rows="3" maxlength="2000"></textarea>
                  <mat-hint align="end">{{ commentCtrl.value?.length || 0 }}/2000</mat-hint>
                </mat-form-field>
                <button mat-raised-button color="primary"
                  [disabled]="commentCtrl.invalid || savingComment()"
                  (click)="submitComment()">
                  <mat-icon>send</mat-icon>
                  Publicar
                </button>
              </div>
            }

            @if (commentsLoading()) {
              <mat-progress-spinner mode="indeterminate" diameter="32"></mat-progress-spinner>
            } @else if (comments().length === 0) {
              <p class="text-muted">Sé el primero en comentar.</p>
            } @else {
              <div class="comments-list">
                @for (comment of comments(); track comment.id) {
                  <app-comment-card
                    [comment]="comment"
                    (deleted)="onCommentDeleted($event)"
                    (replied)="onReply($event)"
                  />
                }
              </div>
            }
          </section>
        </div>
      </div>
    } @else {
      <div class="error-state rf-container">
        <mat-icon>error_outline</mat-icon>
        <p>No se pudo cargar el contenido.</p>
        <a mat-button routerLink="/media">Volver a explorar</a>
      </div>
    }
  `,
})
export class MediaDetailComponent implements OnInit {
  private route      = inject(ActivatedRoute);
  private mediaSvc   = inject(MediaService);
  private ratingSvc  = inject(RatingService);
  private commentSvc = inject(CommentService);
  private watchlistSvc = inject(WatchlistService);
  readonly auth      = inject(AuthService);
  private snack      = inject(MatSnackBar);

  media           = signal<Media | null>(null);
  loading         = signal(true);
  comments        = signal<Comment[]>([]);
  commentsLoading = signal(false);
  savingComment   = signal(false);
  myRating        = signal(0);
  seasonFilters   = signal<Record<number, string>>({});
  watchlistLoading = signal(false);
  inMyList         = signal(false);
  seriesProgress   = signal({ current_season: 1, current_episode: 1 });
  movieWatched     = signal(true);

  commentCtrl = new FormControl('', [Validators.required, Validators.minLength(1)]);

  onSeasonFilterInput(seasonNumber: number, value: string) {
    this.seasonFilters.update((current) => ({
      ...current,
      [seasonNumber]: value || '',
    }));
  }

  clearSeasonFilter(seasonNumber: number) {
    this.seasonFilters.update((current) => ({
      ...current,
      [seasonNumber]: '',
    }));
  }

  getFilteredEpisodes(seasonNumber: number, episodes: MediaEpisode[] = []) {
    const query = (this.seasonFilters()[seasonNumber] || '').trim().toLowerCase();
    if (!query) return episodes;

    return episodes.filter((episode) => {
      const episodeNum = String(episode.episode_number || '').toLowerCase();
      const title = (episode.name || '').toLowerCase();
      return episodeNum.includes(query) || title.includes(query);
    });
  }

  ngOnInit() {
    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.loadMedia(imdbId);
    this.loadComments(imdbId);

    if (this.auth.isLoggedIn()) {
      this.ratingSvc.getStats(imdbId).subscribe({
        next: () => {},
        error: () => {},
      });
      // Cargar mi valoración personal
      this.ratingSvc.getMyRatings().subscribe({
        next: (ratings) => {
          const mine = ratings.find(r => r.imdb_id === imdbId);
          if (mine) this.myRating.set(mine.score);
        },
        error: () => {},
      });

      this.loadWatchlistStatus(imdbId);
    }
  }

  private loadWatchlistStatus(imdbId: string) {
    this.watchlistLoading.set(true);
    this.watchlistSvc.getStatus(imdbId).subscribe({
      next: (status) => {
        this.inMyList.set(Boolean(status.in_list));
        this.movieWatched.set(status.watched ?? true);
        this.seriesProgress.set({
          current_season: status.current_season || 1,
          current_episode: status.current_episode || 1,
        });
        this.watchlistLoading.set(false);
      },
      error: () => {
        this.watchlistLoading.set(false);
      },
    });
  }

  onToggleMyList(checked: boolean) {
    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.watchlistLoading.set(true);

    if (!checked) {
      this.watchlistSvc.remove(imdbId).subscribe({
        next: () => {
          this.inMyList.set(false);
          this.watchlistLoading.set(false);
          this.snack.open('Eliminado de Mi Lista', '', { duration: 1800 });
        },
        error: () => {
          this.watchlistLoading.set(false);
          this.snack.open('No se pudo actualizar Mi Lista', 'Cerrar', { duration: 2800 });
        },
      });
      return;
    }

    const media = this.media();
    const payload = media?.type === 'series'
      ? { in_list: true, current_season: this.seriesProgress().current_season, current_episode: this.seriesProgress().current_episode }
      : { in_list: true, watched: this.movieWatched() };

    this.watchlistSvc.updateStatus(imdbId, payload).subscribe({
      next: (status) => {
        this.inMyList.set(Boolean(status.in_list));
        this.movieWatched.set(status.watched ?? this.movieWatched());
        this.seriesProgress.set({
          current_season: status.current_season || this.seriesProgress().current_season,
          current_episode: status.current_episode || this.seriesProgress().current_episode,
        });
        this.watchlistLoading.set(false);
        this.snack.open('Añadido a Mi Lista', '', { duration: 1800 });
      },
      error: () => {
        this.watchlistLoading.set(false);
        this.snack.open('No se pudo actualizar Mi Lista', 'Cerrar', { duration: 2800 });
      },
    });
  }

  formatEpisodeNumber(episode: number) {
    return String(episode).padStart(2, '0');
  }

  private getEpisodeCursor() {
    const media = this.media();
    const seasonNumber = this.seriesProgress().current_season;
    const episodeNumber = this.seriesProgress().current_episode;
    const season = media?.seasons?.find((item) => item.season_number === seasonNumber);

    return {
      season,
      seasonNumber,
      episodeNumber,
    };
  }

  hasNextEpisode() {
    const media = this.media();
    if (media?.type !== 'series' || !this.inMyList()) return false;

    const { season, seasonNumber, episodeNumber } = this.getEpisodeCursor();
    const currentSeasonEpisodes = season?.episodes?.length || season?.episode_count || 0;
    if (currentSeasonEpisodes && episodeNumber < currentSeasonEpisodes) {
      return true;
    }

    return Boolean(media.seasons?.some((item) => item.season_number > seasonNumber));
  }

  getAdvanceEpisodeButtonLabel() {
    const { seasonNumber, episodeNumber } = this.getEpisodeCursor();
    if (!this.hasNextEpisode()) {
      return `Serie completada en ${seasonNumber}x${this.formatEpisodeNumber(episodeNumber)}`;
    }

    return `Marcar visto ${seasonNumber}x${this.formatEpisodeNumber(episodeNumber)}`;
  }

  markCurrentEpisodeAsWatched() {
    if (!this.inMyList() || !this.hasNextEpisode()) return;

    const media = this.media();
    const { season, seasonNumber, episodeNumber } = this.getEpisodeCursor();
    const currentSeasonEpisodes = season?.episodes?.length || season?.episode_count || 0;

    let nextSeason = seasonNumber;
    let nextEpisode = episodeNumber + 1;

    if (currentSeasonEpisodes && episodeNumber >= currentSeasonEpisodes) {
      const followingSeason = media?.seasons?.find((item) => item.season_number > seasonNumber);
      if (!followingSeason) {
        return;
      }

      nextSeason = followingSeason.season_number;
      nextEpisode = 1;
    }

    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.watchlistLoading.set(true);

    this.watchlistSvc.updateStatus(imdbId, {
      in_list: true,
      current_season: nextSeason,
      current_episode: nextEpisode,
    }).subscribe({
      next: () => {
        this.seriesProgress.set({
          current_season: nextSeason,
          current_episode: nextEpisode,
        });
        this.watchlistLoading.set(false);
        this.snack.open(`Avanzado a ${nextSeason}x${this.formatEpisodeNumber(nextEpisode)}`, '', { duration: 1800 });
      },
      error: () => {
        this.watchlistLoading.set(false);
        this.snack.open('No se pudo avanzar el progreso', 'Cerrar', { duration: 2800 });
      },
    });
  }

  updateMovieWatchState(watched: boolean) {
    this.movieWatched.set(watched);
    if (!this.inMyList() || this.media()?.type !== 'movie') {
      return;
    }

    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.watchlistLoading.set(true);
    this.watchlistSvc.updateStatus(imdbId, {
      in_list: true,
      watched,
    }).subscribe({
      next: (status) => {
        this.movieWatched.set(status.watched ?? watched);
        this.watchlistLoading.set(false);
        this.snack.open(watched ? 'Película marcada como vista' : 'Película marcada como pendiente', '', { duration: 1800 });
      },
      error: () => {
        this.watchlistLoading.set(false);
        this.snack.open('No se pudo actualizar el estado', 'Cerrar', { duration: 2800 });
      },
    });
  }

  private loadMedia(imdbId: string) {
    this.loading.set(true);
    this.mediaSvc.getDetail(imdbId).subscribe({
      next: (data) => {
        this.media.set(data);
        this.seasonFilters.set({});
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadComments(imdbId: string) {
    this.commentsLoading.set(true);
    this.commentSvc.getComments(imdbId).subscribe({
      next: (data) => { this.comments.set(data); this.commentsLoading.set(false); },
      error: () => this.commentsLoading.set(false),
    });
  }

  onRate(score: number) {
    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.myRating.set(score);
    this.ratingSvc.rate(imdbId, score).subscribe({
      next: () => {
        this.snack.open('¡Valoración guardada!', '', { duration: 2000 });
        this.loadMedia(imdbId); // refrescar stats
      },
      error: () => this.snack.open('Error al guardar la valoración', 'Cerrar', { duration: 3000 }),
    });
  }

  deleteRating() {
    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.ratingSvc.deleteRating(imdbId).subscribe({
      next: () => {
        this.myRating.set(0);
        this.snack.open('Valoración eliminada', '', { duration: 2000 });
        this.loadMedia(imdbId);
      },
    });
  }

  submitComment() {
    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    if (this.commentCtrl.invalid) return;
    this.savingComment.set(true);

    this.commentSvc.createComment(imdbId, this.commentCtrl.value!).subscribe({
      next: (comment) => {
        this.comments.update(list => [{ ...comment, replies: [] }, ...list]);
        this.commentCtrl.reset();
        this.savingComment.set(false);
      },
      error: () => {
        this.snack.open('Error al publicar el comentario', 'Cerrar', { duration: 3000 });
        this.savingComment.set(false);
      },
    });
  }

  onCommentDeleted(id: number) {
    this.commentSvc.deleteComment(id).subscribe({
      next: () => this.comments.update(list => list.filter(c => c.id !== id)),
      error: () => this.snack.open('Error al eliminar', 'Cerrar', { duration: 3000 }),
    });
  }

  onReply(event: { parent_id: number; content: string }) {
    const imdbId = this.route.snapshot.paramMap.get('imdbId')!;
    this.commentSvc.createComment(imdbId, event.content, event.parent_id).subscribe({
      next: (reply) => {
        this.comments.update(list => list.map(c => {
          if (c.id === event.parent_id) {
            return { ...c, replies: [...(c.replies || []), reply] };
          }
          return c;
        }));
      },
      error: () => this.snack.open('Error al publicar la respuesta', 'Cerrar', { duration: 3000 }),
    });
  }
}
