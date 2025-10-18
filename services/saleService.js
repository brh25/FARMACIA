const Sale = require('../models/saleModel');
const Product = require('../models/productModel');
const mongoose = require('mongoose');

class SaleService {
    static async processSale(saleData, userId, userName) {
        try {
            if (!saleData.nombreCliente) {
                throw new Error('El nombre del cliente es requerido');
            }
            if (!saleData.metodoPago) {
                throw new Error('El método de pago es requerido');
            }
            if (!saleData.productos || saleData.productos.length === 0) {
                throw new Error('Debe agregar al menos un producto');
            }

            const productosConInfo = [];
            let total = 0;

            for (const item of saleData.productos) {
                const product = await Product.findById(item.producto);
                
                if (!product || !product.activo) {
                    throw new Error(`Producto no encontrado o inactivo`);
                }

                if (product.stock < item.cantidad) {
                    throw new Error(`Stock insuficiente para ${product.nombre}. Disponible: ${product.stock}`);
                }

                const subtotal = item.precioUnitario * item.cantidad;

                const productoCompleto = {
                    producto: product._id,
                    nombreProducto: product.nombre,
                    cantidad: item.cantidad,
                    precioUnitario: item.precioUnitario,
                    subtotal: subtotal
                };

                productosConInfo.push(productoCompleto);
                total += subtotal;
            }

            const sale = new Sale({
                nombreCliente: saleData.nombreCliente,
                usuario: userId,
                productos: productosConInfo,
                total: total,
                metodoPago: saleData.metodoPago,
                notas: saleData.notas || ''
            });

            await sale.save();

            try {
                for (const item of productosConInfo) {
                    const product = await Product.findById(item.producto);
                    if (product) {
                        product.stock -= item.cantidad;
                        await product.save();
                    }
                }
            } catch (error) {
                console.error('Error al reducir stock:', error);
                await Sale.findByIdAndUpdate(sale._id, { estado: 'cancelada' });
                throw new Error('Error al procesar la venta. Stock no actualizado.');
            }
            
            await sale.populate('usuario', 'nombre email');
            
            return sale;

        } catch (error) {
            console.error('Error en processSale:', error);
            throw error;
        }
    }

    static async getAllSales(filters = {}) {
        try {
            const query = { estado: 'completada', ...filters };
            
            const sales = await Sale.find(query)
                .populate('usuario', 'nombre email')
                .populate('productos.producto', 'nombre')
                .sort({ createdAt: -1 })
                .lean();

            return sales;
        } catch (error) {
            console.error('Error en getAllSales:', error);
            throw new Error(`Error al obtener ventas: ${error.message}`);
        }
    }

    static async getSaleById(id) {
        try {
            const sale = await Sale.findById(id)
                .populate('usuario', 'nombre email rol')
                .populate('productos.producto', 'nombre categoria')
                .lean();
                
            if (!sale) {
                throw new Error('Venta no encontrada');
            }
            return sale;
        } catch (error) {
            console.error('Error en getSaleById:', error);
            throw new Error(`Error al obtener venta: ${error.message}`);
        }
    }

    static async getSalesByDateRange(fechaInicio, fechaFin) {
        try {
            return await Sale.getByDateRange(fechaInicio, fechaFin);
        } catch (error) {
            console.error('Error en getSalesByDateRange:', error);
            throw new Error(`Error al obtener ventas por fecha: ${error.message}`);
        }
    }

    static async getSalesStatistics(fechaInicio, fechaFin) {
        try {
            const stats = await Sale.getStatistics(fechaInicio, fechaFin);
            const topProducts = await Sale.getTopProducts(10);

            return {
                ...stats,
                productosMasVendidos: topProducts
            };
        } catch (error) {
            console.error('Error en getSalesStatistics:', error);
            throw new Error(`Error al obtener estadísticas: ${error.message}`);
        }
    }

    static async getDailySalesReport() {
        try {
            const hoy = new Date().toISOString().split('T')[0];
            const ventas = await this.getSalesByDateRange(hoy, hoy);
            const stats = await this.getSalesStatistics(hoy, hoy);

            return {
                fecha: hoy,
                ventas,
                estadisticas: stats
            };
        } catch (error) {
            console.error('Error en getDailySalesReport:', error);
            throw new Error(`Error al obtener reporte diario: ${error.message}`);
        }
    }

    static async cancelSale(id, userId) {
        try {
            const sale = await Sale.findById(id);
            
            if (!sale) {
                throw new Error('Venta no encontrada');
            }

            if (sale.estado === 'cancelada') {
                throw new Error('La venta ya está cancelada');
            }

            for (const item of sale.productos) {
                const product = await Product.findById(item.producto);
                if (product) {
                    product.stock += item.cantidad;
                    await product.save();
                }
            }

            sale.estado = 'cancelada';
            sale.notas = `${sale.notas || ''}\nCancelada por usuario: ${userId}`;
            await sale.save();

            return sale;

        } catch (error) {
            console.error('Error en cancelSale:', error);
            throw error;
        }
    }
}

module.exports = SaleService;
