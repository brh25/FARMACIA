const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
    tipo: {
        type: String,
        enum: ['stock_bajo', 'producto_vencido', 'proximo_vencer', 'sin_stock'],
        required: true
    },
    producto_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    producto_nombre: {
        type: String,
        required: true
    },
    mensaje: {
        type: String,
        required: true
    },
    estado: {
        type: String,
        enum: ['activa', 'resuelta', 'ignorada'],
        default: 'activa'
    },
    prioridad: {
        type: String,
        enum: ['baja', 'media', 'alta'],
        default: 'media'
    },
    resuelta_por: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    fecha_resolucion: {
        type: Date
    }
}, {
    timestamps: true
});

alertSchema.index({ tipo: 1, producto_id: 1, estado: 1 });
alertSchema.index({ estado: 1 });
alertSchema.index({ createdAt: -1 });

alertSchema.statics.getActiveAlerts = function() {
    return this.find({ estado: 'activa' })
        .populate('producto_id', 'nombre codigo_barras stock stock_minimo')
        .sort({ prioridad: -1, createdAt: -1 });
};

alertSchema.statics.getSummary = async function() {
    return await this.aggregate([
        {
            $match: { estado: 'activa' }
        },
        {
            $group: {
                _id: '$tipo',
                cantidad: { $sum: 1 }
            }
        }
    ]);
};

const Alert = mongoose.model('Alert', alertSchema);

module.exports = Alert;
