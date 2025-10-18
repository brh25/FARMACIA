let allSales = [];
let saleProducts = [];
let availableProducts = [];
let currentSaleId = null;

async function loadSales() {
    try {
        const data = await fetchData('/sales');
        if (data && data.success) {
            allSales = Array.isArray(data.data) ? data.data : [];
            displaySales(allSales);
            calculateStats(allSales);
        } else {
            allSales = [];
            displaySales([]);
            calculateStats([]);
        }
    } catch (error) {
        console.error('Error loading sales:', error);
        allSales = [];
        document.getElementById('salesTableBody').innerHTML = `
            <tr><td colspan="7" class="text-center text-danger">Error al cargar ventas</td></tr>
        `;
    }
}

function displaySales(sales) {
    const tbody = document.getElementById('salesTableBody');
    if (!Array.isArray(sales)) {
        console.error('displaySales recibió un valor no válido:', sales);
        sales = [];
    }
    if (sales.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="7" class="text-center text-muted">No hay ventas registradas</td></tr>
        `;
        return;
    }
    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${formatDate(sale.createdAt)}</td>
            <td><strong>${sale.nombreCliente || 'Sin nombre'}</strong></td>
            <td>${sale.productos?.length || 0} producto(s)</td>
            <td><strong class="text-success">${formatCurrency(sale.total)}</strong></td>
            <td><span class="badge bg-info">${sale.metodoPago}</span></td>
            <td>${sale.usuario?.nombre || 'N/A'}</td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="viewSaleDetail('${sale._id}')" title="Ver detalle">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-outline-success" onclick="printSale('${sale._id}')" title="Imprimir">
                        <i class="fas fa-print"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function calculateStats(sales) {
    if (!Array.isArray(sales)) {
        sales = [];
    }
    const total = sales.length;
    const ingresos = sales.reduce((sum, sale) => sum + (sale.total || 0), 0);
    const promedio = total > 0 ? ingresos / total : 0;
    document.getElementById('totalVentas').textContent = total;
    document.getElementById('ingresosTotal').textContent = formatCurrency(ingresos);
    document.getElementById('ventaPromedio').textContent = formatCurrency(promedio);
}

async function filterSales() {
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;
    const cliente = document.getElementById('clienteFilter').value.toLowerCase();
    let filtered = Array.isArray(allSales) ? [...allSales] : [];
    if (fechaInicio) {
        filtered = filtered.filter(s => new Date(s.createdAt) >= new Date(fechaInicio));
    }
    if (fechaFin) {
        filtered = filtered.filter(s => new Date(s.createdAt) <= new Date(fechaFin + 'T23:59:59'));
    }
    if (cliente) {
        filtered = filtered.filter(s => s.nombreCliente && s.nombreCliente.toLowerCase().includes(cliente));
    }
    displaySales(filtered);
    calculateStats(filtered);
}

async function loadAvailableProducts() {
    try {
        const data = await fetchData('/products');
        if (data && data.success) {
            availableProducts = data.data.filter(p => p.activo && p.stock > 0);
            const select = document.getElementById('productoSelect');
            select.innerHTML = '<option value="">Seleccionar producto...</option>' +
                availableProducts.map(p => `
                    <option value="${p._id}" data-precio="${p.precio}" data-stock="${p.stock}">
                        ${p.nombre} - ${formatCurrency(p.precio)} (Stock: ${p.stock})
                    </option>
                `).join('');
        }
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function resetSaleForm() {
    document.getElementById('saleForm').reset();
    saleProducts = [];
    updateSaleItems();
    loadAvailableProducts();
}

function addProductToSale() {
    const select = document.getElementById('productoSelect');
    const cantidad = parseInt(document.getElementById('cantidadProducto').value);
    if (!select.value || !cantidad || cantidad < 1) {
        showError('Selecciona un producto y una cantidad válida');
        return;
    }
    const option = select.options[select.selectedIndex];
    const productId = select.value;
    const precio = parseFloat(option.dataset.precio);
    const stock = parseInt(option.dataset.stock);
    const nombre = option.text.split(' - ')[0];
    if (cantidad > stock) {
        showError(`Stock insuficiente. Disponible: ${stock}`);
        return;
    }
    const existingIndex = saleProducts.findIndex(p => p.producto === productId);
    if (existingIndex >= 0) {
        const newCantidad = saleProducts[existingIndex].cantidad + cantidad;
        if (newCantidad > stock) {
            showError(`Stock insuficiente. Disponible: ${stock}`);
            return;
        }
        saleProducts[existingIndex].cantidad = newCantidad;
        saleProducts[existingIndex].subtotal = saleProducts[existingIndex].cantidad * precio;
    } else {
        saleProducts.push({
            producto: productId,
            nombre: nombre,
            precioUnitario: precio,
            cantidad: cantidad,
            subtotal: precio * cantidad
        });
    }
    updateSaleItems();
    document.getElementById('cantidadProducto').value = 1;
    select.value = '';
}

function updateSaleItems() {
    const tbody = document.getElementById('saleItemsBody');
    if (saleProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay productos agregados</td></tr>';
        document.getElementById('totalVenta').textContent = 'S/ 0.00';
        document.getElementById('btnGuardarVenta').disabled = true;
        return;
    }
    tbody.innerHTML = saleProducts.map((item, index) => `
        <tr>
            <td>${item.nombre}</td>
            <td>${formatCurrency(item.precioUnitario)}</td>
            <td>${item.cantidad}</td>
            <td>${formatCurrency(item.subtotal)}</td>
            <td>
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeSaleProduct(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    const total = saleProducts.reduce((sum, item) => sum + item.subtotal, 0);
    document.getElementById('totalVenta').textContent = formatCurrency(total);
    document.getElementById('btnGuardarVenta').disabled = false;
}

function removeSaleProduct(index) {
    saleProducts.splice(index, 1);
    updateSaleItems();
}

document.getElementById('saleForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    if (saleProducts.length === 0) {
        showError('Debes agregar al menos un producto');
        return;
    }
    const saleData = {
        nombreCliente: document.getElementById('nombreCliente').value,
        metodoPago: document.getElementById('metodoPago').value,
        productos: saleProducts.map(item => ({
            producto: item.producto,
            cantidad: item.cantidad,
            precioUnitario: item.precioUnitario
        }))
    };
    try {
        showLoading('Procesando venta...');
        const result = await postData('/sales', saleData);
        hideLoading();
        if (result && result.success) {
            showSuccess(result.message || 'Venta registrada exitosamente');
            bootstrap.Modal.getInstance(document.getElementById('saleModal')).hide();
            loadSales();
            resetSaleForm();
        } else {
            showError(result?.message || 'Error al registrar la venta');
        }
    } catch (error) {
        hideLoading();
        console.error('Error al guardar venta:', error);
        showError(error.message || 'Error al registrar la venta');
    }
});

