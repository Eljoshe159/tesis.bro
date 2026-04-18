'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');

// Infrastructure
const Database = require('./src/infrastructure/database/db');
const SQLiteTraficoRepository = require('./src/infrastructure/repositories/SQLiteTraficoRepository');
const SQLiteInterseccionRepository = require('./src/infrastructure/repositories/SQLiteInterseccionRepository');

// Use Cases
const GetAllTrafico = require('./src/application/use-cases/GetAllTrafico');
const GetTraficoById = require('./src/application/use-cases/GetTraficoById');
const CreateTrafico = require('./src/application/use-cases/CreateTrafico');
const UpdateTrafico = require('./src/application/use-cases/UpdateTrafico');
const DeleteTrafico = require('./src/application/use-cases/DeleteTrafico');
const GetEstadisticas = require('./src/application/use-cases/GetEstadisticas');
const GetPrediccion = require('./src/application/use-cases/GetPrediccion');
const GetIntersecciones = require('./src/application/use-cases/GetIntersecciones');

// Controllers
const TraficoController = require('./src/interfaces/controllers/TraficoController');
const InterseccionController = require('./src/interfaces/controllers/InterseccionController');
const EstadisticasController = require('./src/interfaces/controllers/EstadisticasController');
const PrediccionController = require('./src/interfaces/controllers/PrediccionController');

// Routes
const traficoRoutes = require('./src/interfaces/routes/trafico.routes');
const interseccionesRoutes = require('./src/interfaces/routes/intersecciones.routes');
const estadisticasRoutes = require('./src/interfaces/routes/estadisticas.routes');
const prediccionRoutes = require('./src/interfaces/routes/prediccion.routes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// Dependency Injection (Composition Root)
const db = new Database();

const traficoRepo = new SQLiteTraficoRepository(db);
const interseccionRepo = new SQLiteInterseccionRepository(db);

const getAllTrafico = new GetAllTrafico(traficoRepo);
const getTraficoById = new GetTraficoById(traficoRepo);
const createTrafico = new CreateTrafico(traficoRepo);
const updateTrafico = new UpdateTrafico(traficoRepo);
const deleteTrafico = new DeleteTrafico(traficoRepo);
const getEstadisticas = new GetEstadisticas(traficoRepo);
const getPrediccion = new GetPrediccion(traficoRepo);
const getIntersecciones = new GetIntersecciones(interseccionRepo);

const traficoController = new TraficoController(getAllTrafico, getTraficoById, createTrafico, updateTrafico, deleteTrafico);
const interseccionController = new InterseccionController(getIntersecciones);
const estadisticasController = new EstadisticasController(getEstadisticas);
const prediccionController = new PrediccionController(getPrediccion);

// Register routes
app.use('/api/trafico', traficoRoutes(traficoController));
app.use('/api/intersecciones', interseccionesRoutes(interseccionController));
app.use('/api/estadisticas', estadisticasRoutes(estadisticasController));
app.use('/api/prediccion', prediccionRoutes(prediccionController));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), sistema: 'LIMA EXPRESA - Monitor de Trafico' });
});

// Serve frontend index for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

module.exports = app;
