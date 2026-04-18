/* ============================================================
   LIMA EXPRESA - Main Application
   Dashboard, Records, Prediction, Form
   ============================================================ */

'use strict';

// ── STATE ─────────────────────────────────────────────────────
const State = {
  estadisticas: null,
  intersecciones: [],
  trafico: [],
  currentPage: 1,
  pageSize: 50,
  totalRecords: 0,
  filters: {},
  charts: {},
  autoRefreshTimer: null,
};

// ── HELPERS ────────────────────────────────────────────────────
function fmt(val, decimals = 1) {
  if (val === null || val === undefined) return '--';
  return Number(val).toFixed(decimals);
}

function fmtInt(val) {
  if (val === null || val === undefined) return '--';
  return Math.round(val).toLocaleString('es-PE');
}

function congestionBadge(nivel) {
  const map = { Baja: 'badge-baja', Media: 'badge-media', Alta: 'badge-alta', Critica: 'badge-critica' };
  return `<span class="badge ${map[nivel] || ''}">${nivel || '--'}</span>`;
}

function controlBadge(tipo) {
  if (tipo === 'ia') return '<span class="badge badge-control-ia">Modelo IA</span>';
  return '<span class="badge badge-control-fijo">Control Fijo</span>';
}

function periodoBadge(periodo) {
  const map = { manana: 'Manana', tarde: 'Tarde', noche: 'Noche' };
  return `<span class="badge badge-periodo-${periodo || ''}">${map[periodo] || periodo}</span>`;
}

function updateClock() {
  const now = new Date();
  const el = document.getElementById('headerTime');
  if (el) el.textContent = now.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'medium' });
}

function showAlert(id, msg, type = 'success') {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `form-alert ${type}`;
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 5000);
}

// ── TAB NAVIGATION ─────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${tab}`).classList.add('active');

      if (tab === 'registros') loadTrafico();
      if (tab === 'prediccion') loadPrediccionIntersecciones();
    });
  });
}

// ── INTERSECCIONES ─────────────────────────────────────────────
async function loadIntersecciones() {
  try {
    const res = await Api.fetchIntersecciones();
    State.intersecciones = res.data || [];
    populateInterseccionDropdowns();
  } catch (e) {
    console.error('Error cargando intersecciones:', e);
  }
}

function populateInterseccionDropdowns() {
  const selectors = ['#filterInterseccion', '#formInterseccion', '#predInterseccion'];
  selectors.forEach(sel => {
    const el = document.querySelector(sel);
    if (!el) return;
    const firstOpt = el.options[0];
    el.innerHTML = '';
    el.appendChild(firstOpt);
    State.intersecciones.forEach(i => {
      const opt = document.createElement('option');
      opt.value = i.id;
      opt.textContent = i.nombre;
      el.appendChild(opt);
    });
  });
}

function loadPrediccionIntersecciones() {
  // Already populated from global load, no extra action needed
}

// ── ESTADISTICAS (DASHBOARD) ───────────────────────────────────
async function loadEstadisticas() {
  try {
    const res = await Api.fetchEstadisticas();
    State.estadisticas = res.data;
    renderKPIs(res.data);
    renderComparativa(res.data);
    renderCharts(res.data);
    renderStatsIntersecciones(res.data);
  } catch (e) {
    console.error('Error cargando estadisticas:', e);
  }
}

function renderKPIs(data) {
  const r = data.resumen || {};
  document.getElementById('kpiVehiculos').textContent = fmtInt(r.avg_vehiculos);
  document.getElementById('kpiVehiculosSub').textContent = `Max: ${fmtInt(r.max_vehiculos)} | Min: ${fmtInt(r.min_vehiculos)}`;

  document.getElementById('kpiEspera').textContent = `${fmt(r.avg_tiempo_espera)} s`;
  document.getElementById('kpiEsperaSub').textContent = 'promedio general';

  document.getElementById('kpiThroughput').textContent = fmtInt(r.avg_throughput);
  document.getElementById('kpiThroughputSub').textContent = 'vehiculos/hora promedio';

  document.getElementById('kpiVelocidad').textContent = `${fmt(r.avg_velocidad)} km/h`;
  document.getElementById('kpiVelocidadSub').textContent = 'velocidad promedio';

  document.getElementById('kpiIncidentes').textContent = fmtInt(r.total_incidentes);
  document.getElementById('kpiIncidentesSub').textContent = 'total registrados';

  document.getElementById('kpiRegistros').textContent = fmtInt(r.total_registros);
  document.getElementById('kpiRegistrosSub').textContent = 'en base de datos';
}

