const db = require('../config/db');

exports.solicitarTaxi = async (req, res) => {
  const { direccion, referencia, telefono } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO servicios (cliente_id, direccion, referencia, telefono_cliente, estado, fecha_hora) 
       VALUES (?, ?, ?, ?, 'pendiente', NOW())`,
      [req.usuario.id, direccion, referencia, telefono]
    );
    res.status(201).json({
      id: result.insertId,
      mensaje: 'Solicitud enviada a la base. Esperando asignación de unidad.'
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al solicitar taxi', detalle: error.message });
  }
};

exports.estadoSolicitudActiva = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.direccion, s.referencia, s.estado, u.numero_economico, us.nombre AS nombre_chofer
       FROM servicios s
       LEFT JOIN unidades u ON s.chofer_id = u.chofer_id
       LEFT JOIN usuarios us ON s.chofer_id = us.id
       WHERE s.cliente_id = ? AND s.estado IN ('pendiente', 'asignado', 'en_camino')
       ORDER BY s.fecha_hora DESC LIMIT 1`,
      [req.usuario.id]
    );
    res.json(rows[0] || null);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al consultar estado', detalle: error.message });
  }
};