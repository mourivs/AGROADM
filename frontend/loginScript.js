// loginScript.js
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const showRegisterBtn = document.getElementById('show-register');
    const showLoginBtn = document.getElementById('show-login');
    const loginFormArea = document.getElementById('login-form-area');
    const registerFormArea = document.getElementById('register-form-area');
    const authTitle = document.getElementById('auth-title');
    const messageDisplay = document.getElementById('message');

    // URL base do seu back-end
    const API_BASE_URL = 'http://localhost:3000/api';

    // Esconde o formulário de cadastro, mostra o de login
    showLoginBtn.addEventListener('click', () => {
        loginFormArea.style.display = 'block';
        registerFormArea.style.display = 'none';
        authTitle.textContent = 'Login';
        messageDisplay.textContent = '';
    });

    // Esconde o formulário de login, mostra o de cadastro
    showRegisterBtn.addEventListener('click', () => {
        loginFormArea.style.display = 'none';
        registerFormArea.style.display = 'block';
        authTitle.textContent = 'Cadastro';
        messageDisplay.textContent = '';
    });

    // Lógica de Cadastro (enviando para o back-end)
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('register-username').value;
        const password = document.getElementById('register-password').value;
        const role = document.getElementById('register-role').value;

        try {
            const response = await fetch(`${API_BASE_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role })
            });

            const data = await response.json();

            if (response.ok) {
                messageDisplay.textContent = data.message + ' Agora faça login.';
                messageDisplay.style.color = 'green';
                registerForm.reset();
                showLoginBtn.click(); // Volta para a tela de login
            } else {
                messageDisplay.textContent = 'Erro no cadastro: ' + data.message;
                messageDisplay.style.color = 'red';
            }
        } catch (error) {
            console.error('Erro de rede ou servidor:', error);
            messageDisplay.textContent = 'Erro ao conectar com o servidor. Tente novamente.';
            messageDisplay.style.color = 'red';
        }
    });

    // Lógica de Login (enviando para o back-end)
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok) {
                // Login bem-sucedido! Armazena o token e informações do usuário
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('loggedInUser', JSON.stringify(data.user)); // user: {username, role}
                window.location.href = 'index.html'; // Redireciona para a plataforma principal
            } else {
                messageDisplay.textContent = 'Erro no login: ' + data.message;
                messageDisplay.style.color = 'red';
            }
        } catch (error) {
            console.error('Erro de rede ou servidor:', error);
            messageDisplay.textContent = 'Erro ao conectar com o servidor. Tente novamente.';
            messageDisplay.style.color = 'red';
        }
    });

    // Verifica se já existe um usuário logado ao carregar a página de login
    const authToken = localStorage.getItem('authToken');
    if (authToken) {
        // Se houver token, tenta verificar (opcionalmente) ou apenas redireciona
        window.location.href = 'index.html';
    }
});