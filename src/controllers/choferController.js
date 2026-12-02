const db = require('../config/db');

exports.obtenerRolSalida = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT numero_economico, posicion_rol, estado FROM unidades WHERE chofer_id = ?',
      [req.usuario.id]
    );
    if (rows.length === 0) return res.status(404).json({ mensaje: 'Unidad no asignada al conductor.' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al consultar el rol', detalle: error.message });
  }
};

exports.obtenerServicioActivo = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, direccion, referencia, telefono_cliente, estado, fecha_hora 
       FROM servicios 
       WHERE chofer_id = ? AND estado IN ('asignado', 'en_camino') 
       ORDER BY fecha_hora DESC LIMIT 1`,
      [req.usuario.id]
    );
    res.json(rows[0] || null);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al consultar servicio', detalle: error.message });
  }
};

exports.actualizarEstadoServicio = async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  if (!['en_camino', 'completado'].includes(estado)) {
    return res.status(400).json({ mensaje: 'Estado no válido' });
  }

  try {
    const [result] = await db.query(
      'UPDATE servicios SET estado = ? WHERE id = ? AND chofer_id = ?',
      [estado, id, req.usuario.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'Servicio no encontrado o fue reasignado/cancelado.' });
    }

    if (estado === 'completado') {
      await db.query('UPDATE unidades SET estado = "disponible" WHERE chofer_id = ?', [req.usuario.id]);
    }

    res.json({ mensaje: `Servicio marcado como ${estado}` });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al actualizar servicio', detalle: error.message });
  }
};

exports.reportarIncidencia = async (req, res) => {
  const { tipo, descripcion } = req.body;
  try {
    await db.query(
      'INSERT INTO incidencias (chofer_id, tipo, descripcion, fecha_hora) VALUES (?, ?, ?, NOW())',
      [req.usuario.id, tipo, descripcion]
    );
    await db.query('UPDATE unidades SET estado = "ausente" WHERE chofer_id = ?', [req.usuario.id]);
    res.json({ mensaje: 'Incidencia registrada correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al registrar incidencia', detalle: error.message });
  }
};

exports.obtenerHistorial = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, direccion, referencia, estado, fecha_hora 
       FROM servicios WHERE chofer_id = ? ORDER BY fecha_hora DESC LIMIT 15`,
      [req.usuario.id]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener historial', detalle: error.message });
  }
};