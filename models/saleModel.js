const mongoose = require('mongoose');

const saleDetailSchema = new mongoose.Schema({
    producto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    nombreProducto: {
        type: String,
        required: true
    },
    cantidad: {
        type: Number,
        required: true,
        min: [1, 'La cantidad debe ser al menos 1']
    },
    precioUnitario: {
        type: Number,
        required: true,
        min: [0, 'El precio no puede ser negativo']
    },
    subtotal: {
        type: Number,
        required: true,
        min: [0, 'El subtotal no puede ser negativo']
    }
}, { _id: false });

const saleSchema = new mongoose.Schema({
    nombreCliente: {
        type: String,
        required: [true, 'El nombre del cliente es requerido'],
        trim: true
    },
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    productos: [saleDetailSchema],
    total: {
        type: Number,
        required: true,
        min: [0, 'El total no puede ser negativo']
    },
    metodoPago: {
        type: String,
        enum: {
            values: ['Efectivo', 'Tarjeta', 'Yape', 'Plin', 'Transferencia'],
            message: '{VALUE} no es un método de pago válido'
        },
        required: [true, 'El método de pago es requerido']
    },
    estado: {
        type: String,
        enum: ['completada', 'cancelada', 'pendiente'],
        default: 'completada'
    },
    notas: {
        type: String,
        trim: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

saleSchema.index({ createdAt: -1 });
saleSchema.index({ usuario: 1 });
saleSchema.index({ estado: 1 });
saleSchema.index({ metodoPago: 1 });
saleSchema.index({ nombreCliente: 1 });

saleSchema.virtual('cantidadProductos').get(function() {
    return this.productos.reduce((sum, item) => sum + item.cantidad, 0);
});

saleSchema.statics.getByDateRange = function(fechaInicio, fechaFin) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);
    
    return this.find({
        createdAt: {
            $gte: inicio,
            $lte: fin
        },
        estado: 'completada'
    })
    .populate('usuario', 'nombre email')
    .populate('productos.producto', 'nombre')
    .sort({ createdAt: -1 });
};

saleSchema.statics.getStatistics = async function(fechaInicio, fechaFin) {
    const inicio = new Date(fechaInicio);
    inicio.setHours(0, 0, 0, 0);
    
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);
    
    const stats = await this.aggregate([
        {
            $match: {
                createdAt: { $gte: inicio, $lte: fin },
                estado: 'completada'
            }
        },
        {
            $group: {
                _id: null,
                totalVentas: { $sum: 1 },
                ingresosTotales: { $sum: '$total' },
                ticketPromedio: { $avg: '$total' },
                ventaMaxima: { $max: '$total' },
                ventaMinima: { $min: '$total' }
            }
        }
    ]);
    
    return stats.length > 0 ? stats[0] : {
        totalVentas: 0,
        ingresosTotales: 0,
        ticketPromedio: 0,
        ventaMaxima: 0,
        ventaMinima: 0
    };
};

saleSchema.statics.getTopProducts = async function(limit = 10) {
    return await this.aggregate([
        {
            $match: { estado: 'completada' }
        },
        {
            $unwind: '$productos'
        },
        {
            $group: {
                _id: '$productos.producto',
                nombre: { $first: '$productos.nombreProducto' },
                cantidadVendida: { $sum: '$productos.cantidad' },
                ingresos: { $sum: '$productos.subtotal' }
            }
        },
        {
            $sort: { cantidadVendida: -1 }
        },
        {
            $limit: limit
        }
    ]);
};

saleSchema.pre('save', function(next) {
    if (!this.total && this.productos && this.productos.length > 0) {
        this.total = this.productos.reduce((sum, item) => sum + item.subtotal, 0);
    }
    next();
});

const Sale = mongoose.model('Sale', saleSchema);

module.exports = Sale;
