/* ============================================================
   LIMA EXPRESA - API Client
   Hexagonal Architecture - Frontend Adapter
   ============================================================ */

const BASE_URL = '';  // Same origin

const Api = (() => {

  async function _request(method, endpoint, body = null) {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${BASE_URL}${endpoint}`, options);
    const json = await res.json();

    if (!res.ok || !json.success) {
      throw new Error(json.error || `HTTP Error ${res.status}`);
    }
    return json;
  }

  function buildQuery(params = {}) {
    const q = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    return q ? `?${q}` : '';
  }

  return {
    /**
     * GET /api/estadisticas
     */
    fetchEstadisticas(filters = {}) {
      return _request('GET', `/api/estadisticas${buildQuery(filters)}`);
    },

    /**
     * GET /api/trafico
     */
    fetchTrafico(filters = {}) {
      return _request('GET', `/api/trafico${buildQuery(filters)}`);
    },

    /**
     * GET /api/trafico/:id
     */
    fetchTraficoById(id) {
      return _request('GET', `/api/trafico/${id}`);
    },

    /**
     * POST /api/trafico
     */
    createTrafico(data) {
      return _request('POST', '/api/trafico', data);
    },

    /**
     * PUT /api/trafico/:id
     */
    updateTrafico(id, data) {
      return _request('PUT', `/api/trafico/${id}`, data);
    },

    /**
     * DELETE /api/trafico/:id
     */
    deleteTrafico(id) {
      return _request('DELETE', `/api/trafico/${id}`);
    },

    /**
     * GET /api/prediccion
     */
    fetchPrediccion(interseccion_id = null, hora = null) {
      const params = {};
      if (interseccion_id) params.interseccion_id = interseccion_id;
      if (hora) params.hora = hora;
      return _request('GET', `/api/prediccion${buildQuery(params)}`);
    },

    /**
     * GET /api/intersecciones
     */
    fetchIntersecciones() {
      return _request('GET', '/api/intersecciones');
    },

    /**
     * GET /api/health
     */
    fetchHealth() {
      return _request('GET', '/api/health');
    },
  };
})();
