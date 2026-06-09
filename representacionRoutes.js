// src/routes/representacionRoutes.js
// SIGDIM v1.1 — Endpoints del Módulo de Representación Legal

const express = require("express");
const router = express.Router();
const { body, param, validationResult } = require("express-validator");
const auth = require("../middleware/auth");
const checkPermiso = require("../middleware/checkPermiso");
const RepresentacionController = require("../controllers/RepresentacionController");

// POST /api/representaciones
// Crear una nueva representación (solo el Solicitante puede asignar abogado)
router.post(
  "/",
  auth(["SOLICITANTE"]),
  [
    body("abogadoId").isUUID().withMessage("abogadoId debe ser un UUID válido"),
    body("permisos").isObject().withMessage("permisos debe ser un objeto JSON"),
    body("fechaFin").optional().isISO8601().withMessage("fechaFin debe ser una fecha ISO"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return RepresentacionController.crear(req, res);
  }
);

// GET /api/representaciones/:id/expediente
// El abogado consulta el expediente si tiene permiso verExpediente
router.get(
  "/:id/expediente",
  auth(["ABOGADO"]),
  checkPermiso("verExpediente"),
  RepresentacionController.verExpediente
);

// DELETE /api/representaciones/:id/revocar
// El Solicitante revoca la representación
router.delete(
  "/:id/revocar",
  auth(["SOLICITANTE", "ADMIN"]),
  [param("id").isUUID()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return RepresentacionController.revocar(req, res);
  }
);

module.exports = router;
