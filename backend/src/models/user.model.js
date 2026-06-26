'use strict';

const db = require('../database/db');

const UserModel = {
  /**
   * Crear un nuevo usuario.
   * @param {{ username, email, password_hash }} data
   */
  create({ username, email, password_hash }) {
    const stmt = db.prepare(`
      INSERT INTO users (username, email, password_hash)
      VALUES (@username, @email, @password_hash)
    `);
    const result = stmt.run({ username, email, password_hash });
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    return db.prepare('SELECT id, username, email, avatar_url, bio, created_at FROM users WHERE id = ?').get(id);
  },

  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  },

  update(id, { avatar_url, bio }) {
    db.prepare(`
      UPDATE users SET avatar_url = @avatar_url, bio = @bio, updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `).run({ id, avatar_url, bio });
    return this.findById(id);
  },
};

module.exports = UserModel;
