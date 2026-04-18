'use strict';

class GetAllTrafico {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(filters = {}) {
    return this.traficoRepository.findAll(filters);
  }
}

module.exports = GetAllTrafico;
