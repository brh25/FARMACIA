document.getElementById('profileForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const profileData = {
        nombre: document.getElementById('nombre').value,
        email: document.getElementById('email').value,
        telefono: document.getElementById('telefono').value
    };
    
    try {
        showLoading();
        const result = await putData('/users/profile', profileData);
        hideLoading();
        
        if (result.success) {
            showSuccess('Perfil actualizado exitosamente');
            const user = JSON.parse(localStorage.getItem('user'));
            user.nombre = profileData.nombre;
            user.email = profileData.email;
            user.telefono = profileData.telefono;
            localStorage.setItem('user', JSON.stringify(user));
            
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showError(result.message);
        }
    } catch (error) {
        hideLoading();
        showError(error.message || 'Error al actualizar el perfil');
    }
});

document.getElementById('passwordForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
        showError('Las contraseñas no coinciden');
        return;
    }
    
    const passwordData = {
        currentPassword: document.getElementById('currentPassword').value,
        newPassword: newPassword
    };
    
    try {
        showLoading();
        const result = await putData('/users/password', passwordData);
        hideLoading();
        
        if (result.success) {
            showSuccess('Contraseña cambiada exitosamente');
            document.getElementById('passwordForm').reset();
        } else {
            showError(result.message);
        }
    } catch (error) {
        hideLoading();
        showError(error.message || 'Error al cambiar la contraseña');
    }
});
