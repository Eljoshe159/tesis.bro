'use strict';

const ITraficoRepository = require('../../domain/ports/ITraficoRepository');
const TraficoRecord = require('../../domain/entities/TraficoRecord');

class SQLiteTraficoRepository extends ITraficoRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  findAll(filters = {}) {
    let sql = `
      SELECT rt.*, i.nombre as interseccion_nombre
      FROM registros_trafico rt
      LEFT JOIN intersecciones i ON rt.interseccion_id = i.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.interseccion_id) { sql += ' AND rt.interseccion_id = ?'; params.push(filters.interseccion_id); }
    if (filters.tipo_control) { sql += ' AND rt.tipo_control = ?'; params.push(filters.tipo_control); }
    if (filters.nivel_congestion) { sql += ' AND rt.nivel_congestion = ?'; params.push(filters.nivel_congestion); }
    if (filters.periodo) { sql += ' AND rt.periodo = ?'; params.push(filters.periodo); }
    if (filters.fecha_inicio) { sql += ' AND rt.fecha >= ?'; params.push(filters.fecha_inicio); }
    if (filters.fecha_fin) { sql += ' AND rt.fecha <= ?'; params.push(filters.fecha_fin); }

    sql += ' ORDER BY rt.fecha DESC, rt.hora DESC';

    if (filters.limit) { sql += ' LIMIT ?'; params.push(parseInt(filters.limit)); }
    if (filters.offset) { sql += ' OFFSET ?'; params.push(parseInt(filters.offset)); }

    const rows = this.db.prepare(sql).all(...params);
    return rows.map(r => new TraficoRecord(r));
  }

  findById(id) {
    const sql = `
      SELECT rt.*, i.nombre as interseccion_nombre
      FROM registros_trafico rt
      LEFT JOIN intersecciones i ON rt.interseccion_id = i.id
      WHERE rt.id = ?
    `;
    const row = this.db.prepare(sql).get(id);
    return row ? new TraficoRecord(row) : null;
  }

  create(data) {
    const sql = `
      INSERT INTO registros_trafico
        (interseccion_id, fecha, hora, periodo, tipo_control, vehiculos, tiempo_espera, longitud_cola, throughput, velocidad_promedio, nivel_congestion, tiempo_viaje, incidentes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const result = this.db.prepare(sql).run(
      data.interseccion_id, data.fecha, data.hora, data.periodo || 'manana',
      data.tipo_control || 'fijo', data.vehiculos, data.tiempo_espera || 0,
      data.longitud_cola || 0, data.throughput || 0, data.velocidad_promedio || 30,
      data.nivel_congestion || 'Media', data.tiempo_viaje || 0, data.incidentes || 0
    );
    return this.findById(result.lastInsertRowid);
  }

  update(id, data) {
    const fields = [];
    const params = [];
    const allowed = ['vehiculos', 'tiempo_espera', 'longitud_cola', 'throughput', 'velocidad_promedio', 'nivel_congestion', 'tiempo_viaje', 'incidentes', 'tipo_control', 'periodo'];

    for (const key of allowed) {
      if (data[key] !== undefined) { fields.push(`${key} = ?`); params.push(data[key]); }
    }
    if (fields.length === 0) throw new Error('No hay campos para actualizar');
    params.push(id);
    this.db.prepare(`UPDATE registros_trafico SET ${fields.join(', ')} WHERE id = ?`).run(...params);
    return this.findById(id);
  }

  delete(id) {
    this.db.prepare('DELETE FROM registros_trafico WHERE id = ?').run(id);
    return { deleted: true, id };
  }

  getEstadisticas(filters = {}) {
    let where = 'WHERE 1=1';
    const params = [];
    if (filters.tipo_control) { where += ' AND rt.tipo_control = ?'; params.push(filters.tipo_control); }
    if (filters.interseccion_id) { where += ' AND rt.interseccion_id = ?'; params.push(filters.interseccion_id); }

    const resumen = this.db.prepare(`
      SELECT
        COUNT(*) as total_registros,
        ROUND(AVG(vehiculos), 1) as avg_vehiculos,
        ROUND(AVG(tiempo_espera), 1) as avg_tiempo_espera,
        ROUND(AVG(longitud_cola), 1) as avg_longitud_cola,
        ROUND(AVG(throughput), 1) as avg_throughput,
        ROUND(AVG(velocidad_promedio), 1) as avg_velocidad,
        ROUND(AVG(tiempo_viaje), 1) as avg_tiempo_viaje,
        SUM(incidentes) as total_incidentes,
        MAX(vehiculos) as max_vehiculos,
        MIN(vehiculos) as min_vehiculos
      FROM registros_trafico rt ${where}
    `).get(...params);

    const porCongestion = this.db.prepare(`
      SELECT nivel_congestion, COUNT(*) as cantidad,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM registros_trafico rt2 ${where}), 1) as porcentaje
      FROM registros_trafico rt ${where}
      GROUP BY nivel_congestion ORDER BY cantidad DESC
    `).all(...params, ...params);

    const porInterseccion = this.db.prepare(`
      SELECT i.nombre, i.id,
        COUNT(*) as registros,
        ROUND(AVG(rt.vehiculos), 1) as avg_vehiculos,
        ROUND(AVG(rt.tiempo_espera), 1) as avg_espera,
        ROUND(AVG(rt.throughput), 1) as avg_throughput,
        ROUND(AVG(rt.velocidad_promedio), 1) as avg_velocidad
      FROM registros_trafico rt
      LEFT JOIN intersecciones i ON rt.interseccion_id = i.id
      ${where}
      GROUP BY rt.interseccion_id ORDER BY avg_vehiculos DESC
    `).all(...params);

    const porPeriodo = this.db.prepare(`
      SELECT periodo,
        COUNT(*) as registros,
        ROUND(AVG(vehiculos), 1) as avg_vehiculos,
        ROUND(AVG(tiempo_espera), 1) as avg_espera,
        ROUND(AVG(throughput), 1) as avg_throughput
      FROM registros_trafico rt ${where}
      GROUP BY periodo
    `).all(...params);

    const comparativaControl = this.db.prepare(`
      SELECT tipo_control,
        COUNT(*) as registros,
        ROUND(AVG(vehiculos), 1) as avg_vehiculos,
        ROUND(AVG(tiempo_espera), 1) as avg_tiempo_espera,
        ROUND(AVG(longitud_cola), 1) as avg_cola,
        ROUND(AVG(throughput), 1) as avg_throughput,
        ROUND(AVG(velocidad_promedio), 1) as avg_velocidad,
        SUM(incidentes) as total_incidentes
      FROM registros_trafico rt
      WHERE 1=1
      GROUP BY tipo_control
    `).all();

    return { resumen, porCongestion, porInterseccion, porPeriodo, comparativaControl };
  }
}

module.exports = SQLiteTraficoRepository;
