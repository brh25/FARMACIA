const express = require('express');
const router = express.Router();

const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  res.redirect('/login');
};

router.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

router.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  res.redirect('/login');
});

router.get('/login', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  res.render('login', { 
    title: 'Iniciar Sesión',
    user: null,
    success: null,
    error: req.query.error ? decodeURIComponent(req.query.error) : null
  });
});

router.get('/dashboard', isAuthenticated, (req, res) => {
  res.render('dashboard', { 
    title: 'Dashboard',
    page: 'dashboard'
  });
});

router.get('/profile', isAuthenticated, (req, res) => {
  res.render('profile', { 
    title: 'Mi Perfil',
    page: 'profile'
  });
});

router.get('/users', isAuthenticated, (req, res) => {
  res.render('users', { 
    title: 'Usuarios',
    page: 'users'
  });
});

router.get('/products', isAuthenticated, (req, res) => {
  res.render('products', { 
    title: 'Productos',
    page: 'products'
  });
});

router.get('/sales', isAuthenticated, (req, res) => {
  res.render('sales', { 
    title: 'Ventas',
    page: 'sales'
  });
});

router.get('/alerts', isAuthenticated, (req, res) => {
  res.render('alerts', { 
    title: 'Alertas',
    page: 'alerts'
  });
});

router.get('/reports', isAuthenticated, (req, res) => {
  res.render('reports', { 
    title: 'Reportes',
    page: 'reports'
  });
});

router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error al cerrar sesión:', err);
    }
    res.clearCookie('connect.sid');
    res.redirect('/login');
  });
});

module.exports = router;
