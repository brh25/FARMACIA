let mainChart = null;
let pieChart = null;
let currentReportData = null;

async function generateReport() {
    const reportType = document.getElementById('reportType').value;
    const fechaInicio = document.getElementById('reportFechaInicio').value;
    const fechaFin = document.getElementById('reportFechaFin').value;
    
    if (!fechaInicio || !fechaFin) {
        showError('Por favor selecciona un rango de fechas');
        return;
    }
    
    try {
        showLoading();
        
        let data;
        switch (reportType) {
            case 'ventas':
                data = await generateSalesReport(fechaInicio, fechaFin);
                break;
            case 'productos':
                data = await generateProductsReport();
                break;
            case 'inventario':
                data = await generateInventoryReport();
                break;
            case 'vendedores':
                data = await generateSellersReport(fechaInicio, fechaFin);
                break;
        }
        
        hideLoading();
        currentReportData = data;
        
    } catch (error) {
        hideLoading();
        console.error('Error generating report:', error);
        showError('Error al generar el reporte');
    }
}

async function generateSalesReport(fechaInicio, fechaFin) {
    try {
        const salesData = await fetchData(`/sales?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`);
        
        if (!salesData || !salesData.success) {
            throw new Error('Error al obtener datos de ventas');
        }
        
        const sales = salesData.data;
        const totalVentas = sales.length;
        const totalIngresos = sales.reduce((sum, s) => sum + s.total, 0);
        const promedioVenta = totalVentas > 0 ? totalIngresos / totalVentas : 0;
        
        const ventasPorDia = {};
        sales.forEach(sale => {
            const fecha = new Date(sale.createdAt).toISOString().split('T')[0];
            ventasPorDia[fecha] = (ventasPorDia[fecha] || 0) + 1;
        });
        
        const ventasPorMetodo = {};
        sales.forEach(sale => {
            ventasPorMetodo[sale.metodoPago] = (ventasPorMetodo[sale.metodoPago] || 0) + 1;
        });
        
        displayMetrics([
            { label: 'Total Ventas', value: totalVentas, icon: 'fa-shopping-cart', color: 'primary' },
            { label: 'Ingresos Totales', value: formatCurrency(totalIngresos), icon: 'fa-dollar-sign', color: 'success' },
            { label: 'Venta Promedio', value: formatCurrency(promedioVenta), icon: 'fa-chart-line', color: 'info' },
            { label: 'Productos Vendidos', value: sales.reduce((sum, s) => sum + s.productos.length, 0), icon: 'fa-pills', color: 'warning' }
        ]);
        
        updateMainChart(
            'Ventas Diarias',
            Object.keys(ventasPorDia).map(date => new Date(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })),
            Object.values(ventasPorDia),
            'line'
        );
        
        updatePieChart(
            Object.keys(ventasPorMetodo),
            Object.values(ventasPorMetodo)
        );
        
        displaySalesTable(sales);
        
        return { sales, ventasPorDia, ventasPorMetodo };
        
    } catch (error) {
        console.error('Error in sales report:', error);
        throw error;
    }
}

async function generateProductsReport() {
    try {
        const productsData = await fetchData('/products');
        
        if (!productsData || !productsData.success) {
            throw new Error('Error al obtener datos de productos');
        }
        
        const products = productsData.data;
        const totalProductos = products.length;
        const productosActivos = products.filter(p => p.activo).length;
        const valorInventario = products.reduce((sum, p) => sum + (p.precio * p.stock), 0);
        const stockBajo = products.filter(p => p.stock <= p.stockMinimo).length;
        
        const porCategoria = {};
        products.forEach(p => {
            porCategoria[p.categoria] = (porCategoria[p.categoria] || 0) + 1;
        });
        
        displayMetrics([
            { label: 'Total Productos', value: totalProductos, icon: 'fa-pills', color: 'primary' },
            { label: 'Productos Activos', value: productosActivos, icon: 'fa-check-circle', color: 'success' },
            { label: 'Valor Inventario', value: formatCurrency(valorInventario), icon: 'fa-dollar-sign', color: 'info' },
            { label: 'Stock Bajo', value: stockBajo, icon: 'fa-exclamation-triangle', color: 'warning' }
        ]);
        
        updateMainChart(
            'Productos por Categoría',
            Object.keys(porCategoria),
            Object.values(porCategoria),
            'bar'
        );
        
        updatePieChart(
            Object.keys(porCategoria),
            Object.values(porCategoria)
        );
        
        displayProductsTable(products);
        
        return { products, porCategoria };
        
    } catch (error) {
        console.error('Error in products report:', error);
        throw error;
    }
}

