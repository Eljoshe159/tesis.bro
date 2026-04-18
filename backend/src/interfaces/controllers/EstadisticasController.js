'use strict';

class EstadisticasController {
  constructor(getEstadisticas) {
    this.getEstadisticas = getEstadisticas;
  }

  async get(req, res) {
    try {
      const filters = {
        tipo_control: req.query.tipo_control,
        interseccion_id: req.query.interseccion_id,
      };
      const data = await this.getEstadisticas.execute(filters);
      res.json({ success: true, data });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

module.exports = EstadisticasController;
