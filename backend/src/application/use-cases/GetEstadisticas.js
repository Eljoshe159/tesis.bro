'use strict';

class GetEstadisticas {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(filters = {}) {
    return this.traficoRepository.getEstadisticas(filters);
  }
}

module.exports = GetEstadisticas;