async function generateInventoryReport() {
    try {
        const productsData = await fetchData('/products');
        
        if (!productsData || !productsData.success) {
            throw new Error('Error al obtener datos de productos');
        }
        
        const products = productsData.data;
        const stockTotal = products.reduce((sum, p) => sum + p.stock, 0);
        const valorTotal = products.reduce((sum, p) => sum + (p.precio * p.stock), 0);
        const productosStock = products.filter(p => p.stock > 0).length;
        const sinStock = products.filter(p => p.stock === 0).length;
        
        displayMetrics([
            { label: 'Stock Total', value: stockTotal, icon: 'fa-boxes', color: 'primary' },
            { label: 'Valor Total', value: formatCurrency(valorTotal), icon: 'fa-dollar-sign', color: 'success' },
            { label: 'Con Stock', value: productosStock, icon: 'fa-check', color: 'info' },
            { label: 'Sin Stock', value: sinStock, icon: 'fa-times', color: 'danger' }
        ]);
        
        const topStock = [...products]
            .sort((a, b) => b.stock - a.stock)
            .slice(0, 10);
        
        updateMainChart(
            'Top 10 Productos con Mayor Stock',
            topStock.map(p => p.nombre.substring(0, 20)),
            topStock.map(p => p.stock),
            'bar'
        );
        
        const estadoStock = {
            'Stock Crítico': products.filter(p => p.stock < p.stockMinimo).length,
            'Stock Normal': products.filter(p => p.stock >= p.stockMinimo && p.stock < p.stockMinimo * 2).length,
            'Stock Alto': products.filter(p => p.stock >= p.stockMinimo * 2).length
        };
        
        updatePieChart(
            Object.keys(estadoStock),
            Object.values(estadoStock)
        );
        
        displayInventoryTable(products);
        
        return { products, topStock, estadoStock };
        
    } catch (error) {
        console.error('Error in inventory report:', error);
        throw error;
    }
}

async function generateSellersReport(fechaInicio, fechaFin) {
    try {
        const salesData = await fetchData(`/sales?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`);
        
        if (!salesData || !salesData.success) {
            throw new Error('Error al obtener datos de ventas');
        }
        
        const sales = salesData.data;
        const ventasPorVendedor = {};
        sales.forEach(sale => {
            const vendedor = sale.usuario?.nombre || 'Sin asignar';
            if (!ventasPorVendedor[vendedor]) {
                ventasPorVendedor[vendedor] = {
                    ventas: 0,
                    total: 0,
                    productos: 0
                };
            }
            ventasPorVendedor[vendedor].ventas++;
            ventasPorVendedor[vendedor].total += sale.total;
            ventasPorVendedor[vendedor].productos += sale.productos.length;
        });
        
        const vendedores = Object.entries(ventasPorVendedor).map(([nombre, data]) => ({
            nombre,
            ...data,
            promedio: data.total / data.ventas
        }));
        
        vendedores.sort((a, b) => b.total - a.total);
        
        const mejorVendedor = vendedores[0];
        displayMetrics([
            { label: 'Total Vendedores', value: vendedores.length, icon: 'fa-users', color: 'primary' },
            { label: 'Mejor Vendedor', value: mejorVendedor?.nombre || 'N/A', icon: 'fa-trophy', color: 'warning' },
            { label: 'Mayor Venta', value: formatCurrency(mejorVendedor?.total || 0), icon: 'fa-dollar-sign', color: 'success' },
            { label: 'Promedio General', value: formatCurrency(sales.reduce((sum, s) => sum + s.total, 0) / sales.length || 0), icon: 'fa-chart-line', color: 'info' }
        ]);
        
        updateMainChart(
            'Ventas por Vendedor',
            vendedores.map(v => v.nombre),
            vendedores.map(v => v.ventas),
            'bar'
        );
        
        updatePieChart(
            vendedores.map(v => v.nombre),
            vendedores.map(v => v.total)
        );
        
        displaySellersTable(vendedores);
        
        return { vendedores };
        
    } catch (error) {
        console.error('Error in sellers report:', error);
        throw error;
    }
}

function displayMetrics(metrics) {
    const container = document.getElementById('metricsCards');
    container.innerHTML = metrics.map(m => `
        <div class="col-md-3">
            <div class="card border-0 shadow-sm">
                <div class="card-body">
                    <div class="d-flex justify-content-between">
                        <div>
                            <p class="text-muted mb-1">${m.label}</p>
                            <h4 class="mb-0">${m.value}</h4>
                        </div>
                        <div class="stat-icon bg-${m.color}">
                            <i class="fas ${m.icon}"></i>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function updateMainChart(title, labels, data, type = 'line') {
    document.getElementById('chartTitle').textContent = title;
    const ctx = document.getElementById('mainChart');
    if (mainChart) {
        mainChart.destroy();
    }
    mainChart = new Chart(ctx, {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: title,
                data: data,
                backgroundColor: type === 'bar' ? 'rgba(13, 110, 253, 0.5)' : 'rgba(13, 110, 253, 0.1)',
                borderColor: 'rgb(13, 110, 253)',
                borderWidth: 2,
                tension: 0.4,
                fill: type === 'line'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function updatePieChart(labels, data) {
    const ctx = document.getElementById('pieChart');
    if (pieChart) {
        pieChart.destroy();
    }
    pieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    'rgba(13, 110, 253, 0.8)',
                    'rgba(25, 135, 84, 0.8)',
                    'rgba(255, 193, 7, 0.8)',
                    'rgba(220, 53, 69, 0.8)',
                    'rgba(13, 202, 240, 0.8)',
                    'rgba(108, 117, 125, 0.8)'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function displaySalesTable(sales) {
    document.getElementById('tableTitle').textContent = 'Detalle de Ventas';
    const thead = document.getElementById('reportTableHead');
    thead.innerHTML = `
        <tr>
            <th>Fecha</th>
            <th>Cliente</th>
            <th>Productos</th>
            <th>Total</th>
            <th>Método Pago</th>
            <th>Vendedor</th>
        </tr>
    `;
    const tbody = document.getElementById('reportTableBody');
    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${formatDateSimple(sale.createdAt)}</td>
            <td>${sale.nombreCliente}</td>
            <td>${sale.productos.length}</td>
            <td><strong>${formatCurrency(sale.total)}</strong></td>
            <td><span class="badge bg-info">${sale.metodoPago}</span></td>
            <td>${sale.usuario?.nombre || 'N/A'}</td>
        </tr>
    `).join('');
}

