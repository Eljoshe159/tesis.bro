'use strict';

const DB = require('../database/db');

const db = new DB();

console.log('Sembrando datos de prueba para LIMA EXPRESA...\n');

// Insert intersections
const insertInterseccion = db.prepare(`
  INSERT OR IGNORE INTO intersecciones (nombre, ubicacion, latitud, longitud) VALUES (?, ?, ?, ?)
`);

const intersecciones = [
  ['Plaza Union - Via Expresa', 'Lima Centro - Paseo de la Republica', -12.0739, -77.0434],
  ['Trebol de Javier Prado - Linea Amarilla', 'San Isidro - Av. Javier Prado Este', -12.0887, -77.0201],
  ['Puente Huascar - Via de Evitamiento', 'El Agustino - Via de Evitamiento', -12.0458, -76.9967],
  ['Av. Grau - Via de Evitamiento', 'Lima Centro - Cruce Av. Grau', -12.0590, -77.0178],
  ['Av. Universitaria - Linea Amarilla', 'Los Olivos - Av. Universitaria Norte', -11.9789, -77.0634],
  ['Panamericana Norte - Linea Amarilla', 'Independencia - Panamericana Norte km 8', -11.9923, -77.0601],
  ['Av. Colonial - Via de Evitamiento', 'Cercado - Av. Colonial interseccion', -12.0467, -77.0834],
  ['Av. Brasil - Linea Amarilla', 'Pueblo Libre - Av. Brasil', -12.0745, -77.0789],
];

const insertManyIntersecciones = db.transaction((rows) => {
  for (const row of rows) insertInterseccion.run(...row);
});
insertManyIntersecciones(intersecciones);

const allIntersecciones = db.prepare('SELECT * FROM intersecciones').all();
console.log(`OK: ${allIntersecciones.length} intersecciones insertadas`);

// Generate mock traffic data
const insertTrafico = db.prepare(`
  INSERT INTO registros_trafico
    (interseccion_id, fecha, hora, periodo, tipo_control, vehiculos, tiempo_espera, longitud_cola, throughput, velocidad_promedio, nivel_congestion, tiempo_viaje, incidentes)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

function getNivelCongestion(vehiculos, tiempo_espera) {
  if (vehiculos > 150 && tiempo_espera > 60) return 'Critica';
  if (vehiculos > 100 && tiempo_espera > 30) return 'Alta';
  if (vehiculos > 60) return 'Media';
  return 'Baja';
}

function rand(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 10) / 10;
}

function getTrafficParams(hora, tipo_control) {
  const h = parseInt(hora.split(':')[0]);
  let base;

  // Traffic patterns based on Lima's real patterns
  if (h >= 6 && h <= 9) {
    // Morning rush hour
    base = { vehiculos: rand(120, 180), tiempo_espera: rand(45, 90), cola: rand(150, 280), throughput: rand(800, 1100), velocidad: rand(18, 28), viaje: rand(18, 30) };
  } else if (h >= 10 && h <= 12) {
    base = { vehiculos: rand(70, 110), tiempo_espera: rand(20, 45), cola: rand(80, 160), throughput: rand(900, 1300), velocidad: rand(28, 40), viaje: rand(12, 20) };
  } else if (h >= 13 && h <= 15) {
    // Midday medium peak
    base = { vehiculos: rand(90, 140), tiempo_espera: rand(30, 65), cola: rand(100, 220), throughput: rand(850, 1150), velocidad: rand(22, 35), viaje: rand(15, 25) };
  } else if (h >= 16 && h <= 20) {
    // Evening rush hour (worst in Lima)
    base = { vehiculos: rand(140, 200), tiempo_espera: rand(60, 120), cola: rand(200, 350), throughput: rand(700, 950), velocidad: rand(12, 22), viaje: rand(22, 45) };
  } else {
    // Night / low traffic
    base = { vehiculos: rand(20, 60), tiempo_espera: rand(8, 20), cola: rand(20, 70), throughput: rand(1000, 1500), velocidad: rand(40, 65), viaje: rand(6, 12) };
  }

  // If IA control, improve metrics (simulating 20-32% improvement from thesis references)
  if (tipo_control === 'ia') {
    const factor = (h >= 6 && h <= 9) || (h >= 16 && h <= 20) ? 0.72 : 0.82;
    base.tiempo_espera = Math.round(base.tiempo_espera * factor);
    base.cola = Math.round(base.cola * factor);
    base.throughput = Math.round(base.throughput * (2 - factor));
    base.velocidad = Math.round(base.velocidad * (2 - factor));
    base.viaje = Math.round(base.viaje * factor);
  }

  return base;
}

const horas = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];

function getPeriodo(hora) {
  const h = parseInt(hora.split(':')[0]);
  if (h >= 6 && h < 12) return 'manana';
  if (h >= 12 && h < 19) return 'tarde';
  return 'noche';
}

// Generate dates: January to March 2025 (pretest), June to August 2025 (postest)
function getDateRange(startMonth, endMonth) {
  const dates = [];
  const year = 2025;
  for (let m = startMonth; m <= endMonth; m++) {
    for (let d = 1; d <= 28; d += 4) { // Every 4 days to keep data manageable
      const month = String(m).padStart(2, '0');
      const day = String(d).padStart(2, '0');
      dates.push(`${year}-${month}-${day}`);
    }
  }
  return dates;
}

const pretestDates = getDateRange(1, 3); // Jan-Mar = control fijo
const posttestDates = getDateRange(6, 8); // Jun-Aug = IA

const seedAll = db.transaction(() => {
  let count = 0;

  for (const interseccion of allIntersecciones) {
    // Pretest data (control fijo)
    for (const fecha of pretestDates) {
      for (const hora of horas) {
        const p = getTrafficParams(hora, 'fijo');
        const nivel = getNivelCongestion(p.vehiculos, p.tiempo_espera);
        const periodo = getPeriodo(hora);
        const incidentes = Math.random() < 0.08 ? 1 : 0;
        insertTrafico.run(interseccion.id, fecha, hora, periodo, 'fijo', p.vehiculos, p.tiempo_espera, p.cola, p.throughput, p.velocidad, nivel, p.viaje, incidentes);
        count++;
      }
    }

    // Postest data (IA model)
    for (const fecha of posttestDates) {
      for (const hora of horas) {
        const p = getTrafficParams(hora, 'ia');
        const nivel = getNivelCongestion(p.vehiculos, p.tiempo_espera);
        const periodo = getPeriodo(hora);
        const incidentes = Math.random() < 0.03 ? 1 : 0;
        insertTrafico.run(interseccion.id, fecha, hora, periodo, 'ia', p.vehiculos, p.tiempo_espera, p.cola, p.throughput, p.velocidad, nivel, p.viaje, incidentes);
        count++;
      }
    }
  }
  return count;
});

const total = seedAll();
console.log(`OK: ${total} registros de trafico generados`);
console.log('\nResumen del seed:');
const stats = db.prepare(`
  SELECT tipo_control, COUNT(*) as registros, ROUND(AVG(tiempo_espera),1) as avg_espera, ROUND(AVG(throughput),1) as avg_throughput
  FROM registros_trafico GROUP BY tipo_control
`).all();
stats.forEach(s => console.log(`   ${s.tipo_control === 'fijo' ? 'Control Fijo (pretest)' : 'Modelo IA  (postest)'}: ${s.registros} registros | Espera avg: ${s.avg_espera}s | Throughput avg: ${s.avg_throughput} veh/h`));
console.log('\nSeed completado exitosamente!\n');
