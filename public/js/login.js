document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        showLoading();
        
        const response = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            localStorage.setItem('token', data.data.token);
            localStorage.setItem('user', JSON.stringify(data.data.user));
            
            console.log('Token guardado:', data.data.token);
            console.log('Usuario guardado:', data.data.user);
            
            showSuccess('Inicio de sesión exitoso');
            
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1000);
        } else {
            showError(data.message || 'Credenciales inválidas');
        }
    } catch (error) {
        hideLoading();
        console.error('Error:', error);
        showError('Error al iniciar sesión. Por favor, intenta de nuevo.');
    }
});
