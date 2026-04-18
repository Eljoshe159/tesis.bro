'use strict';

class UpdateTrafico {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(id, data) {
    const existing = this.traficoRepository.findById(id);
    if (!existing) throw new Error(`Registro con id ${id} no encontrado`);
    return this.traficoRepository.update(id, data);
  }
}

module.exports = UpdateTrafico;
