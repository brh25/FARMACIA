let allProducts = [];
let currentProductId = null;

async function loadProducts() {
    try {
        const data = await fetchData('/products');
        
        if (data && data.success) {
            allProducts = data.data;
            displayProducts(allProducts);
        }
    } catch (error) {
        console.error('Error loading products:', error);
        document.getElementById('productsTableBody').innerHTML = `
            <tr><td colspan="8" class="text-center text-danger">Error al cargar productos</td></tr>
        `;
    }
}

function displayProducts(products) {
    const tbody = document.getElementById('productsTableBody');
    
    if (products.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="8" class="text-center text-muted">No hay productos registrados</td></tr>
        `;
        return;
    }
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>
                <strong>${product.nombre}</strong>
                <br><small class="text-muted">${product.descripcion.substring(0, 50)}...</small>
            </td>
            <td><span class="badge bg-info">${product.categoria}</span></td>
            <td><strong>${formatCurrency(product.precio)}</strong></td>
            <td>
                <span class="badge bg-${product.stock <= product.stockMinimo ? 'danger' : 'success'}">
                    ${product.stock}
                </span>
            </td>
            <td>${product.stockMinimo}</td>
            <td>${product.proveedor}</td>
            <td>
                <span class="badge ${product.activo ? 'status-active' : 'status-inactive'}">
                    ${product.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="editProduct('${product._id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-outline-success" onclick="updateStock('${product._id}')" title="Actualizar Stock">
                        <i class="fas fa-boxes"></i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteProduct('${product._id}')" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function filterProducts() {
    const searchText = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    
    let filtered = allProducts;
    
    if (searchText) {
        filtered = filtered.filter(p => 
            p.nombre.toLowerCase().includes(searchText) ||
            p.descripcion.toLowerCase().includes(searchText)
        );
    }
    
    if (category) {
        filtered = filtered.filter(p => p.categoria === category);
    }
    
    displayProducts(filtered);
}

async function showLowStockProducts() {
    try {
        const data = await fetchData('/products/low-stock');
        
        if (data && data.success) {
            displayProducts(data.data);
        }
    } catch (error) {
        console.error('Error loading low stock products:', error);
        showError('Error al cargar productos con stock bajo');
    }
}

function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('productModalTitle').textContent = 'Nuevo Producto';
    currentProductId = null;
}

async function editProduct(id) {
    try {
        const data = await fetchData(`/products/${id}`);
        
        if (data && data.success) {
            const product = data.data;
            
            document.getElementById('productId').value = product._id;
            document.getElementById('nombre').value = product.nombre;
            document.getElementById('descripcion').value = product.descripcion;
            document.getElementById('categoria').value = product.categoria;
            document.getElementById('precio').value = product.precio;
            document.getElementById('stock').value = product.stock;
            document.getElementById('stockMinimo').value = product.stockMinimo;
            document.getElementById('proveedor').value = product.proveedor;
            document.getElementById('codigoBarras').value = product.codigoBarras || '';
            
            if (product.fechaVencimiento) {
                document.getElementById('fechaVencimiento').value = 
                    new Date(product.fechaVencimiento).toISOString().split('T')[0];
            }
            
            document.getElementById('productModalTitle').textContent = 'Editar Producto';
            currentProductId = id;
            
            new bootstrap.Modal(document.getElementById('productModal')).show();
        }
    } catch (error) {
        console.error('Error loading product:', error);
        showError('Error al cargar el producto');
    }
}

document.getElementById('productForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const productData = {
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        categoria: document.getElementById('categoria').value,
        precio: parseFloat(document.getElementById('precio').value),
        stock: parseInt(document.getElementById('stock').value),
        stockMinimo: parseInt(document.getElementById('stockMinimo').value),
        proveedor: document.getElementById('proveedor').value,
        codigoBarras: document.getElementById('codigoBarras').value,
        fechaVencimiento: document.getElementById('fechaVencimiento').value || null
    };
    
    try {
        showLoading();
        
        let result;
        if (currentProductId) {
            result = await putData(`/products/${currentProductId}`, productData);
        } else {
            result = await postData('/products', productData);
        }
        
        hideLoading();
        
        if (result.success) {
            showSuccess(result.message);
            bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
            loadProducts();
        } else {
            showError(result.message);
        }
    } catch (error) {
        hideLoading();
        showError(error.message || 'Error al guardar el producto');
    }
});

async function updateStock(id) {
    const { value: formValues } = await Swal.fire({
        title: 'Actualizar Stock',
        html:
            '<select id="operacion" class="swal2-input">' +
            '<option value="sumar">Agregar al stock</option>' +
            '<option value="restar">Restar del stock</option>' +
            '</select>' +
            '<input id="cantidad" type="number" class="swal2-input" placeholder="Cantidad" min="1">',
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Actualizar',
        cancelButtonText: 'Cancelar',
        preConfirm: () => {
            return {
                operacion: document.getElementById('operacion').value,
                cantidad: parseInt(document.getElementById('cantidad').value)
            }
        }
    });
    
    if (formValues && formValues.cantidad > 0) {
        try {
            showLoading();
            
            const response = await fetch(`${API_URL}/products/${id}/stock`, {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(formValues)
            });
            
            const result = await response.json();
            
            hideLoading();
            
            if (result.success) {
                showSuccess(result.message);
                loadProducts();
            } else {
                showError(result.message);
            }
        } catch (error) {
            hideLoading();
            showError('Error al actualizar el stock');
        }
    }
}

async function deleteProduct(id) {
    const confirmed = await confirmAction(
        '¿Estás seguro?',
        'Esta acción desactivará el producto'
    );
    
    if (confirmed) {
        try {
            showLoading();
            const result = await deleteData(`/products/${id}`);
            hideLoading();
            
            if (result.success) {
                showSuccess(result.message);
                loadProducts();
            } else {
                showError(result.message);
            }
        } catch (error) {
            hideLoading();
            showError('Error al eliminar el producto');
        }
    }
}

document.getElementById('searchInput').addEventListener('input', filterProducts);
document.getElementById('categoryFilter').addEventListener('change', filterProducts);
document.addEventListener('DOMContentLoaded', loadProducts);
