let allAlerts = [];

async function loadAlerts() {
    try {
        const data = await fetchData('/alerts');
        
        if (data && data.success) {
            allAlerts = data.data;
            displayAlerts(allAlerts);
            calculateAlertStats(allAlerts);
        }
    } catch (error) {
        console.error('Error loading alerts:', error);
        document.getElementById('alertsContainer').innerHTML = `
            <div class="alert alert-danger">Error al cargar las alertas</div>
        `;
    }
}

function displayAlerts(alerts) {
    const container = document.getElementById('alertsContainer');
    
    if (alerts.length === 0) {
        container.innerHTML = `
            <div class="card border-0 shadow-sm">
                <div class="card-body text-center py-5">
                    <i class="fas fa-check-circle text-success fa-4x mb-3"></i>
                    <h5>No hay alertas</h5>
                    <p class="text-muted">¡Todo está en orden!</p>
                </div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = alerts.map(alert => {
        const prioridadClass = {
            'Alta': 'danger',
            'Media': 'warning',
            'Baja': 'info'
        }[alert.prioridad] || 'secondary';
        
        const iconClass = {
            'Stock Bajo': 'fa-boxes',
            'Vencimiento Próximo': 'fa-calendar-times',
            'Producto Vencido': 'fa-exclamation-circle'
        }[alert.tipo] || 'fa-bell';
        
        return `
            <div class="alert-card alert-${prioridadClass} mb-3 ${!alert.leida ? 'border-start border-5' : ''}" 
                 style="cursor: pointer;" onclick="markAlertAsRead('${alert._id}')">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas ${iconClass} me-2"></i>
                            <strong>${alert.tipo}</strong>
                            ${!alert.leida ? '<span class="badge bg-danger ms-2">Nueva</span>' : ''}
                        </div>
                        <p class="mb-2">${alert.mensaje}</p>
                        ${alert.producto ? `
                            <div class="d-flex align-items-center text-muted small">
                                <i class="fas fa-pills me-2"></i>
                                <span>${alert.producto.nombre}</span>
                                ${alert.producto.stock !== undefined ? 
                                    `<span class="ms-3"><i class="fas fa-box me-1"></i> Stock: ${alert.producto.stock}</span>` 
                                    : ''}
                            </div>
                        ` : ''}
                        <div class="mt-2 small text-muted">
                            <i class="fas fa-clock me-1"></i>
                            ${formatDate(alert.createdAt)}
                        </div>
                    </div>
                    <div class="ms-3">
                        <span class="badge bg-${prioridadClass}">${alert.prioridad}</span>
                    </div>
                </div>
                ${!alert.leida ? `
                    <button class="btn btn-sm btn-outline-success mt-2" onclick="event.stopPropagation(); markAlertAsRead('${alert._id}')">
                        <i class="fas fa-check me-1"></i> Marcar como leída
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');
}

function calculateAlertStats(alerts) {
    const noLeidas = alerts.filter(a => !a.leida).length;
    const alta = alerts.filter(a => a.prioridad === 'Alta' && !a.leida).length;
    const stockBajo = alerts.filter(a => a.tipo === 'Stock Bajo' && !a.leida).length;
    
    document.getElementById('alertasNoLeidas').textContent = noLeidas;
    document.getElementById('alertasAlta').textContent = alta;
    document.getElementById('alertasStock').textContent = stockBajo;
}

function filterAlerts() {
    const tipo = document.getElementById('tipoFilter').value;
    const prioridad = document.getElementById('prioridadFilter').value;
    const estado = document.getElementById('estadoFilter').value;
    
    let filtered = allAlerts;
    
    if (tipo) {
        filtered = filtered.filter(a => a.tipo === tipo);
    }
    
    if (prioridad) {
        filtered = filtered.filter(a => a.prioridad === prioridad);
    }
    
    if (estado === 'no_leida') {
        filtered = filtered.filter(a => !a.leida);
    } else if (estado === 'leida') {
        filtered = filtered.filter(a => a.leida);
    }
    
    displayAlerts(filtered);
}

async function markAlertAsRead(id) {
    try {
        const result = await putData(`/alerts/${id}/read`, {});
        
        if (result.success) {
            showSuccess('Alerta marcada como leída');
            loadAlerts();
            loadAlertCount();
        }
    } catch (error) {
        console.error('Error marking alert as read:', error);
        showError('Error al actualizar la alerta');
    }
}

async function markAllAsRead() {
    const confirmed = await confirmAction(
        '¿Marcar todas como leídas?',
        'Todas las alertas no leídas serán marcadas como leídas'
    );
    
    if (confirmed) {
        try {
            showLoading();
            const unreadAlerts = allAlerts.filter(a => !a.leida);
            
            for (const alert of unreadAlerts) {
                await putData(`/alerts/${alert._id}/read`, {});
            }
            
            hideLoading();
            showSuccess('Todas las alertas han sido marcadas como leídas');
            loadAlerts();
            loadAlertCount();
        } catch (error) {
            hideLoading();
            showError('Error al marcar las alertas');
        }
    }
}

document.addEventListener('DOMContentLoaded', function() {
    loadAlerts();
    document.getElementById('tipoFilter').addEventListener('change', filterAlerts);
    document.getElementById('prioridadFilter').addEventListener('change', filterAlerts);
    document.getElementById('estadoFilter').addEventListener('change', filterAlerts);
    setInterval(loadAlerts, 30000);
});
