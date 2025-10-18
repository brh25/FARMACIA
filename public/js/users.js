let allUsers = [];
let currentUserId = null;

async function loadUsers() {
    try {
        const data = await fetchData('/users');
        if (data && data.success) {
            allUsers = data.data;
            displayUsers(allUsers);
            updateStats(allUsers);
        }
    } catch (error) {
        console.error('Error loading users:', error);
        document.getElementById('usersTableBody').innerHTML = `
            <tr><td colspan="7" class="text-center text-danger">Error al cargar usuarios</td></tr>
        `;
    }
}

function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    if (users.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="7" class="text-center text-muted">No hay usuarios registrados</td></tr>
        `;
        return;
    }
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <div class="avatar-circle me-2">
                        <i class="fas fa-user"></i>
                    </div>
                    <div>
                        <strong>${user.nombre} ${user.apellido || ''}</strong>
                    </div>
                </div>
            </td>
            <td>${user.email}</td>
            <td>
                <span class="badge bg-${user.rol === 'admin' ? 'warning' : 'primary'}">
                    ${user.rol === 'admin' ? 'Administrador' : 'Usuario'}
                </span>
            </td>
            <td>${user.telefono || '-'}</td>
            <td>${formatDateSimple(user.createdAt)}</td>
            <td>
                <span class="badge ${user.activo ? 'status-active' : 'status-inactive'}">
                    ${user.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="editUser('${user._id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteUser('${user._id}')" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function updateStats(users) {
    const total = users.length;
    const admins = users.filter(u => u.rol === 'admin').length;
    const sellers = users.filter(u => u.rol === 'usuario').length;
    document.getElementById('totalUsers').textContent = total;
    document.getElementById('adminUsers').textContent = admins;
    document.getElementById('sellerUsers').textContent = sellers;
}

function filterUsers() {
    const searchText = document.getElementById('searchInput').value.toLowerCase();
    const role = document.getElementById('roleFilter').value;
    const status = document.getElementById('statusFilter').value;
    let filtered = allUsers;
    if (searchText) {
        filtered = filtered.filter(u => 
            u.nombre.toLowerCase().includes(searchText) ||
            u.email.toLowerCase().includes(searchText) ||
            (u.apellido && u.apellido.toLowerCase().includes(searchText))
        );
    }
    if (role) {
        filtered = filtered.filter(u => u.rol === role);
    }
    if (status) {
        filtered = filtered.filter(u => u.activo.toString() === status);
    }
    displayUsers(filtered);
}

function resetUserForm() {
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';
    document.getElementById('userModalTitle').textContent = 'Nuevo Usuario';
    document.getElementById('password').required = true;
    document.getElementById('passwordGroup').style.display = 'block';
    currentUserId = null;
}

async function editUser(id) {
    try {
        const data = await fetchData(`/users/${id}`);
        if (data && data.success) {
            const user = data.data;
            document.getElementById('userId').value = user._id;
            document.getElementById('nombre').value = user.nombre;
            document.getElementById('apellido').value = user.apellido || '';
            document.getElementById('email').value = user.email;
            document.getElementById('telefono').value = user.telefono || '';
            document.getElementById('rol').value = user.rol;
            document.getElementById('password').required = false;
            document.getElementById('passwordGroup').querySelector('small').textContent = 
                'Dejar en blanco para mantener la contraseña actual';
            document.getElementById('userModalTitle').textContent = 'Editar Usuario';
            currentUserId = id;
            new bootstrap.Modal(document.getElementById('userModal')).show();
        }
    } catch (error) {
        console.error('Error loading user:', error);
        showError('Error al cargar el usuario');
    }
}

document.getElementById('userForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const userData = {
        nombre: document.getElementById('nombre').value,
        apellido: document.getElementById('apellido').value,
        email: document.getElementById('email').value,
        telefono: document.getElementById('telefono').value,
        rol: document.getElementById('rol').value
    };
    const password = document.getElementById('password').value;
    if (password) {
        if (password.length < 6) {
            showError('La contraseña debe tener al menos 6 caracteres');
            return;
        }
        userData.password = password;
    }
    try {
        showLoading();
        let result;
        if (currentUserId) {
            result = await putData(`/users/${currentUserId}`, userData);
        } else {
            if (!userData.password) {
                showError('La contraseña es requerida para nuevos usuarios');
                hideLoading();
                return;
            }
            result = await postData('/auth/register', userData);
        }
        hideLoading();
        if (result.success) {
            showSuccess(result.message);
            bootstrap.Modal.getInstance(document.getElementById('userModal')).hide();
            loadUsers();
        } else {
            showError(result.message);
        }
    } catch (error) {
        hideLoading();
        showError(error.message || 'Error al guardar el usuario');
    }
});

async function deleteUser(id) {
    const confirmed = await confirmAction(
        '¿Estás seguro?',
        'Esta acción eliminará el usuario permanentemente'
    );
    if (confirmed) {
        try {
            showLoading();
            const result = await deleteData(`/users/${id}`);
            hideLoading();
            if (result.success) {
                showSuccess(result.message);
                loadUsers();
            } else {
                showError(result.message);
            }
        } catch (error) {
            hideLoading();
            showError('Error al eliminar el usuario');
        }
    }
}

document.getElementById('searchInput').addEventListener('input', filterUsers);
document.getElementById('roleFilter').addEventListener('change', filterUsers);
document.getElementById('statusFilter').addEventListener('change', filterUsers);
document.addEventListener('DOMContentLoaded', loadUsers);
