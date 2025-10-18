const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const cookieParser = require('cookie-parser');
const connectDB = require('./database/connection');
require('dotenv').config();

const app = express();

connectDB();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(session({
  secret: process.env.JWT_SECRET || 'mi_secreto_de_sesion_super_seguro',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false,
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true
  }
}));

app.use((req, res, next) => {
  res.locals.user = req.session && req.session.user ? req.session.user : null;
  res.locals.success = req.session && req.session.success ? req.session.success : null;
  res.locals.error = req.session && req.session.error ? req.session.error : null;
  
  if (req.session) {
    delete req.session.success;
    delete req.session.error;
  }
  
  next();
});

if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./routes/authRouter'));
app.use('/api/users', require('./routes/userRouter'));
app.use('/api/products', require('./routes/productRouter'));
app.use('/api/sales', require('./routes/saleRouter'));
app.use('/api/alerts', require('./routes/alertRouter'));

app.use('/', require('./routes/viewRoutes'));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada'
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Error del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
    ╔═══════════════════════════════════════╗
    ║   🏥 Farmacia Nova Salud              ║
    ║   Servidor: http://localhost:${PORT}     ║
    ║   Ambiente: ${process.env.NODE_ENV || 'development'}              ║
    ║   Frontend: ✅ EJS Views              ║
    ║   API: ✅ REST API                    ║
    ╚═══════════════════════════════════════╝
  `);
});

process.on('unhandledRejection', (err) => {
  console.error('Error no manejado:', err);
  process.exit(1);
});

module.exports = app;
