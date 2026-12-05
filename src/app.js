const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authCtrl = require('./controllers/authController');
const choferCtrl = require('./controllers/choferController');
const clienteCtrl = require('./controllers/clienteController');
const { verificarToken } = require('./middlewares/auth');

const app = express();

// 1. Habilitar CORS para Web (localhost:8080) y móvil
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

// 2. Middleware de roles compatible con Azure SQL ('Conductor', 'Cliente', 'Administrador')
function soloRol(...rolesPermitidos) {
  const permitidosNormalizados = rolesPermitidos.map((r) => r.toLowerCase());
  return (req, res, next) => {
    const rolUsuario = (req.usuario?.rol || '').toLowerCase();
    // Equivalencia entre 'Conductor' (Azure SQL) y 'chofer' (rutas previas)
    const rolNormalizado = rolUsuario === 'conductor' ? 'chofer' : rolUsuario;

    if (
      !rolUsuario ||
      (!permitidosNormalizados.includes(rolUsuario) &&
        !permitidosNormalizados.includes(rolNormalizado))
    ) {
      return res.status(403).json({ message: 'Acceso denegado por rol' });
    }
    next();
  };
}

// 3. Ruta de Autenticación (acepta /api/auth/login y /login)
app.post('/api/auth/login', authCtrl.login);
app.post('/login', authCtrl.login);
app.post('/api/auth/registro', authCtrl.registro);

// 4. Rutas Chofer / Conductor
app.post('/api/chofer/ubicacion', verificarToken, soloRol('Conductor', 'chofer'), async (req, res) => {
  const lat = req.body.lat ?? req.body.latitud;
  const lng = req.body.lng ?? req.body.longitud;
  console.log(`GPS Chofer ${req.usuario.id}: ${lat}, ${lng}`);
  res.json({ mensaje: 'Ubicación actualizada' });
});

app.post('/api/chofer/incidencia', verificarToken, soloRol('Conductor', 'chofer'), async (req, res) => {
  const { tipo, descripcion } = req.body;
  console.log(`Incidencia Chofer ${req.usuario.id} [${tipo}]: ${descripcion}`);
  res.json({ mensaje: 'Incidencia registrada' });
});

app.post('/api/chofer/push-token', verificarToken, soloRol('Conductor', 'chofer'), async (req, res) => {
  const { fcm_token } = req.body;
  console.log(`Token Push Chofer ${req.usuario.id}: ${fcm_token}`);
  res.json({ mensaje: 'Token registrado' });
});

// 5. Rutas Cliente
app.post('/api/cliente/solicitar-taxi', verificarToken, soloRol('Cliente', 'cliente'), clienteCtrl.solicitarTaxi);
app.get('/api/cliente/solicitud-activa', verificarToken, soloRol('Cliente', 'cliente'), clienteCtrl.estadoSolicitudActiva);

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`API Radio Taxi Base 50 corriendo en puerto ${PORT}`));
