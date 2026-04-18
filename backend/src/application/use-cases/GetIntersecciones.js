'use strict';

class GetIntersecciones {
  constructor(interseccionRepository) {
    this.interseccionRepository = interseccionRepository;
  }

  async execute() {
    return this.interseccionRepository.findAll();
  }
}

module.exports = GetIntersecciones;
