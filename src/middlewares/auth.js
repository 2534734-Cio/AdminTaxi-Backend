const jwt = require('jsonwebtoken');

exports.verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ mensaje: 'Acceso denegado. Token requerido.' });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ mensaje: 'Token inválido o expirado.' });
    req.usuario = decoded;
    next();
  });
};

exports.soloRol = (rolPermitido) => (req, res, next) => {
  if (req.usuario.rol !== rolPermitido) {
    return res.status(403).json({ mensaje: `Acceso exclusivo para rol: ${rolPermitido}` });
  }
  next();
};