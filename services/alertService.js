const Alert = require('../models/alertModel');
const Product = require('../models/productModel');

exports.getAllAlerts = async (filters = {}) => {
    try {
        const query = {};
        
        if (filters.tipo) {
            query.tipo = filters.tipo;
        }
        
        if (filters.estado) {
            query.estado = filters.estado;
        } else {
            query.estado = 'activa';
        }
        
        const alerts = await Alert.find(query)
            .populate('producto_id', 'nombre codigo_barras stock stock_minimo')
            .populate('resuelta_por', 'nombre email')
            .sort({ prioridad: -1, createdAt: -1 });
        
        return alerts;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.getUnreadAlerts = async () => {
    try {
        const alerts = await Alert.find({ estado: 'activa' })
            .populate('producto_id', 'nombre codigo_barras stock stock_minimo')
            .sort({ prioridad: -1, createdAt: -1 });
        
        return alerts;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.getAlertById = async (id) => {
    try {
        const alert = await Alert.findById(id)
            .populate('producto_id')
            .populate('resuelta_por', 'nombre email');
        
        return alert;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.markAsRead = async (id) => {
    try {
        const alert = await Alert.findByIdAndUpdate(
            id,
            { 
                estado: 'resuelta',
                fecha_resolucion: new Date()
            },
            { new: true }
        );
        
        return alert;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.markAllAsRead = async () => {
    try {
        const result = await Alert.updateMany(
            { estado: 'activa' },
            { 
                estado: 'resuelta',
                fecha_resolucion: new Date()
            }
        );
        
        return result;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.deleteAlert = async (id) => {
    try {
        const alert = await Alert.findByIdAndDelete(id);
        return alert;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.generateAllAlerts = async () => {
    try {
        let alertasCreadas = 0;
        
        const productos = await Product.find({ activo: true });
        
        for (const producto of productos) {
            if (producto.stock <= producto.stock_minimo && producto.stock > 0) {
                const existeAlerta = await Alert.findOne({
                    tipo: 'stock_bajo',
                    producto_id: producto._id,
                    estado: 'activa'
                });
                
                if (!existeAlerta) {
                    await Alert.create({
                        tipo: 'stock_bajo',
                        producto_id: producto._id,
                        producto_nombre: producto.nombre,
                        mensaje: `El producto "${producto.nombre}" tiene stock bajo (${producto.stock} unidades)`,
                        prioridad: 'media'
                    });
                    alertasCreadas++;
                }
            }
            
            if (producto.stock === 0) {
                const existeAlerta = await Alert.findOne({
                    tipo: 'sin_stock',
                    producto_id: producto._id,
                    estado: 'activa'
                });
                
                if (!existeAlerta) {
                    await Alert.create({
                        tipo: 'sin_stock',
                        producto_id: producto._id,
                        producto_nombre: producto.nombre,
                        mensaje: `El producto "${producto.nombre}" está sin stock`,
                        prioridad: 'alta'
                    });
                    alertasCreadas++;
                }
            }
            
            if (producto.fecha_vencimiento) {
                const hoy = new Date();
                const fechaVencimiento = new Date(producto.fecha_vencimiento);
                
                if (fechaVencimiento < hoy) {
                    const existeAlerta = await Alert.findOne({
                        tipo: 'producto_vencido',
                        producto_id: producto._id,
                        estado: 'activa'
                    });
                    
                    if (!existeAlerta) {
                        await Alert.create({
                            tipo: 'producto_vencido',
                            producto_id: producto._id,
                            producto_nombre: producto.nombre,
                            mensaje: `El producto "${producto.nombre}" está vencido`,
                            prioridad: 'alta'
                        });
                        alertasCreadas++;
                    }
                }
                
                const diasParaVencer = Math.ceil((fechaVencimiento - hoy) / (1000 * 60 * 60 * 24));
                if (diasParaVencer > 0 && diasParaVencer <= 30) {
                    const existeAlerta = await Alert.findOne({
                        tipo: 'proximo_vencer',
                        producto_id: producto._id,
                        estado: 'activa'
                    });
                    
                    if (!existeAlerta) {
                        await Alert.create({
                            tipo: 'proximo_vencer',
                            producto_id: producto._id,
                            producto_nombre: producto.nombre,
                            mensaje: `El producto "${producto.nombre}" vence en ${diasParaVencer} días`,
                            prioridad: diasParaVencer <= 7 ? 'alta' : 'media'
                        });
                        alertasCreadas++;
                    }
                }
            }
        }
        
        return {
            mensaje: `Se generaron ${alertasCreadas} nuevas alertas`,
            alertasCreadas
        };
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.cleanOldAlerts = async () => {
    try {
        const treintaDiasAtras = new Date();
        treintaDiasAtras.setDate(treintaDiasAtras.getDate() - 30);
        
        const result = await Alert.deleteMany({
            estado: 'resuelta',
            fecha_resolucion: { $lt: treintaDiasAtras }
        });
        
        return result;
    } catch (error) {
        throw new Error(error.message);
    }
};

exports.getAlertStats = async () => {
    try {
        const stats = await Alert.aggregate([
            {
                $group: {
                    _id: {
                        tipo: '$tipo',
                        estado: '$estado'
                    },
                    count: { $sum: 1 }
                }
            }
        ]);
        
        const total = await Alert.countDocuments();
        const activas = await Alert.countDocuments({ estado: 'activa' });
        const resueltas = await Alert.countDocuments({ estado: 'resuelta' });
        
        return {
            total,
            activas,
            resueltas,
            porTipo: stats
        };
    } catch (error) {
        throw new Error(error.message);
    }
};
