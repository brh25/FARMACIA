exports.validateProduct = (req, res, next) => {
  const { nombre, descripcion, categoria, precio, stock, stockMinimo, proveedor } = req.body;
  const errors = [];

  if (!nombre || nombre.trim().length === 0) {
    errors.push('El nombre del producto es requerido');
  }

  if (!descripcion || descripcion.trim().length === 0) {
    errors.push('La descripción es requerida');
  }

  if (!categoria) {
    errors.push('La categoría es requerida');
  }

  const categoriasValidas = ['Medicamentos', 'Cuidado Personal', 'Vitaminas', 'Primeros Auxilios', 'Otros'];
  if (categoria && !categoriasValidas.includes(categoria)) {
    errors.push('Categoría inválida');
  }

  if (precio === undefined || precio === null) {
    errors.push('El precio es requerido');
  }

  if (precio && (isNaN(precio) || precio < 0)) {
    errors.push('El precio debe ser un número positivo');
  }

  if (stock !== undefined && (isNaN(stock) || stock < 0)) {
    errors.push('El stock debe ser un número positivo');
  }

  if (stockMinimo !== undefined && (isNaN(stockMinimo) || stockMinimo < 0)) {
    errors.push('El stock mínimo debe ser un número positivo');
  }

  if (!proveedor || proveedor.trim().length === 0) {
    errors.push('El proveedor es requerido');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Errores de validación',
      errors
    });
  }

  next();
};

exports.validateSale = (req, res, next) => {
  const { items, metodoPago } = req.body;
  const errors = [];

  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.push('Debe incluir al menos un producto en la venta');
  }

  if (items && Array.isArray(items)) {
    items.forEach((item, index) => {
      if (!item.producto) {
        errors.push(`Item ${index + 1}: ID del producto es requerido`);
      }
      if (!item.cantidad || item.cantidad <= 0) {
        errors.push(`Item ${index + 1}: Cantidad debe ser mayor a 0`);
      }
    });
  }

  if (!metodoPago) {
    errors.push('El método de pago es requerido');
  }

  const metodosValidos = ['Efectivo', 'Tarjeta', 'Transferencia', 'Mixto'];
  if (metodoPago && !metodosValidos.includes(metodoPago)) {
    errors.push('Método de pago inválido');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Errores de validación',
      errors
    });
  }

  next();
};

exports.validateUser = (req, res, next) => {
  const { nombre, email, password } = req.body;
  const errors = [];

  if (!nombre || nombre.trim().length === 0) {
    errors.push('El nombre es requerido');
  }

  if (!email || email.trim().length === 0) {
    errors.push('El email es requerido');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email && !emailRegex.test(email)) {
    errors.push('Formato de email inválido');
  }

  if (password && password.length < 6) {
    errors.push('La contraseña debe tener al menos 6 caracteres');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Errores de validación',
      errors
    });
  }

  next();
};

exports.validateObjectId = (req, res, next) => {
  const id = req.params.id;
  const mongoose = require('mongoose');

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: 'ID inválido'
    });
  }

  next();
};
