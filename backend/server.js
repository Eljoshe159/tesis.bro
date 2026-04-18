'use strict';

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n Servidor LIMA EXPRESA corriendo en http://localhost:${PORT}`);
  console.log(` Dashboard en http://localhost:${PORT}/api/estadisticas`);
  console.log(` Trafico en http://localhost:${PORT}/api/trafico\n`);
});
