export interface WatchlistItem {
  id: number;
  user_id: number;
  media_id: number;
  imdb_id: string;
  title: string;
  type: 'movie' | 'series' | 'book' | 'comic';
  poster_url?: string | null;
  year?: string | null;
  total_seasons?: string | null;
  watched: boolean;
  current_season?: number | null;
  current_episode?: number | null;
  total_episodes?: number | null;
  completed_episodes?: number | null;
  progress_percent?: number | null;
  progress_label?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WatchlistStatus {
  in_list: boolean;
  imdb_id: string;
  media_id: number;
  type: 'movie' | 'series' | 'book' | 'comic';
  watched?: boolean;
  current_season?: number | null;
  current_episode?: number | null;
  total_episodes?: number | null;
  completed_episodes?: number | null;
  progress_percent?: number | null;
  progress_label?: string | null;
  updated_at?: string;
}

export interface WatchlistUpdateRequest {
  in_list?: boolean;
  watched?: boolean;
  current_season?: number;
  current_episode?: number;
}
