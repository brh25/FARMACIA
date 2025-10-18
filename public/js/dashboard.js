let salesChart = null;

async function loadDashboardData() {
    try {
        await loadStats();
        await loadRecentAlerts();
        await loadSalesChart();
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showError('Error al cargar los datos del dashboard');
    }
}

async function loadStats() {
    try {
        const productsData = await fetchData('/products');
        if (productsData && productsData.success) {
            document.getElementById('totalProducts').textContent = productsData.count || 0;
        }
        
        const lowStockData = await fetchData('/products/low-stock');
        if (lowStockData && lowStockData.success) {
            document.getElementById('lowStock').textContent = lowStockData.count || 0;
        }
        
        const alertsData = await fetchData('/alerts/unread');
        if (alertsData && alertsData.success) {
            document.getElementById('activeAlerts').textContent = alertsData.count || 0;
        }
        
        const today = new Date().toISOString().split('T')[0];
        const salesData = await fetchData(`/sales?fechaInicio=${today}&fechaFin=${today}`);
        if (salesData && salesData.success) {
            document.getElementById('todaySales').textContent = salesData.count || 0;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadRecentAlerts() {
    try {
        const data = await fetchData('/alerts/unread');
        const alertsContainer = document.getElementById('recentAlerts');
        
        if (data && data.success && data.data.length > 0) {
            const alerts = data.data.slice(0, 5);
            
            alertsContainer.innerHTML = alerts.map(alert => `
                <div class="alert-card alert-${alert.prioridad === 'Alta' ? 'danger' : 'warning'} mb-2">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <strong>${alert.tipo}</strong>
                            <p class="mb-0 small">${alert.mensaje}</p>
                        </div>
                        <span class="badge bg-${alert.prioridad === 'Alta' ? 'danger' : 'warning'}">
                            ${alert.prioridad}
                        </span>
                    </div>
                </div>
            `).join('');
        } else {
            alertsContainer.innerHTML = `
                <div class="text-center text-muted py-4">
                    <i class="fas fa-check-circle fa-3x mb-3"></i>
                    <p>No hay alertas pendientes</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading alerts:', error);
        document.getElementById('recentAlerts').innerHTML = `
            <p class="text-danger text-center">Error al cargar alertas</p>
        `;
    }
}

async function loadSalesChart() {
    try {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 6);
        
        const data = await fetchData(
            `/sales?fechaInicio=${startDate.toISOString().split('T')[0]}&fechaFin=${endDate.toISOString().split('T')[0]}`
        );
        
        if (data && data.success) {
            const salesByDay = {};
            
            for (let i = 0; i < 7; i++) {
                const date = new Date(startDate);
                date.setDate(date.getDate() + i);
                const dateStr = date.toISOString().split('T')[0];
                salesByDay[dateStr] = 0;
            }
            
            data.data.forEach(sale => {
                const date = new Date(sale.createdAt).toISOString().split('T')[0];
                if (salesByDay[date] !== undefined) {
                    salesByDay[date]++;
                }
            });
            
            const labels = Object.keys(salesByDay).map(date => {
                const d = new Date(date);
                return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' });
            });
            
            const values = Object.values(salesByDay);
            
            const ctx = document.getElementById('salesChart');
            
            if (salesChart) {
                salesChart.destroy();
            }
            
            salesChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Ventas',
                        data: values,
                        borderColor: 'rgb(13, 110, 253)',
                        backgroundColor: 'rgba(13, 110, 253, 0.1)',
                        tension: 0.4,
                        fill: true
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
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading sales chart:', error);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    loadDashboardData();
    setInterval(loadDashboardData, 60000);
});
