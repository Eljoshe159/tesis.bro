'use strict';

class TraficoRecord {
  constructor({ id, interseccion_id, interseccion_nombre, fecha, hora, periodo, tipo_control, vehiculos, tiempo_espera, longitud_cola, throughput, velocidad_promedio, nivel_congestion, tiempo_viaje, incidentes, created_at }) {
    this.id = id;
    this.interseccion_id = interseccion_id;
    this.interseccion_nombre = interseccion_nombre || null;
    this.fecha = fecha;
    this.hora = hora;
    this.periodo = periodo;
    this.tipo_control = tipo_control || 'fijo';
    this.vehiculos = vehiculos;
    this.tiempo_espera = tiempo_espera;
    this.longitud_cola = longitud_cola;
    this.throughput = throughput;
    this.velocidad_promedio = velocidad_promedio;
    this.nivel_congestion = nivel_congestion;
    this.tiempo_viaje = tiempo_viaje;
    this.incidentes = incidentes || 0;
    this.created_at = created_at;
  }

  static calcularNivelCongestion(vehiculos, tiempo_espera) {
    if (vehiculos > 150 && tiempo_espera > 60) return 'Critica';
    if (vehiculos > 100 && tiempo_espera > 30) return 'Alta';
    if (vehiculos > 60) return 'Media';
    return 'Baja';
  }

  static calcularPeriodo(hora) {
    const h = parseInt(hora.split(':')[0], 10);
    if (h >= 6 && h < 12) return 'manana';
    if (h >= 12 && h < 19) return 'tarde';
    return 'noche';
  }
}

module.exports = TraficoRecord;
