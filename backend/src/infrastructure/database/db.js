'use strict';

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../../../trafico_lima.db');

class DB {
  constructor() {
    this.db = new Database(DB_PATH);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this._initSchema();
  }

  _initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS intersecciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL UNIQUE,
        ubicacion TEXT,
        latitud REAL,
        longitud REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS registros_trafico (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        interseccion_id INTEGER NOT NULL,
        fecha DATE NOT NULL,
        hora TEXT NOT NULL,
        periodo TEXT CHECK(periodo IN ('manana', 'tarde', 'noche')) DEFAULT 'manana',
        tipo_control TEXT CHECK(tipo_control IN ('fijo', 'ia')) DEFAULT 'fijo',
        vehiculos INTEGER NOT NULL DEFAULT 0,
        tiempo_espera REAL NOT NULL DEFAULT 0,
        longitud_cola REAL NOT NULL DEFAULT 0,
        throughput REAL NOT NULL DEFAULT 0,
        velocidad_promedio REAL DEFAULT 30,
        nivel_congestion TEXT CHECK(nivel_congestion IN ('Baja', 'Media', 'Alta', 'Critica')) DEFAULT 'Media',
        tiempo_viaje REAL DEFAULT 0,
        incidentes INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (interseccion_id) REFERENCES intersecciones(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_trafico_fecha ON registros_trafico(fecha);
      CREATE INDEX IF NOT EXISTS idx_trafico_interseccion ON registros_trafico(interseccion_id);
      CREATE INDEX IF NOT EXISTS idx_trafico_control ON registros_trafico(tipo_control);
    `);
  }

  prepare(sql) { return this.db.prepare(sql); }
  exec(sql) { return this.db.exec(sql); }
  transaction(fn) { return this.db.transaction(fn); }
}

module.exports = DB;
