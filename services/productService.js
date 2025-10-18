const Product = require('../models/productModel');

class ProductService {
    static async getAllProducts(filters = {}) {
        try {
            const query = { activo: true, ...filters };
            const products = await Product.find(query).sort({ nombre: 1 }).lean();
            return products;
        } catch (error) {
            console.error('Error en getAllProducts:', error);
            throw new Error(`Error al obtener productos: ${error.message}`);
        }
    }

    static async getProductById(id) {
        try {
            const product = await Product.findById(id).lean();
            if (!product) {
                throw new Error('Producto no encontrado');
            }
            return product;
        } catch (error) {
            console.error('Error en getProductById:', error);
            throw new Error(`Error al obtener producto: ${error.message}`);
        }
    }

    static async searchByBarcode(codigoBarras) {
        try {
            return await Product.findOne({ codigoBarras, activo: true }).lean();
        } catch (error) {
            console.error('Error en searchByBarcode:', error);
            throw new Error(`Error al buscar por código: ${error.message}`);
        }
    }

    static async searchProducts(searchTerm) {
        try {
            return await Product.find({
                $or: [
                    { nombre: { $regex: searchTerm, $options: 'i' } },
                    { descripcion: { $regex: searchTerm, $options: 'i' } },
                    { codigoBarras: { $regex: searchTerm, $options: 'i' } }
                ],
                activo: true
            }).limit(20).lean();
        } catch (error) {
            console.error('Error en searchProducts:', error);
            throw new Error(`Error al buscar productos: ${error.message}`);
        }
    }

    static async createProduct(productData) {
        try {
            if (!productData.nombre) {
                throw new Error('El nombre es requerido');
            }
            if (!productData.descripcion) {
                throw new Error('La descripción es requerida');
            }
            if (!productData.categoria) {
                throw new Error('La categoría es requerida');
            }
            if (!productData.precio || productData.precio < 0) {
                throw new Error('El precio debe ser mayor o igual a 0');
            }
            if (productData.stock === undefined || productData.stock < 0) {
                throw new Error('El stock debe ser mayor o igual a 0');
            }
            if (productData.stockMinimo === undefined || productData.stockMinimo < 0) {
                throw new Error('El stock mínimo debe ser mayor o igual a 0');
            }
            if (!productData.proveedor) {
                throw new Error('El proveedor es requerido');
            }

            if (productData.codigoBarras) {
                const existing = await Product.findOne({ 
                    codigoBarras: productData.codigoBarras 
                });
                
                if (existing) {
                    throw new Error('Ya existe un producto con ese código de barras');
                }
            }

            const product = new Product(productData);
            await product.save();
            
            return product;
        } catch (error) {
            console.error('Error en createProduct:', error);
            throw new Error(error.message || 'Error al crear producto');
        }
    }

    static async updateProduct(id, productData) {
        try {
            const product = await Product.findById(id);
            if (!product) {
                throw new Error('Producto no encontrado');
            }

            if (productData.codigoBarras && productData.codigoBarras !== product.codigoBarras) {
                const existing = await Product.findOne({ 
                    codigoBarras: productData.codigoBarras,
                    _id: { $ne: id }
                });
                
                if (existing) {
                    throw new Error('Ya existe un producto con ese código de barras');
                }
            }

            Object.assign(product, productData);
            await product.save();

            return product;
        } catch (error) {
            console.error('Error en updateProduct:', error);
            throw new Error(error.message || 'Error al actualizar producto');
        }
    }

    static async deleteProduct(id) {
        try {
            const product = await Product.findById(id);
            if (!product) {
                throw new Error('Producto no encontrado');
            }
            
            product.activo = false;
            await product.save();
            return true;
        } catch (error) {
            console.error('Error en deleteProduct:', error);
            throw new Error(`Error al eliminar producto: ${error.message}`);
        }
    }

    static async getProductAlerts() {
        try {
            const lowStock = await Product.getLowStock();
            const expiring = await Product.getExpiringProducts(30);

            return {
                stock_bajo: lowStock,
                proximos_vencer: expiring
            };
        } catch (error) {
            console.error('Error en getProductAlerts:', error);
            throw new Error(`Error al obtener alertas: ${error.message}`);
        }
    }

    static async restockProduct(id, cantidad) {
        try {
            const product = await Product.findById(id);
            if (!product) {
                throw new Error('Producto no encontrado');
            }

            product.stock += cantidad;
            await product.save();

            return product;
        } catch (error) {
            console.error('Error en restockProduct:', error);
            throw new Error(`Error al reabastecer: ${error.message}`);
        }
    }

    static async getLowStockProducts() {
        try {
            const products = await Product.find({
                activo: true,
                $expr: { $lte: ['$stock', '$stockMinimo'] }
            }).sort({ stock: 1 }).lean();
            
            return products;
        } catch (error) {
            console.error('Error en getLowStockProducts:', error);
            return [];
        }
    }

    static async checkExpiringProducts(days = 30) {
        try {
            const hoy = new Date();
            const fechaLimite = new Date();
            fechaLimite.setDate(fechaLimite.getDate() + days);
            
            const products = await Product.find({
                activo: true,
                fechaVencimiento: {
                    $gte: hoy,
                    $lte: fechaLimite
                }
            }).sort({ fechaVencimiento: 1 }).lean();
            
            return products;
        } catch (error) {
            console.error('Error en checkExpiringProducts:', error);
            return [];
        }
    }

    static async updateStock(id, cantidad, operacion) {
        try {
            const product = await Product.findById(id);
            if (!product) {
                throw new Error('Producto no encontrado');
            }

            if (operacion === 'sumar' || operacion === 'agregar') {
                product.stock += cantidad;
            } else if (operacion === 'restar' || operacion === 'reducir') {
                if (product.stock < cantidad) {
                    throw new Error(`Stock insuficiente. Disponible: ${product.stock}`);
                }
                product.stock -= cantidad;
            } else {
                throw new Error('Operación inválida. Use "sumar" o "restar"');
            }

            await product.save();
            return product;
        } catch (error) {
            console.error('Error en updateStock:', error);
            throw new Error(`Error al actualizar stock: ${error.message}`);
        }
    }

    static async reduceStock(id, cantidad) {
        try {
            const product = await Product.findById(id);
            if (!product) {
                throw new Error('Producto no encontrado');
            }

            if (product.stock < cantidad) {
                throw new Error(`Stock insuficiente. Disponible: ${product.stock}`);
            }

            product.stock -= cantidad;
            await product.save();

            return product;
        } catch (error) {
            console.error('Error en reduceStock:', error);
            throw new Error(`Error al reducir stock: ${error.message}`);
        }
    }
}

module.exports = ProductService;
