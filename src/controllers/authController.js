const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../config/db');

const login = async (req, res) => {
  try {
    // Acepta 'correo', 'usuario' o 'nombreUsuario' desde la app móvil/web
    const identificador = req.body.correo || req.body.usuario || req.body.nombreUsuario;
    const { password } = req.body;

    if (!identificador || !password) {
      return res.status(400).json({ message: 'Usuario/correo y contraseña requeridos' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('identificador', sql.NVarChar(150), identificador.trim())
      .query(`
        SELECT IdUsuario, NombreUsuario, Correo, PasswordHash, Rol, Activo
        FROM dbo.Usuarios
        WHERE (Correo = @identificador OR NombreUsuario = @identificador)
          AND Activo = 1
      `);

    const usuario = result.recordset[0];

    if (!usuario || !usuario.PasswordHash) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // bcryptjs valida correctamente hashes con prefijo $2a$, $2b$ y $2y$
    const passwordValido = await bcrypt.compare(password, usuario.PasswordHash);

    if (!passwordValido) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Rol exacto de Azure SQL: 'Administrador', 'Conductor' o 'Cliente'
    const rolDB = usuario.Rol;

    const token = jwt.sign(
      { id: usuario.IdUsuario, rol: rolDB },
      process.env.JWT_SECRET || 'secreto_temporal',
      { expiresIn: '8h' }
    );

    return res.json({
      message: 'Login exitoso',
      token,
      usuario: {
        id: usuario.IdUsuario,
        nombre: usuario.NombreUsuario,
        correo: usuario.Correo,
        rol: rolDB,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
};

module.exports = { login };