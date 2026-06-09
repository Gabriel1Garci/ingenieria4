// src/middleware/checkPermiso.js
// SIGDIM v1.1 — Middleware de control de acceso por representación

const Representacion = require("../models/Representacion");

/**
 * Middleware que verifica que:
 * 1. Existe una Representación ACTIVA para el abogado autenticado
 * 2. El campo de permiso solicitado está en true dentro del JSON de permisos
 */
const checkPermiso = (accion) => async (req, res, next) => {
  try {
    const { id: representacionId } = req.params;
    const abogadoId = req.user.id;

    const rep = await Representacion.findOne({
      where: { id: representacionId, abogadoId },
    });

    if (!rep) {
      return res.status(404).json({ error: "Representación no encontrada" });
    }

    if (!rep.estaActiva()) {
      return res.status(403).json({
        error: "La representación no está activa",
        estado: rep.estado,
      });
    }

    if (!rep.validarPermisos(accion)) {
      return res.status(403).json({
        error: `Sin permiso para: ${accion}`,
        permisosDisponibles: Object.keys(rep.permisos).filter(
          (k) => rep.permisos[k]
        ),
      });
    }

    req.representacion = rep;
    next();
  } catch (err) {
    res.status(500).json({ error: "Error interno en validación de permisos" });
  }
};

module.exports = checkPermiso;
