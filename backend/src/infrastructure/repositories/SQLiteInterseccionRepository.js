'use strict';

const IInterseccionRepository = require('../../domain/ports/IInterseccionRepository');
const Interseccion = require('../../domain/entities/Interseccion');

class SQLiteInterseccionRepository extends IInterseccionRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  findAll() {
    const rows = this.db.prepare('SELECT * FROM intersecciones ORDER BY nombre').all();
    return rows.map(r => new Interseccion(r));
  }

  findById(id) {
    const row = this.db.prepare('SELECT * FROM intersecciones WHERE id = ?').get(id);
    return row ? new Interseccion(row) : null;
  }
}

module.exports = SQLiteInterseccionRepository;
