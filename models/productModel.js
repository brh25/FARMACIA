const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es requerido'],
        trim: true
    },
    descripcion: {
        type: String,
        required: [true, 'La descripción es requerida'],
        trim: true
    },
    codigoBarras: {
        type: String,
        unique: true,
        sparse: true,
        trim: true
    },
    precio: {
        type: Number,
        required: [true, 'El precio es requerido'],
        min: [0, 'El precio no puede ser negativo']
    },
    stock: {
        type: Number,
        required: [true, 'El stock es requerido'],
        default: 0,
        min: [0, 'El stock no puede ser negativo']
    },
    stockMinimo: {
        type: Number,
        required: [true, 'El stock mínimo es requerido'],
        default: 10,
        min: [0, 'El stock mínimo no puede ser negativo']
    },
    categoria: {
        type: String,
        required: [true, 'La categoría es requerida'],
        enum: {
            values: ['Medicamentos', 'Vitaminas', 'Cuidado Personal', 'Primeros Auxilios', 'Otros'],
            message: '{VALUE} no es una categoría válida'
        }
    },
    proveedor: {
        type: String,
        required: [true, 'El proveedor es requerido'],
        trim: true
    },
    fechaVencimiento: {
        type: Date
    },
    activo: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

productSchema.virtual('nivelStock').get(function() {
    if (this.stock <= this.stockMinimo) {
        return 'bajo';
    } else if (this.stock <= this.stockMinimo * 1.5) {
        return 'medio';
    }
    return 'normal';
});

productSchema.virtual('proximoVencer').get(function() {
    if (!this.fechaVencimiento) return false;
    const hoy = new Date();
    const diasRestantes = Math.ceil((this.fechaVencimiento - hoy) / (1000 * 60 * 60 * 24));
    return diasRestantes > 0 && diasRestantes <= 30;
});

productSchema.index({ categoria: 1 });
productSchema.index({ stock: 1 });
productSchema.index({ activo: 1 });
productSchema.index({ codigoBarras: 1 });

productSchema.statics.getLowStock = function() {
    return this.find({
        $expr: { $lte: ['$stock', '$stockMinimo'] },
        activo: true
    }).sort({ stock: 1 });
};

productSchema.statics.getExpiringProducts = function(days = 30) {
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() + days);
    
    return this.find({
        fechaVencimiento: {
            $lte: fechaLimite,
            $gt: new Date()
        },
        activo: true
    }).sort({ fechaVencimiento: 1 });
};

productSchema.pre('save', function(next) {
    if (this.isModified('stock') && this.stock < 0) {
        return next(new Error('El stock no puede ser negativo'));
    }
    if (this.precio < 0) {
        return next(new Error('El precio no puede ser negativo'));
    }
    next();
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
