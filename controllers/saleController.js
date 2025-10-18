const SaleService = require('../services/saleService');

exports.createSale = async (req, res) => {
    try {
        
        const userId = req.user._id || req.user.id;
        const userName = req.user.nombre || req.user.name;
        
        
        const sale = await SaleService.processSale(req.body, userId, userName);
        
        res.status(201).json({
            success: true,
            message: 'Venta registrada exitosamente',
            data: sale
        });
    } catch (error) {
        console.error('Error en createSale:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Error al registrar la venta'
        });
    }
};

exports.getAllSales = async (req, res) => {
    try {
        const filters = {};
        
        
        if (req.query.usuario) {
            filters.usuario = req.query.usuario;
        }
        
        
        if (req.query.metodoPago) {
            filters.metodoPago = req.query.metodoPago;
        }
        
        const sales = await SaleService.getAllSales(filters);
        
        res.status(200).json({
            success: true,
            count: sales.length,
            data: sales
        });
    } catch (error) {
        console.error('Error en getAllSales:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al obtener ventas'
        });
    }
};

exports.getSaleById = async (req, res) => {
    try {
        const sale = await SaleService.getSaleById(req.params.id);
        
        res.status(200).json({
            success: true,
            data: sale
        });
    } catch (error) {
        console.error('Error en getSaleById:', error);
        res.status(404).json({
            success: false,
            message: error.message || 'Venta no encontrada'
        });
    }
};

exports.cancelSale = async (req, res) => {
    try {
        const userId = req.user._id || req.user.id;
        const sale = await SaleService.cancelSale(req.params.id, userId);
        
        res.status(200).json({
            success: true,
            message: 'Venta cancelada exitosamente',
            data: sale
        });
    } catch (error) {
        console.error('Error en cancelSale:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Error al cancelar la venta'
        });
    }
};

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
            message: error.message || 'Error al generar reporte'
        });
    }
};

exports.getMySales = async (req, res) => {
    try {
        const userId = req.user._id || req.user.id;
        const sales = await SaleService.getAllSales({ usuario: userId });
        
        res.status(200).json({
            success: true,
            count: sales.length,
            data: sales
        });
    } catch (error) {
        console.error('Error en getMySales:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al obtener mis ventas'
        });
    }
};

exports.getDailySalesReport = async (req, res) => {
    try {
        const report = await SaleService.getDailySalesReport();
        
        res.status(200).json({
            success: true,
            data: report
        });
    } catch (error) {
        console.error('Error en getDailySalesReport:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al obtener reporte diario'
        });
    }
};