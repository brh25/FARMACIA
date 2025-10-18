const ProductService = require('../services/productService');

exports.getAllProducts = async (req, res) => {
    try {
        const { categoria, buscar } = req.query;
        const filters = {};
        
        if (categoria) filters.categoria = categoria;
        
        let products;
        if (buscar) {
            products = await ProductService.searchProducts(buscar);
        } else {
            products = await ProductService.getAllProducts(filters);
        }

        return res.status(200).json({
            success: true,
            data: products
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Error al obtener productos',
            error: error.message
        });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await ProductService.getProductById(id);
        
        return res.status(200).json({
            success: true,
            data: product
        });
    } catch (error) {
        return res.status(404).json({
            success: false,
            message: error.message
        });
    }
};

exports.searchByBarcode = async (req, res) => {
    try {
        const { codigo } = req.params;
        const product = await ProductService.searchByBarcode(codigo);
        
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        return res.status(200).json({
            success: true,
            data: product
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Error al buscar producto',
            error: error.message
        });
    }
};

exports.createProduct = async (req, res) => {
    try {
        const productData = req.body;
        const product = await ProductService.createProduct(productData);
        
        return res.status(201).json({
            success: true,
            message: 'Producto creado exitosamente',
            data: product
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

exports.updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const productData = req.body;
        
        const product = await ProductService.updateProduct(id, productData);
        
        return res.status(200).json({
            success: true,
            message: 'Producto actualizado exitosamente',
            data: product
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        await ProductService.deleteProduct(id);
        
        return res.status(200).json({
            success: true,
            message: 'Producto eliminado exitosamente'
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAlerts = async (req, res) => {
    try {
        const alerts = await ProductService.getProductAlerts();
        
        return res.status(200).json({
            success: true,
            data: alerts
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Error al obtener alertas',
            error: error.message
        });
    }
};

exports.restockProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { cantidad } = req.body;
        
        if (!cantidad || cantidad <= 0) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad debe ser mayor a 0'
            });
        }

        const product = await ProductService.restockProduct(id, cantidad);
        
        return res.status(200).json({
            success: true,
            message: 'Stock actualizado exitosamente',
            data: product
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

exports.getLowStockProducts = async (req, res) => {
  try {
    const products = await ProductService.getLowStockProducts();
    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.checkExpiringProducts = async (req, res) => {
  try {
    const products = await ProductService.checkExpiringProducts();
    res.status(200).json({
      success: true,
      message: 'Verificación de productos completada',
      count: products.length,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.updateStock = async (req, res) => {
  try {
    const { cantidad, operacion } = req.body;
    
    if (!cantidad || !operacion) {
      return res.status(400).json({
        success: false,
        message: 'Cantidad y operación son requeridos'
      });
    }
    
    const product = await ProductService.updateStock(
      req.params.id,
      cantidad,
      operacion
    );
    
    res.status(200).json({
      success: true,
      message: 'Stock actualizado exitosamente',
      data: product
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};
