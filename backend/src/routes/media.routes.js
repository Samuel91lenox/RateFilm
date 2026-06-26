'use strict';

const express = require('express');
const router = express.Router();

const { search, getDetail, getTrending } = require('../controllers/media.controller');

/**
 * @swagger
 * tags:
 *   name: Media
 *   description: Búsqueda y detalle de películas y series via TMDB
 */

/**
 * @swagger
 * /api/media/search:
 *   get:
 *     summary: Buscar películas o series
 *     tags: [Media]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string }
 *         description: Término de búsqueda
 *         example: inception
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [movie, series] }
 *         description: Filtrar por tipo (omitir para buscar ambos)
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *         description: Número de página (20 resultados por página)
 *     responses:
 *       200:
 *         description: Lista paginada de resultados.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 results:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Media' }
 *                 totalResults: { type: integer }
 *                 page:         { type: integer }
 *                 totalPages:   { type: integer }
 *                 cached:       { type: boolean }
 *       400:
 *         description: Parámetro q requerido.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/search', search);

/**
 * @swagger
 * /api/media/trending:
 *   get:
 *     summary: Obtener contenido en tendencia de TMDB
 *     tags: [Media]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [movie, series], default: movie }
 *         description: Tipo de contenido
 *     responses:
 *       200:
 *         description: Lista de tendencias.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 results:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Media' }
 */
router.get('/trending', getTrending);

/**
 * @swagger
 * /api/media/{imdbId}:
 *   get:
 *     summary: Obtener detalle de una película o serie
 *     tags: [Media]
 *     parameters:
 *       - in: path
 *         name: imdbId
 *         required: true
 *         schema: { type: string }
 *         description: ID interno (p.ej. tmdb-movie-550 o tmdb-series-1399)
 *         example: tmdb-movie-550
 *     responses:
 *       200:
 *         description: Detalle completo del título.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Media' }
 *       404:
 *         description: No encontrado.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/:imdbId', getDetail);

module.exports = router;
