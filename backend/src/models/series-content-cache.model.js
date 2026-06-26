'use strict';

const db = require('../database/db');

const MEDIA_CACHE_HOURS = parseInt(process.env.MEDIA_CACHE_HOURS || '24', 10);

const SeriesContentCacheModel = {
  findByImdbId(imdbId) {
    return db.prepare(`
      SELECT *
      FROM series_content_cache
      WHERE media_imdb_id = ?
    `).get(imdbId);
  },

  upsert({ media_imdb_id, source_tmdb_id, seasons }) {
    db.prepare(`
      INSERT INTO series_content_cache (
        media_imdb_id,
        source_tmdb_id,
        seasons_json,
        cached_at
      ) VALUES (
        @media_imdb_id,
        @source_tmdb_id,
        @seasons_json,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT(media_imdb_id) DO UPDATE SET
        source_tmdb_id = excluded.source_tmdb_id,
        seasons_json = excluded.seasons_json,
        cached_at = CURRENT_TIMESTAMP
    `).run({
      media_imdb_id,
      source_tmdb_id: String(source_tmdb_id),
      seasons_json: JSON.stringify(seasons || []),
    });

    return this.findByImdbId(media_imdb_id);
  },

  deleteExpiredCache() {
    const result = db.prepare(`
      DELETE FROM series_content_cache
      WHERE datetime(cached_at) < datetime('now', ?)
    `).run(`-${MEDIA_CACHE_HOURS} hours`);

    return result.changes;
  },
};

module.exports = SeriesContentCacheModel;
