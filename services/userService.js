const User = require('../models/userModel');

class UserService {
  async getAllUsers(filters = {}) {
    try {
      const query = {};
      
      if (filters.rol) {
        query.rol = filters.rol;
      }
      
      if (filters.activo !== undefined) {
        query.activo = filters.activo === 'true';
      }
      
      const users = await User.find(query).sort({ createdAt: -1 });
      return users;
    } catch (error) {
      console.error('Error en getAllUsers service:', error);
      throw new Error('Error al obtener usuarios: ' + error.message);
    }
  }

  async getUserById(id) {
    try {
      const user = await User.findById(id);
      return user;
    } catch (error) {
      throw new Error('Error al obtener usuario: ' + error.message);
    }
  }

  async getUserByIdWithPassword(id) {
    try {
      const user = await User.findById(id).select('+password');
      return user;
    } catch (error) {
      throw new Error('Error al obtener usuario: ' + error.message);
    }
  }

  async updateUser(id, userData) {
    try {
      const user = await User.findByIdAndUpdate(
        id,
        userData,
        { new: true, runValidators: true }
      );
      
      if (!user) {
        throw new Error('Usuario no encontrado');
      }
      
      return user;
    } catch (error) {
      throw new Error('Error al actualizar usuario: ' + error.message);
    }
  }

  async deleteUser(id) {
    try {
      const user = await User.findByIdAndUpdate(
        id,
        { activo: false },
        { new: true }
      );
      
      return user;
    } catch (error) {
      throw new Error('Error al eliminar usuario: ' + error.message);
    }
  }

  async findByEmail(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      return user;
    } catch (error) {
      throw new Error('Error al buscar usuario: ' + error.message);
    }
  }
}

module.exports = new UserService();
