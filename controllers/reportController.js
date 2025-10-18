const SaleService = require('../services/saleService');
const ProductService = require('../services/productService');

exports.getSalesReport = async (req, res) => {
    try {
        const { fechaInicio, fechaFin } = req.query;
        
        if (!fechaInicio || !fechaFin) {
            return res.status(400).json({
                success: false,
                message: 'Fecha de inicio y fin son requeridas'
            });
        }
        
        const ventas = await SaleService.getSalesByDateRange(fechaInicio, fechaFin);
        const estadisticas = await SaleService.getSalesStatistics(fechaInicio, fechaFin);
        
        res.status(200).json({
            success: true,
            data: {
                ventas,
                estadisticas
            }
        });
    } catch (error) {
        console.error('Error en getSalesReport:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al generar reporte de ventas'
        });
    }
};

exports.getProductsReport = async (req, res) => {
    try {
        const products = await ProductService.getAllProducts();
        
        const totalProductos = products.length;
        const productosActivos = products.filter(p => p.activo).length;
        const valorInventario = products.reduce((sum, p) => sum + (p.precio * p.stock), 0);
        const stockBajo = products.filter(p => p.stock <= p.stockMinimo).length;
        
        const porCategoria = {};
        products.forEach(p => {
            porCategoria[p.categoria] = (porCategoria[p.categoria] || 0) + 1;
        });
        
        res.status(200).json({
            success: true,
            data: {
                products,
                estadisticas: {
                    totalProductos,
                    productosActivos,
                    valorInventario,
                    stockBajo,
                    porCategoria
                }
            }
        });
    } catch (error) {
        console.error('Error en getProductsReport:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al generar reporte de productos'
        });
    }
};

exports.getInventoryReport = async (req, res) => {
    try {
        const products = await ProductService.getAllProducts();
        
        const stockTotal = products.reduce((sum, p) => sum + p.stock, 0);
        const valorTotal = products.reduce((sum, p) => sum + (p.precio * p.stock), 0);
        const productosStock = products.filter(p => p.stock > 0).length;
        const sinStock = products.filter(p => p.stock === 0).length;
        
        const estadoStock = {
            critico: products.filter(p => p.stock < p.stockMinimo).length,
            normal: products.filter(p => p.stock >= p.stockMinimo && p.stock < p.stockMinimo * 2).length,
            alto: products.filter(p => p.stock >= p.stockMinimo * 2).length
        };
        
        res.status(200).json({
            success: true,
            data: {
                products,
                estadisticas: {
                    stockTotal,
                    valorTotal,
                    productosStock,
                    sinStock,
                    estadoStock
                }
            }
        });
    } catch (error) {
        console.error('Error en getInventoryReport:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al generar reporte de inventario'
        });
    }
};

exports.getSellersReport = async (req, res) => {
    try {
        const { fechaInicio, fechaFin } = req.query;
        
        if (!fechaInicio || !fechaFin) {
            return res.status(400).json({
                success: false,
                message: 'Fecha de inicio y fin son requeridas'
            });
        }
        
        const ventas = await SaleService.getSalesByDateRange(fechaInicio, fechaFin);
        
        const ventasPorVendedor = {};
        ventas.forEach(venta => {
            const vendedorId = venta.usuario?._id || 'sin_asignar';
            const vendedorNombre = venta.usuario?.nombre || 'Sin asignar';
            
            if (!ventasPorVendedor[vendedorId]) {
                ventasPorVendedor[vendedorId] = {
                    nombre: vendedorNombre,
                    ventas: 0,
                    total: 0,
                    productos: 0
                };
            }
            
            ventasPorVendedor[vendedorId].ventas++;
            ventasPorVendedor[vendedorId].total += venta.total;
            ventasPorVendedor[vendedorId].productos += venta.productos?.length || 0;
        });
        
        const vendedores = Object.values(ventasPorVendedor).map(v => ({
            ...v,
            promedio: v.total / v.ventas
        }));
        
        vendedores.sort((a, b) => b.total - a.total);
        
        res.status(200).json({
            success: true,
            data: {
                vendedores,
                totalVentas: ventas.length,
                totalIngresos: ventas.reduce((sum, v) => sum + v.total, 0)
            }
        });
    } catch (error) {
        console.error('Error en getSellersReport:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al generar reporte de vendedores'
        });
    }
};

exports.getDashboard = async (req, res) => {
    try {
        const hoy = new Date().toISOString().split('T')[0];
        
        const ventasHoy = await SaleService.getSalesByDateRange(hoy, hoy);
        const productos = await ProductService.getAllProducts();
        const productosStockBajo = await ProductService.getLowStockProducts();
        
        const ingresosHoy = ventasHoy.reduce((sum, v) => sum + v.total, 0);
        const valorInventario = productos.reduce((sum, p) => sum + (p.precio * p.stock), 0);
        
        res.status(200).json({
            success: true,
            data: {
                ventasHoy: ventasHoy.length,
                ingresosHoy,
                totalProductos: productos.length,
                productosStockBajo: productosStockBajo.length,
                valorInventario,
                ultimasVentas: ventasHoy.slice(0, 5)
            }
        });
    } catch (error) {
        console.error('Error en getDashboard:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al obtener dashboard'
        });
    }
};
