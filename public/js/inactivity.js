const INACTIVITY_TIME = 30 * 1000;
const WARNING_TIME = 10 * 1000;
const CHECK_TOKEN_INTERVAL = 30 * 1000;

let inactivityTimer;
let warningTimer;
let tokenCheckInterval;

const activityEvents = [
    'mousedown',
    'mousemove',
    'keypress',
    'scroll',
    'touchstart',
    'click'
];

function resetInactivityTimer() {
    clearTimeout(inactivityTimer);
    clearTimeout(warningTimer);
    
    warningTimer = setTimeout(() => {
        showInactivityWarning();
    }, INACTIVITY_TIME - WARNING_TIME);
    
    inactivityTimer = setTimeout(() => {
        logoutDueToInactivity();
    }, INACTIVITY_TIME);
}

function showInactivityWarning() {
    let timerInterval;
    let timeLeft = WARNING_TIME / 1000; 
    
    Swal.fire({
        title: '¿Sigues ahí?',
        html: `Tu sesión expirará en <strong>${timeLeft}</strong> segundos por inactividad.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#0d6efd',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sí, estoy aquí',
        cancelButtonText: 'Cerrar sesión',
        allowOutsideClick: false,
        allowEscapeKey: false,
        timer: WARNING_TIME,
        timerProgressBar: true,
        didOpen: () => {
            timerInterval = setInterval(() => {
                timeLeft--;
                const content = Swal.getHtmlContainer();
                if (content) {
                    const b = content.querySelector('strong');
                    if (b) {
                        b.textContent = timeLeft;
                    }
                }
                
                if (timeLeft <= 0) {
                    clearInterval(timerInterval);
                }
            }, 1000);
        },
        willClose: () => {
            clearInterval(timerInterval);
        }
    }).then((result) => {
        if (result.isConfirmed) {
            showSuccess('Sesión extendida');
            resetInactivityTimer();
        } else if (result.dismiss === Swal.DismissReason.timer || result.dismiss === Swal.DismissReason.cancel) {
            logoutDueToInactivity();
        }
    });
}

function logoutDueToInactivity() {
    Swal.fire({
        title: 'Sesión cerrada',
        text: 'Tu sesión ha sido cerrada por inactividad',
        icon: 'info',
        timer: 3000,
        showConfirmButton: false,
        allowOutsideClick: false
    }).then(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/logout';
    });
}

function checkTokenExpiration() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        return;
    }
    
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const payload = JSON.parse(jsonPayload);
        const expirationTime = payload.exp * 1000;
        const currentTime = Date.now();
        const timeUntilExpiration = expirationTime - currentTime;
        
        if (timeUntilExpiration > 0 && timeUntilExpiration < 5 * 60 * 1000) {
            const minutesLeft = Math.floor(timeUntilExpiration / 1000 / 60);
            
            if (minutesLeft === 4 || minutesLeft === 2 || minutesLeft === 1) {
                Swal.fire({
                    title: 'Token por expirar',
                    text: `Tu sesión expirará en ${minutesLeft} minuto(s)`,
                    icon: 'warning',
                    timer: 5000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        }
        
        if (timeUntilExpiration <= 0) {
            Swal.fire({
                title: 'Sesión expirada',
                text: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
                icon: 'error',
                allowOutsideClick: false,
                confirmButtonText: 'Ir al login'
            }).then(() => {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/logout';
            });
        }
    } catch (error) {
        console.error('Error al verificar expiración del token:', error);
    }
}

function initInactivityDetection() {
    const publicPages = ['/login', '/'];
    const currentPath = window.location.pathname;
    
    if (publicPages.includes(currentPath)) {
        return;
    }
    
    const token = localStorage.getItem('token');
    if (!token) {
        return;
    }
    
    resetInactivityTimer();
    
    activityEvents.forEach(event => {
        document.addEventListener(event, resetInactivityTimer, true);
    });
    
    tokenCheckInterval = setInterval(checkTokenExpiration, CHECK_TOKEN_INTERVAL);
    
    checkTokenExpiration();
    
    console.log('✅ Sistema de detección de inactividad activado');
    console.log(`⏱️  Tiempo de inactividad: ${INACTIVITY_TIME / 1000 / 60} minutos`);
    console.log(`⚠️  Advertencia: ${WARNING_TIME / 1000 / 60} minutos antes`);
}

window.addEventListener('beforeunload', () => {
    clearTimeout(inactivityTimer);
    clearTimeout(warningTimer);
    clearInterval(tokenCheckInterval);
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initInactivityDetection);
} else {
    initInactivityDetection();
}
