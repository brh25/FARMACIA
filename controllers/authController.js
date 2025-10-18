const authService = require('../services/authService');
const userService = require('../services/userService');

exports.register = async (req, res) => {
  try {
    const { nombre, email, password, apellido, telefono, rol } = req.body;

    if (!nombre || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nombre, email y password son requeridos'
      });
    }

    const existingUser = await authService.filterByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    const userData = {
      nombre,
      email,
      password,
      apellido,
      telefono,
      rol: rol || 'usuario'
    };

    const { user, token } = await authService.register(userData);

    req.session.user = {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol
    };

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        user: {
          id: user.id,
          nombre: user.nombre,
          email: user.email,
          rol: user.rol
        },
        token
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y password son requeridos'
      });
    }

    const result = await authService.login(email, password);

    if (!result) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    req.session.user = {
      id: result.user.id,
      nombre: result.user.nombre,
      email: result.user.email,
      rol: result.user.rol
    };

    res.status(200).json({
      success: true,
      message: 'Login exitoso',
      data: {
        user: {
          id: result.user.id,
          nombre: result.user.nombre,
          email: result.user.email,
          rol: result.user.rol
        },
        token: result.token
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