function displayProductsTable(products) {
    document.getElementById('tableTitle').textContent = 'Detalle de Productos';
    const thead = document.getElementById('reportTableHead');
    thead.innerHTML = `
        <tr>
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Precio</th>
            <th>Stock</th>
            <th>Stock Mínimo</th>
            <th>Valor Total</th>
            <th>Estado</th>
        </tr>
    `;
    const tbody = document.getElementById('reportTableBody');
    tbody.innerHTML = products.map(product => `
        <tr>
            <td><strong>${product.nombre}</strong></td>
            <td><span class="badge bg-info">${product.categoria}</span></td>
            <td>${formatCurrency(product.precio)}</td>
            <td>
                <span class="badge bg-${product.stock <= product.stockMinimo ? 'danger' : 'success'}">
                    ${product.stock}
                </span>
            </td>
            <td>${product.stockMinimo}</td>
            <td><strong>${formatCurrency(product.precio * product.stock)}</strong></td>
            <td>
                <span class="badge ${product.activo ? 'status-active' : 'status-inactive'}">
                    ${product.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
        </tr>
    `).join('');
}

function displayInventoryTable(products) {
    document.getElementById('tableTitle').textContent = 'Estado de Inventario';
    const thead = document.getElementById('reportTableHead');
    thead.innerHTML = `
        <tr>
            <th>Producto</th>
            <th>Categoría</th>
            <th>Stock Actual</th>
            <th>Stock Mínimo</th>
            <th>Estado</th>
            <th>Precio Unitario</th>
            <th>Valor Total</th>
        </tr>
    `;
    const tbody = document.getElementById('reportTableBody');
    tbody.innerHTML = products.map(product => {
        let estado, estadoClass;
        if (product.stock === 0) {
            estado = 'Sin Stock';
            estadoClass = 'danger';
        } else if (product.stock < product.stockMinimo) {
            estado = 'Stock Crítico';
            estadoClass = 'warning';
        } else if (product.stock < product.stockMinimo * 2) {
            estado = 'Stock Normal';
            estadoClass = 'info';
        } else {
            estado = 'Stock Alto';
            estadoClass = 'success';
        }
        return `
            <tr>
                <td><strong>${product.nombre}</strong></td>
                <td><span class="badge bg-secondary">${product.categoria}</span></td>
                <td><strong>${product.stock}</strong></td>
                <td>${product.stockMinimo}</td>
                <td><span class="badge bg-${estadoClass}">${estado}</span></td>
                <td>${formatCurrency(product.precio)}</td>
                <td><strong>${formatCurrency(product.precio * product.stock)}</strong></td>
            </tr>
        `;
    }).join('');
}

function displaySellersTable(vendedores) {
    document.getElementById('tableTitle').textContent = 'Rendimiento por Vendedor';
    const thead = document.getElementById('reportTableHead');
    thead.innerHTML = `
        <tr>
            <th>Vendedor</th>
            <th>Total Ventas</th>
            <th>Productos Vendidos</th>
            <th>Ingresos Totales</th>
            <th>Venta Promedio</th>
        </tr>
    `;
    const tbody = document.getElementById('reportTableBody');
    tbody.innerHTML = vendedores.map((vendedor, index) => `
        <tr>
            <td>
                ${index === 0 ? '<i class="fas fa-trophy text-warning me-2"></i>' : ''}
                <strong>${vendedor.nombre}</strong>
            </td>
            <td><span class="badge bg-primary">${vendedor.ventas}</span></td>
            <td>${vendedor.productos}</td>
            <td><strong class="text-success">${formatCurrency(vendedor.total)}</strong></td>
            <td>${formatCurrency(vendedor.promedio)}</td>
        </tr>
    `).join('');
}

function exportToExcel() {
    if (!currentReportData) {
        showError('Primero genera un reporte');
        return;
    }
    showError('Funcionalidad de exportación en desarrollo');
}

function printReport() {
    window.print();
}

document.addEventListener('DOMContentLoaded', function() {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    document.getElementById('reportFechaInicio').valueAsDate = firstDayOfMonth;
    document.getElementById('reportFechaFin').valueAsDate = today;
});
