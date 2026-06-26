'use strict';

require('dotenv').config();

const MediaModel = require('../models/media.model');
const SearchCacheModel = require('../models/search-cache.model');
const SeriesContentCacheModel = require('../models/series-content-cache.model');
const db = require('../database/db');

function deleteAllCache() {
  const mediaDeleted = db.prepare('DELETE FROM media').run().changes;
  const searchDeleted = db.prepare('DELETE FROM search_cache').run().changes;
  const seriesContentDeleted = db.prepare('DELETE FROM series_content_cache').run().changes;

  return { mediaDeleted, searchDeleted, seriesContentDeleted, mode: 'all' };
}

function deleteExpiredCache() {
  const mediaDeleted = MediaModel.deleteExpiredCache();
  const searchDeleted = SearchCacheModel.deleteExpiredCache();
  const seriesContentDeleted = SeriesContentCacheModel.deleteExpiredCache();

  return { mediaDeleted, searchDeleted, seriesContentDeleted, mode: 'expired' };
}

const deleteAll = process.argv.includes('--all');
const result = deleteAll ? deleteAllCache() : deleteExpiredCache();

console.log(
  `Cache clean (${result.mode}): media=${result.mediaDeleted}, busquedas=${result.searchDeleted}, series_contenido=${result.seriesContentDeleted}`
);