'use strict';

class Interseccion {
  constructor({ id, nombre, ubicacion, latitud, longitud, created_at }) {
    this.id = id;
    this.nombre = nombre;
    this.ubicacion = ubicacion;
    this.latitud = latitud;
    this.longitud = longitud;
    this.created_at = created_at;
  }
}

module.exports = Interseccion;