async function viewSaleDetail(id) {
    try {
        showLoading('Cargando detalle...');
        const data = await fetchData(`/sales/${id}`);
        hideLoading();
        if (data && data.success) {
            const sale = data.data;
            currentSaleId = id;
            const content = `
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>Cliente:</strong> ${sale.nombreCliente}</p>
                        <p><strong>Fecha:</strong> ${formatDateTime(sale.createdAt)}</p>
                        <p><strong>Método de Pago:</strong> ${sale.metodoPago}</p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>Vendedor:</strong> ${sale.usuario?.nombre || 'N/A'}</p>
                        <p><strong>Total:</strong> <span class="text-success fs-5">${formatCurrency(sale.total)}</span></p>
                    </div>
                </div>
                <hr>
                <h6>Productos</h6>
                <table class="table table-sm">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Precio</th>
                            <th>Cantidad</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sale.productos.map(item => `
                            <tr>
                                <td>${item.nombreProducto || item.producto?.nombre || 'Producto eliminado'}</td>
                                <td>${formatCurrency(item.precioUnitario)}</td>
                                <td>${item.cantidad}</td>
                                <td>${formatCurrency(item.subtotal)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr class="table-light">
                            <td colspan="3" class="text-end"><strong>Total:</strong></td>
                            <td><strong>${formatCurrency(sale.total)}</strong></td>
                        </tr>
                    </tfoot>
                </table>
            `;
            document.getElementById('saleDetailContent').innerHTML = content;
            new bootstrap.Modal(document.getElementById('saleDetailModal')).show();
        }
    } catch (error) {
        hideLoading();
        console.error('Error al ver detalle:', error);
        showError('Error al cargar el detalle de la venta');
    }
}

function printSale(id) {
    if (id) currentSaleId = id;
    if (!currentSaleId) {
        showError('No hay venta seleccionada');
        return;
    }
    window.open(`/sales/${currentSaleId}/print`, '_blank');
}

document.addEventListener('DOMContentLoaded', function() {
    loadSales();
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
    const fechaInicio = document.getElementById('fechaInicio');
    const fechaFin = document.getElementById('fechaFin');
    if (fechaInicio) fechaInicio.valueAsDate = thirtyDaysAgo;
    if (fechaFin) fechaFin.valueAsDate = today;
});
