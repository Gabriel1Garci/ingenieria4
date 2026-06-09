// src/models/Representacion.js
// SIGDIM v1.1 — Módulo de Representación Legal
// Entidad principal del Sprint 2

const { DataTypes, Model } = require("sequelize");
const sequelize = require("../config/database");

class Representacion extends Model {
  /**
   * Verifica si el abogado tiene permiso para ejecutar una acción.
   * @param {string} accion - Nombre del permiso a verificar
   * @returns {boolean}
   */
  estaActiva() {
    return this.estado === "ACTIVA";
  }

  validarPermisos(accion) {
    if (!this.estaActiva()) return false;
    return this.permisos?.[accion] === true;
  }

  async revocar(motivo, ejecutadoPor) {
    this.estado = "REVOCADA";
    this.revocadaEn = new Date();
    this.motivoRevocacion = motivo;
    await this.save();

    // Invalidar sesión del abogado inmediatamente
    await SessionService.invalidarSesion(this.abogadoId);

    // Registrar en auditoría
    await AuditoriaService.registrar({
      accion: "REVOCAR_REPRESENTACION",
      entidad: "Representacion",
      entidadId: this.id,
      ejecutadoPor,
      detalle: { motivo, abogadoId: this.abogadoId },
    });

    // Notificar al solicitante
    await NotificacionService.enviar({
      usuarioId: this.solicitanteId,
      tipo: "REPRESENTACION_REVOCADA",
      mensaje: `Su representación con el abogado ha sido revocada. Motivo: ${motivo}`,
    });
  }
}

Representacion.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    solicitanteId: { type: DataTypes.UUID, allowNull: false },
    abogadoId: { type: DataTypes.UUID, allowNull: false },
    estado: {
      type: DataTypes.ENUM("ACTIVA", "REVOCADA", "VENCIDA"),
      defaultValue: "ACTIVA",
    },
    permisos: {
      type: DataTypes.JSON,
      defaultValue: {
        verExpediente: true,
        verDatosPersonales: false,
        modificarTramite: false,
        cargarDocumentos: true,
        enviarSolicitud: false,
      },
    },
    fechaInicio: { type: DataTypes.DATE, allowNull: false },
    fechaFin: { type: DataTypes.DATE, allowNull: true },
    revocadaEn: { type: DataTypes.DATE, allowNull: true },
    motivoRevocacion: { type: DataTypes.STRING, allowNull: true },
    creadaEn: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { sequelize, modelName: "Representacion", tableName: "representaciones" }
);

module.exports = Representacion;
