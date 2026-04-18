'use strict';

class DeleteTrafico {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(id) {
    const existing = this.traficoRepository.findById(id);
    if (!existing) throw new Error(`Registro con id ${id} no encontrado`);
    return this.traficoRepository.delete(id);
  }
}

module.exports = DeleteTrafico;