function renderComparativa(data) {
  const ctrl = data.comparativaControl || [];
  const fijo = ctrl.find(c => c.tipo_control === 'fijo') || {};
  const ia   = ctrl.find(c => c.tipo_control === 'ia') || {};

  function mejoraPct(valFijo, valIa, lower_is_better = true) {
    if (!valFijo || !valIa) return { txt: '--', cls: 'mejora-neutral' };
    const pct = ((valIa - valFijo) / valFijo * 100);
    const improved = lower_is_better ? pct < 0 : pct > 0;
    const absPct = Math.abs(pct).toFixed(1);
    const sign = pct > 0 ? '+' : '';
    return {
      txt: `${sign}${pct.toFixed(1)}%`,
      cls: improved ? 'mejora-positive' : 'mejora-negative',
    };
  }

  function diff(a, b, unit = '', lower = true) {
    if (!a || !b) return '--';
    const d = (b - a);
    const s = d > 0 ? '+' : '';
    return `${s}${d.toFixed(1)}${unit}`;
  }

  const rows = [
    {
      label: 'Vehiculos Promedio / Hora',
      fijo: `${fmt(fijo.avg_vehiculos)} veh`,
      ia: `${fmt(ia.avg_vehiculos)} veh`,
      diff: diff(fijo.avg_vehiculos, ia.avg_vehiculos, ' veh', false),
      ...mejoraPct(fijo.avg_vehiculos, ia.avg_vehiculos, false),
    },
    {
      label: 'Tiempo de Espera Promedio',
      fijo: `${fmt(fijo.avg_tiempo_espera)} s`,
      ia: `${fmt(ia.avg_tiempo_espera)} s`,
      diff: diff(fijo.avg_tiempo_espera, ia.avg_tiempo_espera, ' s', true),
      ...mejoraPct(fijo.avg_tiempo_espera, ia.avg_tiempo_espera, true),
    },
    {
      label: 'Longitud de Cola Promedio',
      fijo: `${fmt(fijo.avg_cola)} m`,
      ia: `${fmt(ia.avg_cola)} m`,
      diff: diff(fijo.avg_cola, ia.avg_cola, ' m', true),
      ...mejoraPct(fijo.avg_cola, ia.avg_cola, true),
    },
    {
      label: 'Throughput Promedio',
      fijo: `${fmt(fijo.avg_throughput)} veh/h`,
      ia: `${fmt(ia.avg_throughput)} veh/h`,
      diff: diff(fijo.avg_throughput, ia.avg_throughput, ' veh/h', false),
      ...mejoraPct(fijo.avg_throughput, ia.avg_throughput, false),
    },
    {
      label: 'Velocidad Promedio',
      fijo: `${fmt(fijo.avg_velocidad)} km/h`,
      ia: `${fmt(ia.avg_velocidad)} km/h`,
      diff: diff(fijo.avg_velocidad, ia.avg_velocidad, ' km/h', false),
      ...mejoraPct(fijo.avg_velocidad, ia.avg_velocidad, false),
    },
    {
      label: 'Total Incidentes',
      fijo: `${fijo.total_incidentes || 0}`,
      ia: `${ia.total_incidentes || 0}`,
      diff: diff(fijo.total_incidentes, ia.total_incidentes, '', true),
      ...mejoraPct(fijo.total_incidentes || 1, ia.total_incidentes || 0, true),
    },
    {
      label: 'Total Registros',
      fijo: `${fmtInt(fijo.registros)}`,
      ia: `${fmtInt(ia.registros)}`,
      diff: '--',
      txt: '--', cls: 'mejora-neutral',
    },
  ];

  const tbody = document.getElementById('comparativaBody');
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td class="td-label">${r.label}</td>
      <td class="td-fijo">${r.fijo}</td>
      <td class="td-ia">${r.ia}</td>
      <td class="${r.cls}">${r.diff}</td>
      <td class="${r.cls} font-bold">${r.txt}</td>
    </tr>
  `).join('');
}

// ── CHARTS ──────────────────────────────────────────────────────
function destroyChart(key) {
  if (State.charts[key]) {
    State.charts[key].destroy();
    delete State.charts[key];
  }
}

const CHART_COLORS = {
  blue:   'rgba(59,130,246,0.8)',
  green:  'rgba(16,185,129,0.8)',
  yellow: 'rgba(245,158,11,0.8)',
  red:    'rgba(239,68,68,0.8)',
  purple: 'rgba(139,92,246,0.8)',
  teal:   'rgba(6,182,212,0.8)',
  orange: 'rgba(249,115,22,0.8)',
};

const CHART_DEFAULTS = {
  plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
    y: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' } },
  },
};

function renderCharts(data) {
  renderChartIntersecciones(data.porInterseccion || []);
  renderChartCongestion(data.porCongestion || []);
  renderChartComparativa(data.comparativaControl || [], data.porPeriodo || []);
  renderChartPeriodo(data.porPeriodo || []);
}

function renderChartIntersecciones(porInterseccion) {
  destroyChart('intersecciones');
  const ctx = document.getElementById('chartIntersecciones');
  if (!ctx) return;

  const labels = porInterseccion.map(i => {
    const parts = (i.nombre || '').split(' - ');
    return parts[0] || i.nombre;
  });

  State.charts['intersecciones'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Veh. Prom. / Hora',
        data: porInterseccion.map(i => i.avg_vehiculos),
        backgroundColor: CHART_COLORS.blue,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#64748b', font: { size: 10 }, maxRotation: 35 }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' } },
      },
    },
  });
}

function renderChartCongestion(porCongestion) {
  destroyChart('congestion');
  const ctx = document.getElementById('chartCongestion');
  if (!ctx) return;

  const colorMap = { Baja: CHART_COLORS.green, Media: CHART_COLORS.yellow, Alta: CHART_COLORS.orange, Critica: CHART_COLORS.red };
  const labels = porCongestion.map(c => `${c.nivel_congestion} (${c.porcentaje}%)`);
  const colors = porCongestion.map(c => colorMap[c.nivel_congestion] || CHART_COLORS.teal);

  State.charts['congestion'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: porCongestion.map(c => c.cantidad),
        backgroundColor: colors,
        borderColor: '#1e293b',
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 10 }, padding: 10 } },
      },
      cutout: '60%',
    },
  });
}

function renderChartComparativa(comparativaControl, porPeriodo) {
  destroyChart('comparativa');
  const ctx = document.getElementById('chartComparativa');
  if (!ctx) return;

  const fijo = comparativaControl.find(c => c.tipo_control === 'fijo') || {};
  const ia   = comparativaControl.find(c => c.tipo_control === 'ia') || {};

  const labels = ['Manana', 'Tarde', 'Noche'];
  const periodoMap = {};
  porPeriodo.forEach(p => { periodoMap[p.periodo] = p; });

  // For simplicity, show control comparison + per-period for fijo
  State.charts['comparativa'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Control Fijo', 'Modelo IA'],
      datasets: [
        {
          label: 'Tiempo Espera Prom. (s)',
          data: [fijo.avg_tiempo_espera || 0, ia.avg_tiempo_espera || 0],
          backgroundColor: [CHART_COLORS.red, CHART_COLORS.green],
          borderRadius: 4,
          yAxisID: 'y',
        },
        {
          label: 'Throughput Prom. (veh/h)',
          data: [fijo.avg_throughput || 0, ia.avg_throughput || 0],
          backgroundColor: [
            'rgba(239,68,68,0.35)',
            'rgba(16,185,129,0.35)',
          ],
          borderColor: [CHART_COLORS.red, CHART_COLORS.green],
          borderWidth: 2,
          type: 'line',
          tension: 0.3,
          yAxisID: 'y2',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 10 } } },
      },
      scales: {
        x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y:  { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' }, title: { display: true, text: 'Espera (s)', color: '#64748b', font: { size: 10 } } },
        y2: { position: 'right', ticks: { color: '#64748b', font: { size: 10 } }, grid: { display: false }, title: { display: true, text: 'Throughput', color: '#64748b', font: { size: 10 } } },
      },
    },
  });
}

function renderChartPeriodo(porPeriodo) {
  destroyChart('periodo');
  const ctx = document.getElementById('chartPeriodo');
  if (!ctx) return;

  const order = ['manana', 'tarde', 'noche'];
  const labels = { manana: 'Manana', tarde: 'Tarde', noche: 'Noche' };
  const periodoColors = { manana: CHART_COLORS.yellow, tarde: CHART_COLORS.orange, noche: CHART_COLORS.purple };

  const sorted = order.map(k => porPeriodo.find(p => p.periodo === k) || { periodo: k, avg_throughput: 0, avg_vehiculos: 0, avg_espera: 0 });

  State.charts['periodo'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(p => labels[p.periodo] || p.periodo),
      datasets: [
        {
          label: 'Throughput Prom. (veh/h)',
          data: sorted.map(p => p.avg_throughput),
          backgroundColor: sorted.map(p => periodoColors[p.periodo] || CHART_COLORS.blue),
          borderRadius: 4,
          yAxisID: 'y',
        },
        {
          label: 'Vehiculos Prom.',
          data: sorted.map(p => p.avg_vehiculos),
          backgroundColor: sorted.map(p => periodoColors[p.periodo].replace('0.8)', '0.3)')),
          borderColor: sorted.map(p => periodoColors[p.periodo]),
          borderWidth: 2,
          type: 'line',
          tension: 0.3,
          yAxisID: 'y2',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { size: 10 } } },
      },
      scales: {
        x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y:  { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' }, title: { display: true, text: 'Throughput', color: '#64748b', font: { size: 10 } } },
        y2: { position: 'right', ticks: { color: '#64748b', font: { size: 10 } }, grid: { display: false }, title: { display: true, text: 'Vehiculos', color: '#64748b', font: { size: 10 } } },
      },
    },
  });
}

function renderStatsIntersecciones(data) {
  const rows = data.porInterseccion || [];
  const tbody = document.getElementById('statsInterseccionBody');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="loading-cell">Sin datos</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((r, idx) => `
    <tr>
      <td class="text-muted">${idx + 1}</td>
      <td class="font-bold">${r.nombre || r.id}</td>
      <td>${fmtInt(r.registros)}</td>
      <td>${fmt(r.avg_vehiculos)} veh/h</td>
      <td>${fmt(r.avg_espera)} s</td>
      <td>${fmt(r.avg_throughput)} veh/h</td>
      <td>${fmt(r.avg_velocidad)} km/h</td>
    </tr>
  `).join('');
}

// ── TRAFFIC RECORDS TABLE ─────────────────────────────────────
async function loadTrafico() {
  const params = {
    ...State.filters,
    limit: State.pageSize,
    offset: (State.currentPage - 1) * State.pageSize,
  };

  try {
    const tbody = document.getElementById('traficoBody');
    tbody.innerHTML = '<tr><td colspan="13" class="loading-cell">Cargando...</td></tr>';

    const res = await Api.fetchTrafico(params);
    State.trafico = res.data || [];
    State.totalRecords = res.total || 0;

    document.getElementById('recordCount').textContent = `${fmtInt(State.totalRecords)} registros`;

    renderTraficoTable(State.trafico);
    renderPagination();
  } catch (e) {
    document.getElementById('traficoBody').innerHTML = `<tr><td colspan="13" class="loading-cell text-red">Error: ${e.message}</td></tr>`;
  }
}

function renderTraficoTable(data) {
  const tbody = document.getElementById('traficoBody');
  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="13" class="loading-cell">No hay registros con los filtros aplicados</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(r => `
    <tr>
      <td class="text-muted">${r.id}</td>
      <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;" title="${r.interseccion_nombre || r.interseccion_id}">
        ${(r.interseccion_nombre || r.interseccion_id || '--').split(' - ')[0]}
      </td>
      <td>${r.fecha || '--'}</td>
      <td>${r.hora || '--'}</td>
      <td>${periodoBadge(r.periodo)}</td>
      <td>${controlBadge(r.tipo_control)}</td>
      <td class="font-bold">${fmtInt(r.vehiculos)}</td>
      <td>${fmt(r.tiempo_espera)} s</td>
      <td>${fmt(r.longitud_cola)} m</td>
      <td>${fmt(r.throughput)}</td>
      <td>${fmt(r.velocidad_promedio)}</td>
      <td>${congestionBadge(r.nivel_congestion)}</td>
      <td>
        <button class="btn-danger" onclick="deleteRecord(${r.id})">Eliminar</button>
      </td>
    </tr>
  `).join('');
}

function renderPagination() {
  const totalPages = Math.ceil(State.totalRecords / State.pageSize) || 1;
  document.getElementById('pageInfo').textContent = `Pagina ${State.currentPage} de ${totalPages}`;
  document.getElementById('btnPrevPage').disabled = State.currentPage <= 1;
  document.getElementById('btnNextPage').disabled = State.currentPage >= totalPages;
}

async function deleteRecord(id) {
  if (!confirm(`Eliminar registro ID ${id}?`)) return;
  try {
    await Api.deleteTrafico(id);
    await loadTrafico();
    await loadEstadisticas();
  } catch (e) {
    alert(`Error al eliminar: ${e.message}`);
  }
}

window.deleteRecord = deleteRecord;

function initFilters() {
  document.getElementById('btnApplyFilters').addEventListener('click', () => {
    State.filters = {
      interseccion_id: document.getElementById('filterInterseccion').value,
      tipo_control: document.getElementById('filterControl').value,
      nivel_congestion: document.getElementById('filterCongestion').value,
      periodo: document.getElementById('filterPeriodo').value,
      fecha_inicio: document.getElementById('filterFechaInicio').value,
      fecha_fin: document.getElementById('filterFechaFin').value,
    };
    State.currentPage = 1;
    loadTrafico();
  });

  document.getElementById('btnClearFilters').addEventListener('click', () => {
    document.getElementById('filterInterseccion').value = '';
    document.getElementById('filterControl').value = '';
    document.getElementById('filterCongestion').value = '';
    document.getElementById('filterPeriodo').value = '';
    document.getElementById('filterFechaInicio').value = '';
    document.getElementById('filterFechaFin').value = '';
    State.filters = {};
    State.currentPage = 1;
    loadTrafico();
  });

  document.getElementById('btnPrevPage').addEventListener('click', () => {
    if (State.currentPage > 1) { State.currentPage--; loadTrafico(); }
  });

  document.getElementById('btnNextPage').addEventListener('click', () => {
    State.currentPage++;
    loadTrafico();
  });

  document.getElementById('btnRefreshRecords').addEventListener('click', loadTrafico);
  document.getElementById('btnRefreshStats').addEventListener('click', loadEstadisticas);
}

// ── PREDICCION ─────────────────────────────────────────────────
function initPrediccion() {
  document.getElementById('btnPrediccion').addEventListener('click', async () => {
    const interseccion_id = document.getElementById('predInterseccion').value || null;
    const hora = document.getElementById('predHora').value || null;

    const btn = document.getElementById('btnPrediccion');
    btn.textContent = 'Calculando...';
    btn.disabled = true;

    try {
      const res = await Api.fetchPrediccion(interseccion_id, hora);
      renderPrediccion(res.data);
    } catch (e) {
      alert(`Error en prediccion: ${e.message}`);
    } finally {
      btn.textContent = 'Generar Prediccion';
      btn.disabled = false;
    }
  });
}

function renderPrediccion(data) {
  const result = document.getElementById('prediccionResult');
  result.style.display = 'block';

  const periodoLabels = { manana: 'Periodo: Manana (06:00-12:00)', tarde: 'Periodo: Tarde (12:00-19:00)', noche: 'Periodo: Noche (19:00-06:00)' };
  document.getElementById('predPeriodoLabel').textContent = periodoLabels[data.periodo] || data.periodo || '';
  document.getElementById('predHoraLabel').textContent = `Hora: ${data.hora_prediccion || '--'}`;
  document.getElementById('predConfianzaLabel').textContent = `Confianza: ${((data.confianza || 0) * 100).toFixed(0)}%`;

  // Sin IA
  const sin = data.prediccion_sin_ia || {};
  document.getElementById('pSinVehiculos').textContent = `${fmtInt(sin.vehiculos_estimados)} veh/h`;
  document.getElementById('pSinEspera').textContent = `${fmt(sin.tiempo_espera_estimado)} s`;
  document.getElementById('pSinCola').textContent = sin.longitud_cola_estimada !== undefined ? `${fmt(sin.longitud_cola_estimada)} m` : '--';
  document.getElementById('pSinThroughput').textContent = sin.throughput_estimado !== undefined ? `${fmtInt(sin.throughput_estimado)} veh/h` : '--';
  document.getElementById('pSinVelocidad').textContent = sin.velocidad_promedio_estimada !== undefined ? `${fmt(sin.velocidad_promedio_estimada)} km/h` : '--';
  document.getElementById('pSinCongestion').innerHTML = congestionBadge(sin.nivel_congestion);

  // Con IA
  const con = data.prediccion_con_ia || {};
  document.getElementById('pConVehiculos').textContent = `${fmtInt(con.vehiculos_estimados)} veh/h`;
  document.getElementById('pConEspera').textContent = `${fmt(con.tiempo_espera_estimado)} s`;
  document.getElementById('pConCola').textContent = con.longitud_cola_estimada !== undefined ? `${fmt(con.longitud_cola_estimada)} m` : '--';
  document.getElementById('pConThroughput').textContent = con.throughput_estimado !== undefined ? `${fmtInt(con.throughput_estimado)} veh/h` : '--';
  document.getElementById('pConVelocidad').textContent = con.velocidad_promedio_estimada !== undefined ? `${fmt(con.velocidad_promedio_estimada)} km/h` : '--';
  document.getElementById('pConCongestion').innerHTML = congestionBadge(con.nivel_congestion);

  // Improvement bars
  const m = data.mejora_porcentual || {};
  setProgressBar('barEspera', 'mejoraEspera', m.tiempo_espera || 0, 'reduccion');
  setProgressBar('barCola', 'mejoraCola', m.longitud_cola || 0, 'reduccion');
  setProgressBar('barThroughput', 'mejoraThroughput', m.throughput || 0, 'incremento');
  setProgressBar('barVelocidad', 'mejoraVelocidad', m.velocidad || 0, 'incremento');

  document.getElementById('predNota').textContent = data.nota || '';
}

function setProgressBar(barId, labelId, pct, type) {
  const bar = document.getElementById(barId);
  const label = document.getElementById(labelId);
  const clamped = Math.min(Math.max(pct, 0), 100);
  setTimeout(() => { if (bar) bar.style.width = `${clamped}%`; }, 100);
  if (label) label.textContent = `${type === 'reduccion' ? '-' : '+'}${pct}%`;
}

// ── FORM ───────────────────────────────────────────────────────
function initForm() {
  // Set today's date by default
  const today = new Date().toISOString().split('T')[0];
  const formFecha = document.getElementById('formFecha');
  if (formFecha) formFecha.value = today;

  document.getElementById('traficoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnSubmit');
    btn.textContent = 'Guardando...';
    btn.disabled = true;

    try {
      const formData = new FormData(e.target);
      const data = {};
      formData.forEach((v, k) => {
        if (v !== '') data[k] = isNaN(v) || v === '' ? v : Number(v);
      });

      await Api.createTrafico(data);
      showAlert('formAlert', 'Registro guardado exitosamente.', 'success');
      e.target.reset();
      if (formFecha) formFecha.value = today;
      await loadEstadisticas();
    } catch (err) {
      showAlert('formAlert', `Error: ${err.message}`, 'error');
    } finally {
      btn.textContent = 'Guardar Registro';
      btn.disabled = false;
    }
  });

  document.getElementById('btnResetForm').addEventListener('click', () => {
    document.getElementById('traficoForm').reset();
    const formFecha = document.getElementById('formFecha');
    if (formFecha) formFecha.value = new Date().toISOString().split('T')[0];
    document.getElementById('formAlert').style.display = 'none';
  });
}

// ── AUTO REFRESH ───────────────────────────────────────────────
function startAutoRefresh() {
  State.autoRefreshTimer = setInterval(async () => {
    const activeTab = document.querySelector('.tab-btn.active');
    if (!activeTab) return;
    const tab = activeTab.dataset.tab;
    if (tab === 'dashboard') await loadEstadisticas();
    if (tab === 'registros') await loadTrafico();
  }, 30000);
}

// ── INIT ───────────────────────────────────────────────────────
async function init() {
  updateClock();
  setInterval(updateClock, 1000);

  initTabs();
  initFilters();
  initPrediccion();
  initForm();

  // Load data
  await loadIntersecciones();
  await loadEstadisticas();

  startAutoRefresh();
}

document.addEventListener('DOMContentLoaded', init);
