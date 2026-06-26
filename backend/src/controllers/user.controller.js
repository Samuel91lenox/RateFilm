'use strict';

const { body } = require('express-validator');
const UserModel = require('../models/user.model');

const updateValidators = [
  body('avatar_url').optional().isURL().withMessage('avatar_url debe ser una URL válida'),
  body('bio').optional().isLength({ max: 500 }).withMessage('La bio no puede superar 500 caracteres'),
];

function getProfile(req, res, next) {
  try {
    const user = UserModel.findById(req.params.id ? parseInt(req.params.id, 10) : req.user.id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

function updateProfile(req, res, next) {
  try {
    const { avatar_url, bio } = req.body;
    const updated = UserModel.update(req.user.id, { avatar_url: avatar_url || null, bio: bio || null });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile, updateValidators };
