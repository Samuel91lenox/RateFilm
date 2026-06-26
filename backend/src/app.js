'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const mediaRoutes = require('./routes/media.routes');
const ratingRoutes = require('./routes/rating.routes');
const commentRoutes = require('./routes/comment.routes');
const userRoutes = require('./routes/user.routes');
const watchlistRoutes = require('./routes/watchlist.routes');
const swaggerUi   = require('swagger-ui-express');
const swaggerSpec  = require('./config/swagger');
const MediaModel = require('./models/media.model');
const SearchCacheModel = require('./models/search-cache.model');
const SeriesContentCacheModel = require('./models/series-content-cache.model');

// Inicializar base de datos al arrancar
require('./database/init');

const removedMediaCache = MediaModel.deleteExpiredCache();
const removedSearchCache = SearchCacheModel.deleteExpiredCache();
const removedSeriesContentCache = SeriesContentCacheModel.deleteExpiredCache();

if (removedMediaCache || removedSearchCache || removedSeriesContentCache) {
  console.log(`🧹 Caché purgada al iniciar: media=${removedMediaCache}, busquedas=${removedSearchCache}, series_contenido=${removedSeriesContentCache}`);
}

const app = express();
const enableSwagger = process.env.ENABLE_SWAGGER
  ? process.env.ENABLE_SWAGGER === 'true'
  : process.env.NODE_ENV !== 'production';
const isProduction = process.env.NODE_ENV === 'production';

function getAllowedOrigins() {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:4200';
  const origins = raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (isProduction && origins.length === 0) {
    throw new Error('CORS_ORIGIN es obligatorio en producción y debe contener al menos un origen exacto.');
  }

  if (isProduction && origins.some((origin) => origin.includes('*'))) {
    throw new Error('CORS_ORIGIN no puede contener comodines (*) en producción.');
  }

  return origins;
}

const allowedOrigins = getAllowedOrigins();

// ─── Seguridad ────────────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ─────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    // Permite herramientas server-to-server o health checks sin cabecera Origin.
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Origen CORS no permitido'));
  },
  credentials: true,
}));

// ─── Rate limiting global ─────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas peticiones, intenta de nuevo más tarde.' },
});
app.use('/api', globalLimiter);

// ─── Parsers ──────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// ─── Rutas ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/watchlist', watchlistRoutes);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── 404 ──────────────────────────────────────────────────────────────────────
if (enableSwagger) {
  // ─── Swagger UI ─────────────────────────────────────────────────────────────
  // Disponible solo en entornos no productivos salvo que ENABLE_SWAGGER=true.
  app.use(
    '/api/docs',
    (_req, _res, next) => {
      _res.setHeader('Content-Security-Policy', '');
      next();
    },
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'RateFilm API Docs',
      swaggerOptions: { persistAuthorization: true },
    })
  );

  // ─── Swagger spec JSON ──────────────────────────────────────────────────────
  app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));
}

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado' });
});

// ─── Error handler global ─────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  const status = err.statusCode || 500;
  res.status(status).json({ error: err.message || 'Error interno del servidor' });
});

module.exports = app;
