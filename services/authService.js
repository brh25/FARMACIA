const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const CryptoJS = require('crypto-js');

const ENCRYPT_KEY = process.env.ENCRYPT_KEY || 'mi_clave_super_secreta_de_cifrado_2024';

class AuthService {
  encryptData(data) {
    return CryptoJS.AES.encrypt(JSON.stringify(data), ENCRYPT_KEY).toString();
  }

  decryptData(encryptedData) {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPT_KEY);
      return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
    } catch (error) {
      throw new Error('Error al descifrar token');
    }
  }

  generateToken(user) {
    const payload = {
      id: user._id,
      email: user.email,
      rol: user.rol,
      nombre: user.nombre
    };

    const encryptedPayload = this.encryptData(payload);

    return jwt.sign(
      { data: encryptedPayload },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
  }

  async register(userData) {
    try {
      const user = new User(userData);
      await user.save();

      const token = this.generateToken(user);

      return {
        user: {
          id: user._id,
          nombre: user.nombre,
          email: user.email,
          rol: user.rol
        },
        token
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async login(email, password) {
    try {
      const user = await User.findOne({ email }).select('+password');

      if (!user) {
        throw new Error('Credenciales inválidas');
      }

      const isMatch = await user.comparePassword(password);

      if (!isMatch) {
        throw new Error('Credenciales inválidas');
      }

      if (!user.activo) {
        throw new Error('Usuario inactivo');
      }

      const token = this.generateToken(user);

      return {
        user: {
          id: user._id,
          nombre: user.nombre,
          email: user.email,
          rol: user.rol
        },
        token
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async filterByEmail(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      return user;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async verifyToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userData = this.decryptData(decoded.data);
      return userData;
    } catch (error) {
      throw new Error('Token inválido o expirado');
    }
  }
}

module.exports = new AuthService();
