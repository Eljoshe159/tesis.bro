'use strict';

const TraficoRecord = require('../../domain/entities/TraficoRecord');

class CreateTrafico {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(data) {
    if (!data.interseccion_id || !data.fecha || !data.hora || !data.vehiculos) {
      throw new Error('Campos requeridos: interseccion_id, fecha, hora, vehiculos');
    }
    // Auto-calculate nivel_congestion and periodo if not provided
    if (!data.nivel_congestion) {
      data.nivel_congestion = TraficoRecord.calcularNivelCongestion(data.vehiculos, data.tiempo_espera || 0);
    }
    if (!data.periodo) {
      data.periodo = TraficoRecord.calcularPeriodo(data.hora);
    }
    return this.traficoRepository.create(data);
  }
}

module.exports = CreateTrafico;
