'use strict';

class PrediccionController {
  constructor(getPrediccion) {
    this.getPrediccion = getPrediccion;
  }

  async get(req, res) {
    try {
      const interseccion_id = req.query.interseccion_id ? parseInt(req.query.interseccion_id) : null;
      const hora = req.query.hora || null;
      const data = await this.getPrediccion.execute(interseccion_id, hora);
      res.json({ success: true, data });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

module.exports = PrediccionController;
