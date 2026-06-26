'use strict';

const { body } = require('express-validator');
const TmdbService = require('../services/tmdb.service');
const MediaModel = require('../models/media.model');
const WatchlistModel = require('../models/watchlist.model');
const SeriesContentCacheModel = require('../models/series-content-cache.model');

function parseSeasonsJson(raw) {
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function enrichSeriesProgress(item) {
  if (item.type !== 'series') return item;

  let seriesCache = SeriesContentCacheModel.findByImdbId(item.imdb_id);
  if (!seriesCache) {
    await TmdbService.getDetail(item.imdb_id);
    seriesCache = SeriesContentCacheModel.findByImdbId(item.imdb_id);
  }

  const seasons = parseSeasonsJson(seriesCache?.seasons_json);
  if (!seasons.length) {
    return {
      ...item,
      total_episodes: null,
      completed_episodes: null,
      progress_percent: null,
      progress_label: null,
    };
  }

  const totalEpisodes = seasons.reduce((sum, season) => {
    const count = Number(season.episode_count) || (Array.isArray(season.episodes) ? season.episodes.length : 0);
    return sum + count;
  }, 0);

  const currentSeason = Math.max(Number(item.current_season) || 1, 1);
  const currentEpisode = Math.max(Number(item.current_episode) || 1, 1);

  let completedEpisodes = 0;
  for (const season of seasons) {
    const seasonNumber = Number(season.season_number) || 0;
    const seasonEpisodes = Number(season.episode_count) || (Array.isArray(season.episodes) ? season.episodes.length : 0);

    if (seasonNumber < currentSeason) {
      completedEpisodes += seasonEpisodes;
      continue;
    }

    if (seasonNumber === currentSeason) {
      completedEpisodes += Math.min(currentEpisode, seasonEpisodes || currentEpisode);
    }
  }

  const safeCompleted = Math.min(completedEpisodes, totalEpisodes || completedEpisodes);
  const progressPercent = totalEpisodes > 0
    ? Math.round((safeCompleted / totalEpisodes) * 100)
    : null;

  return {
    ...item,
    total_episodes: totalEpisodes || null,
    completed_episodes: safeCompleted || 0,
    progress_percent: progressPercent,
    progress_label: totalEpisodes > 0 ? `${safeCompleted}/${totalEpisodes} episodios` : null,
  };
}

const updateWatchlistValidators = [
  body('in_list').optional().isBoolean().withMessage('in_list debe ser booleano'),
  body('watched').optional().isBoolean().withMessage('watched debe ser booleano'),
  body('current_season')
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage('current_season debe ser un entero mayor o igual a 1'),
  body('current_episode')
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage('current_episode debe ser un entero mayor o igual a 1'),
];

async function ensureMedia(imdbId) {
  let media = MediaModel.findByImdbId(imdbId);
  if (!media) {
    media = await TmdbService.getDetail(imdbId);
  }
  return media;
}

async function getMyWatchlist(req, res, next) {
  try {
    const baseList = WatchlistModel.getByUser(req.user.id).map((item) => ({
      ...item,
      watched: Boolean(item.watched),
    }));

    const list = await Promise.all(baseList.map(enrichSeriesProgress));

    res.json(list);
  } catch (err) {
    next(err);
  }
}

async function getWatchlistStatus(req, res, next) {
  try {
    const media = await ensureMedia(req.params.imdbId);
    const item = WatchlistModel.findByUserAndMedia(req.user.id, media.id);

    if (!item) {
      return res.json({
        in_list: false,
        imdb_id: media.imdb_id,
        media_id: media.id,
        type: media.type,
      });
    }

    res.json({
      in_list: true,
      imdb_id: media.imdb_id,
      media_id: media.id,
      type: media.type,
      watched: Boolean(item.watched),
      current_season: item.current_season,
      current_episode: item.current_episode,
      updated_at: item.updated_at,
    });
  } catch (err) {
    next(err);
  }
}

async function upsertWatchlistStatus(req, res, next) {
  try {
    const media = await ensureMedia(req.params.imdbId);
    const user_id = req.user.id;
    const inList = req.body.in_list !== false;

    if (!inList) {
      WatchlistModel.deleteByUserAndMedia(user_id, media.id);
      return res.status(204).end();
    }

    const existing = WatchlistModel.findByUserAndMedia(user_id, media.id);

    const watched = media.type === 'movie'
      ? (req.body.watched ?? existing?.watched ?? 1)
      : 1;

    const current_season = media.type === 'series'
      ? (req.body.current_season ?? existing?.current_season ?? 1)
      : null;

    const current_episode = media.type === 'series'
      ? (req.body.current_episode ?? existing?.current_episode ?? 1)
      : null;

    const saved = WatchlistModel.upsert({
      user_id,
      media_id: media.id,
      watched: watched ? 1 : 0,
      current_season,
      current_episode,
    });

    res.json({
      in_list: true,
      imdb_id: media.imdb_id,
      media_id: media.id,
      type: media.type,
      watched: Boolean(saved.watched),
      current_season: saved.current_season,
      current_episode: saved.current_episode,
      updated_at: saved.updated_at,
    });
  } catch (err) {
    next(err);
  }
}

async function removeFromWatchlist(req, res, next) {
  try {
    const media = MediaModel.findByImdbId(req.params.imdbId);
    if (!media) return res.status(404).json({ error: 'Media no encontrada' });

    WatchlistModel.deleteByUserAndMedia(req.user.id, media.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyWatchlist,
  getWatchlistStatus,
  upsertWatchlistStatus,
  removeFromWatchlist,
  updateWatchlistValidators,
};
