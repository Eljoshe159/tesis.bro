'use strict';

class InterseccionController {
  constructor(getIntersecciones) {
    this.getIntersecciones = getIntersecciones;
  }

  async getAll(req, res) {
    try {
      const data = await this.getIntersecciones.execute();
      res.json({ success: true, total: data.length, data });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

module.exports = InterseccionController;
