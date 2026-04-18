'use strict';

class TraficoController {
  constructor(getAllTrafico, getTraficoById, createTrafico, updateTrafico, deleteTrafico) {
    this.getAllTrafico = getAllTrafico;
    this.getTraficoById = getTraficoById;
    this.createTrafico = createTrafico;
    this.updateTrafico = updateTrafico;
    this.deleteTrafico = deleteTrafico;
  }

  async getAll(req, res) {
    try {
      const filters = {
        interseccion_id: req.query.interseccion_id,
        tipo_control: req.query.tipo_control,
        nivel_congestion: req.query.nivel_congestion,
        periodo: req.query.periodo,
        fecha_inicio: req.query.fecha_inicio,
        fecha_fin: req.query.fecha_fin,
        limit: req.query.limit || 100,
        offset: req.query.offset || 0,
      };
      const data = await this.getAllTrafico.execute(filters);
      res.json({ success: true, total: data.length, data });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getById(req, res) {
    try {
      const data = await this.getTraficoById.execute(parseInt(req.params.id));
      res.json({ success: true, data });
    } catch (err) {
      res.status(404).json({ success: false, error: err.message });
    }
  }

  async create(req, res) {
    try {
      const data = await this.createTrafico.execute(req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  async update(req, res) {
    try {
      const data = await this.updateTrafico.execute(parseInt(req.params.id), req.body);
      res.json({ success: true, data });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  async delete(req, res) {
    try {
      const data = await this.deleteTrafico.execute(parseInt(req.params.id));
      res.json({ success: true, data });
    } catch (err) {
      res.status(404).json({ success: false, error: err.message });
    }
  }
}

module.exports = TraficoController;
