'use strict';

const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  getMyWatchlist,
  getWatchlistStatus,
  upsertWatchlistStatus,
  removeFromWatchlist,
  updateWatchlistValidators,
} = require('../controllers/watchlist.controller');

router.get('/me', authenticate, getMyWatchlist);
router.get('/:imdbId', authenticate, getWatchlistStatus);
router.put('/:imdbId', authenticate, updateWatchlistValidators, validate, upsertWatchlistStatus);
router.delete('/:imdbId', authenticate, removeFromWatchlist);

module.exports = router;
