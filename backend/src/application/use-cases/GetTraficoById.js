'use strict';

class GetTraficoById {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(id) {
    const record = this.traficoRepository.findById(id);
    if (!record) throw new Error(`Registro con id ${id} no encontrado`);
    return record;
  }
}

module.exports = GetTraficoById;
