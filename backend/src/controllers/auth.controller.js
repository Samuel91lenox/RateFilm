'use strict';

const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const UserModel = require('../models/user.model');
const { generateToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth.middleware');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Demasiados intentos de autenticación. Espera 15 minutos.' },
});

// ─── Validaciones ─────────────────────────────────────────────────────────────
const registerValidators = [
  body('username')
    .trim().isLength({ min: 3, max: 50 })
    .withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('El nombre de usuario solo puede contener letras, números y guiones bajos'),
  body('email')
    .trim().isEmail().normalizeEmail()
    .withMessage('Email no válido'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('La contraseña debe tener al menos 8 caracteres'),
];

const loginValidators = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Email no válido'),
  body('password').notEmpty().withMessage('Contraseña requerida'),
];

// ─── Handlers ─────────────────────────────────────────────────────────────────
async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;

    if (UserModel.findByEmail(email)) {
      return res.status(409).json({ error: 'El email ya está en uso' });
    }
    if (UserModel.findByUsername(username)) {
      return res.status(409).json({ error: 'El nombre de usuario ya está en uso' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const user = UserModel.create({ username, email, password_hash });
    const token = generateToken(user);
    setAuthCookie(res, token);

    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const publicUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar_url: user.avatar_url,
      bio: user.bio,
      created_at: user.created_at,
    };
    const token = generateToken(publicUser);
    setAuthCookie(res, token);

    res.json({ user: publicUser, token });
  } catch (err) {
    next(err);
  }
}

function logout(_req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

function me(req, res) {
  const user = UserModel.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(user);
}

module.exports = { register, login, logout, me, registerValidators, loginValidators, authLimiter };
