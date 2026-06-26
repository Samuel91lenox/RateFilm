import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WatchlistItem, WatchlistStatus, WatchlistUpdateRequest } from '../models/watchlist.model';

@Injectable({ providedIn: 'root' })
export class WatchlistService {
  private apiUrl = `${environment.apiUrl}/watchlist`;

  constructor(private http: HttpClient) {}

  getMyList(): Observable<WatchlistItem[]> {
    return this.http.get<WatchlistItem[]>(`${this.apiUrl}/me`);
  }

  getStatus(imdbId: string): Observable<WatchlistStatus> {
    return this.http.get<WatchlistStatus>(`${this.apiUrl}/${imdbId}`);
  }

  updateStatus(imdbId: string, payload: WatchlistUpdateRequest): Observable<WatchlistStatus> {
    return this.http.put<WatchlistStatus>(`${this.apiUrl}/${imdbId}`, payload);
  }

  remove(imdbId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${imdbId}`);
  }
}
