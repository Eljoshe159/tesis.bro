'use strict';

/**
 * Port (interface) for TraficoRepository
 * Defines the contract that any infrastructure adapter must fulfill
 */
class ITraficoRepository {
  findAll(filters) { throw new Error('Not implemented'); }
  findById(id) { throw new Error('Not implemented'); }
  create(data) { throw new Error('Not implemented'); }
  update(id, data) { throw new Error('Not implemented'); }
  delete(id) { throw new Error('Not implemented'); }
  getEstadisticas(filters) { throw new Error('Not implemented'); }
  getPrediccion(interseccion_id) { throw new Error('Not implemented'); }
}

module.exports = ITraficoRepository;
