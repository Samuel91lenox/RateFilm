import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { Media } from '../../../core/models/media.model';

@Component({
  selector: 'app-media-card',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatChipsModule, MatIconModule],
  template: `
    <mat-card class="media-card rf-card" [routerLink]="['/media', media.imdb_id]" role="article">
      <div class="poster-wrapper">
        @if (media.poster_url) {
          <img [src]="media.poster_url" [alt]="media.title + ' poster'" class="poster" loading="lazy">
        } @else {
          <div class="poster-placeholder">
            <mat-icon>movie</mat-icon>
          </div>
        }
        <mat-chip class="type-chip" [color]="media.type === 'series' ? 'accent' : 'primary'" selected>
          {{ media.type === 'series' ? 'Serie' : 'Película' }}
        </mat-chip>
      </div>

      <mat-card-content class="card-content">
        <h3 class="title" [title]="media.title">{{ media.title }}</h3>
        <p class="text-muted">{{ media.year }}</p>

        <div class="rating-row">
          <mat-icon class="star-icon">star</mat-icon>
          <span class="avg">{{ media.rating_stats?.avg_score != null ? media.rating_stats?.avg_score + '/10' : '-/10' }}</span>
          <span class="votes text-muted">({{ media.rating_stats?.total_votes ?? 0 }} votos)</span>
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .media-card {
      cursor: pointer;
      width: 180px;
      transition: transform 0.2s;
      &:hover { transform: translateY(-4px); }
    }
    .poster-wrapper { position: relative; }
    .poster { width: 100%; height: 265px; object-fit: cover; display: block; }
    .poster-placeholder {
      width: 100%; height: 265px;
      display: flex; align-items: center; justify-content: center;
      background: var(--rf-surface-2);
      mat-icon { font-size: 64px; color: var(--rf-text-muted); }
    }
    .type-chip {
      position: absolute; top: 8px; right: 8px;
      font-size: 0.7rem; height: 22px;
    }
    .card-content { padding: 8px 12px 12px !important; }
    .title {
      font-size: 0.9rem; font-weight: 500;
      margin: 0 0 4px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .rating-row { display: flex; align-items: center; gap: 4px; margin-top: 4px; }
    .star-icon { color: var(--rf-star-filled); font-size: 18px; width: 18px; height: 18px; }
    .avg { font-weight: 600; font-size: 0.9rem; }
    .votes { font-size: 0.75rem; }
  `],
})
export class MediaCardComponent {
  @Input({ required: true }) media!: Media;
}
