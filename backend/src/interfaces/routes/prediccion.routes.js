'use strict';

const { Router } = require('express');

module.exports = (controller) => {
  const router = Router();
  router.get('/', (req, res) => controller.get(req, res));
  return router;
};
