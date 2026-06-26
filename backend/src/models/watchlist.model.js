'use strict';

const db = require('../database/db');

const WatchlistModel = {
  findByUserAndMedia(user_id, media_id) {
    return db.prepare('SELECT * FROM watchlist WHERE user_id = ? AND media_id = ?').get(user_id, media_id);
  },

  upsert({ user_id, media_id, watched = 1, current_season = null, current_episode = null }) {
    db.prepare(`
      INSERT INTO watchlist (user_id, media_id, watched, current_season, current_episode)
      VALUES (@user_id, @media_id, @watched, @current_season, @current_episode)
      ON CONFLICT(user_id, media_id) DO UPDATE SET
        watched = excluded.watched,
        current_season = excluded.current_season,
        current_episode = excluded.current_episode,
        updated_at = CURRENT_TIMESTAMP
    `).run({ user_id, media_id, watched, current_season, current_episode });

    return this.findByUserAndMedia(user_id, media_id);
  },

  deleteByUserAndMedia(user_id, media_id) {
    return db.prepare('DELETE FROM watchlist WHERE user_id = ? AND media_id = ?').run(user_id, media_id);
  },

  getByUser(user_id) {
    return db.prepare(`
      SELECT
        w.id,
        w.user_id,
        w.media_id,
        w.watched,
        w.current_season,
        w.current_episode,
        w.created_at,
        w.updated_at,
        m.imdb_id,
        m.title,
        m.type,
        m.poster_url,
        m.year,
        m.total_seasons
      FROM watchlist w
      JOIN media m ON m.id = w.media_id
      WHERE w.user_id = ?
      ORDER BY w.updated_at DESC
    `).all(user_id);
  },
};

module.exports = WatchlistModel;
