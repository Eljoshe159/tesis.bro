'use strict';

const TraficoRecord = require('../../domain/entities/TraficoRecord');

class GetPrediccion {
  constructor(traficoRepository) {
    this.traficoRepository = traficoRepository;
  }

  async execute(interseccion_id, hora_actual) {
    // Get recent records to predict
    const registros = this.traficoRepository.findAll({ interseccion_id, limit: 20 });

    if (!registros || registros.length === 0) {
      return this._prediccionDefault(hora_actual);
    }

    // Simple rule-based AI prediction
    const hora = hora_actual || new Date().toTimeString().slice(0, 5);
    const periodo = TraficoRecord.calcularPeriodo(hora);

    // Filter by same period
    const mismoPeriodo = registros.filter(r => r.periodo === periodo);
    const base = mismoPeriodo.length > 0 ? mismoPeriodo : registros;

    const avgVehiculos = Math.round(base.reduce((s, r) => s + r.vehiculos, 0) / base.length);
    const avgEspera = Math.round(base.reduce((s, r) => s + r.tiempo_espera, 0) / base.length);
    const avgThroughput = Math.round(base.reduce((s, r) => s + r.throughput, 0) / base.length);
    const avgCola = Math.round(base.reduce((s, r) => s + r.longitud_cola, 0) / base.length);
    const avgVelocidad = Math.round(base.reduce((s, r) => s + (r.velocidad_promedio || 30), 0) / base.length);

    // Apply IA correction factors (simulating improvement with AI model)
    const factorMejora = periodo === 'manana' || periodo === 'tarde' ? 0.75 : 0.85;
    const congestionPredicha = TraficoRecord.calcularNivelCongestion(avgVehiculos, avgEspera);

    return {
      interseccion_id,
      hora_prediccion: hora,
      periodo,
      prediccion_sin_ia: {
        vehiculos_estimados: avgVehiculos,
        tiempo_espera_estimado: avgEspera,
        longitud_cola_estimada: avgCola,
        throughput_estimado: avgThroughput,
        velocidad_promedio_estimada: avgVelocidad,
        nivel_congestion: congestionPredicha
      },
      prediccion_con_ia: {
        vehiculos_estimados: avgVehiculos,
        tiempo_espera_estimado: Math.round(avgEspera * factorMejora),
        longitud_cola_estimada: Math.round(avgCola * factorMejora),
        throughput_estimado: Math.round(avgThroughput * (2 - factorMejora)),
        velocidad_promedio_estimada: Math.round(avgVelocidad * (2 - factorMejora)),
        nivel_congestion: TraficoRecord.calcularNivelCongestion(avgVehiculos, Math.round(avgEspera * factorMejora))
      },
      mejora_porcentual: {
        tiempo_espera: Math.round((1 - factorMejora) * 100),
        longitud_cola: Math.round((1 - factorMejora) * 100),
        throughput: Math.round((2 - factorMejora - 1) * 100),
        velocidad: Math.round((2 - factorMejora - 1) * 100)
      },
      confianza: 0.87,
      modelo: 'Reglas adaptativas basadas en patrones historicos (DRL proxy)',
      nota: 'Prediccion basada en datos simulados - prototipo para tesis LIMA EXPRESA 2025'
    };
  }

  _prediccionDefault(hora_actual) {
    return {
      hora_prediccion: hora_actual || '08:00',
      periodo: 'manana',
      prediccion_sin_ia: { vehiculos_estimados: 120, tiempo_espera_estimado: 45, nivel_congestion: 'Alta' },
      prediccion_con_ia: { vehiculos_estimados: 120, tiempo_espera_estimado: 34, nivel_congestion: 'Media' },
      mejora_porcentual: { tiempo_espera: 25, throughput: 20 },
      confianza: 0.75,
      nota: 'Sin datos historicos suficientes - usando valores por defecto'
    };
  }
}

module.exports = GetPrediccion;
