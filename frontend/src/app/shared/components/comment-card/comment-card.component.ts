import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Comment } from '../../../core/models/comment.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-comment-card',
  standalone: true,
  imports: [
    CommonModule, DatePipe, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
  ],
  template: `
    <div class="comment-card">
      <div class="comment-header">
        <mat-icon class="avatar-icon">account_circle</mat-icon>
        <div class="comment-meta">
          <span class="username">{{ comment.username }}</span>
          <span class="date text-muted">{{ comment.created_at | date:'dd/MM/yyyy HH:mm' }}</span>
        </div>
        @if (auth.currentUser()?.id === comment.user_id) {
          <button mat-icon-button color="warn" (click)="onDelete()" aria-label="Eliminar comentario">
            <mat-icon>delete_outline</mat-icon>
          </button>
        }
      </div>

      <p class="comment-content">{{ comment.content }}</p>

      @if (!isReply) {
        <button mat-button color="accent" (click)="showReply = !showReply">
          <mat-icon>reply</mat-icon>
          Responder
        </button>

        @if (showReply) {
          <div class="reply-form">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Tu respuesta</mat-label>
              <textarea matInput [formControl]="replyControl" rows="2" maxlength="2000"></textarea>
            </mat-form-field>
            <div class="reply-actions">
              <button mat-button (click)="showReply = false">Cancelar</button>
              <button mat-raised-button color="primary"
                [disabled]="replyControl.invalid"
                (click)="submitReply()">
                Publicar
              </button>
            </div>
          </div>
        }

        @if (comment.replies?.length) {
          <div class="replies">
            @for (reply of comment.replies; track reply.id) {
              <app-comment-card
                [comment]="reply"
                [isReply]="true"
                (deleted)="onReplyDeleted(reply.id)"
              />
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .comment-card {
      padding: 12px 0;
      border-bottom: 1px solid var(--rf-border);
    }
    .comment-header {
      display: flex; align-items: center; gap: 8px; margin-bottom: 6px;
    }
    .avatar-icon { color: var(--rf-text-muted); font-size: 36px; width: 36px; height: 36px; }
    .comment-meta { display: flex; flex-direction: column; flex: 1; }
    .username { font-weight: 500; }
    .date { font-size: 0.78rem; }
    .comment-content { margin: 4px 0 8px; line-height: 1.5; }
    .reply-form { margin-top: 8px; }
    .full-width { width: 100%; }
    .reply-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
    .replies { margin-left: 32px; border-left: 2px solid var(--rf-border); padding-left: 12px; }
  `],
})
export class CommentCardComponent {
  @Input({ required: true }) comment!: Comment;
  @Input() isReply = false;
  @Output() deleted = new EventEmitter<number>();
  @Output() replied = new EventEmitter<{ parent_id: number; content: string }>();

  readonly auth = inject(AuthService);
  showReply = false;
  replyControl = new FormControl('', [Validators.required, Validators.minLength(1)]);

  onDelete() {
    this.deleted.emit(this.comment.id);
  }

  onReplyDeleted(id: number) {
    if (this.comment.replies) {
      this.comment.replies = this.comment.replies.filter(r => r.id !== id);
    }
  }

  submitReply() {
    if (this.replyControl.invalid) return;
    this.replied.emit({ parent_id: this.comment.id, content: this.replyControl.value! });
    this.replyControl.reset();
    this.showReply = false;
  }
}
