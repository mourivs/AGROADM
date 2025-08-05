document.addEventListener('DOMContentLoaded', () => {
    const contentArea = document.getElementById('content-area');
    const navDashboard = document.getElementById('nav-dashboard');
    const navTarefas = document.getElementById('nav-tarefas');
    const navDificuldades = document.getElementById('nav-dificuldades');
    const navCargos = document.getElementById('nav-cargos');

    // --- Funções para gerenciar dados no LocalStorage ---
    const getTasks = () => JSON.parse(localStorage.getItem('tasks')) || [];
    const saveTasks = (tasks) => localStorage.setItem('tasks', JSON.stringify(tasks));

    const getDifficulties = () => JSON.parse(localStorage.getItem('difficulties')) || [];
    const saveDifficulties = (difficulties) => localStorage.setItem('difficulties', JSON.stringify(difficulties));

    // Exemplo de usuários/cargos fixos para simplicidade inicial
    // Em um sistema real, isso viria de uma tela de "login" ou cadastro
    const getUsers = () => [
        { id: 'user1', name: 'Gabriel Borges (ADM)', role: 'ADM' },
        { id: 'user2', name: 'Japones (Back End)', role: 'BACK END' },
        { id: 'user3', name: 'Mourivs (Front End)', role: 'FRONT END' },
        { id: 'user4', name: 'Maria (Docs)', role: 'DIRETOR DE DOCUMENTOS' },
        { id: 'user5', name: 'Bruno (Banco Dados)', role: 'BANCO DE DADOS' },
        { id: 'user6', name: 'Rods (Back End)', role: 'BACK END' } // Exemplo de 2 Back Ends
    ];

    // --- Funções para renderizar conteúdo nas seções ---

    const renderDashboard = () => {
        contentArea.innerHTML = `
            <h2>Dashboard</h2>
            <div class="section-container">
                <h3>Resumo Geral</h3>
                <p>Total de Tarefas: ${getTasks().length}</p>
                <p>Tarefas Pendentes: ${getTasks().filter(task => task.status !== 'Concluída').length}</p>
                <p>Dificuldades Abertas: ${getDifficulties().filter(diff => diff.status !== 'Resolvido').length}</p>
            </div>
            <div class="section-container">
                <h3>Próximas Tarefas (Exemplo)</h3>
                <ul>
                    ${getTasks().filter(task => task.status === 'A Fazer').slice(0, 3).map(task => `
                        <li>${task.name} - ${task.responsible} (Prazo: ${task.dueDate || 'N/A'})</li>
                    `).join('') || '<li>Nenhuma tarefa pendente para mostrar.</li>'}
                </ul>
            </div>
        `;
    };

    const renderTarefas = () => {
        const tasks = getTasks();
        const users = getUsers();

        contentArea.innerHTML = `
            <h2>Gerenciamento de Tarefas</h2>
            <div class="section-container">
                <h3>Adicionar Nova Tarefa</h3>
                <form id="add-task-form">
                    <div class="form-group">
                        <label for="task-name">Nome da Tarefa:</label>
                        <input type="text" id="task-name" required>
                    </div>
                    <div class="form-group">
                        <label for="task-responsible">Responsável:</label>
                        <select id="task-responsible" required>
                            ${users.map(user => `<option value="${user.name}">${user.name}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="task-dueDate">Data Limite:</label>
                        <input type="date" id="task-dueDate">
                    </div>
                    <div class="form-group">
                        <label for="task-priority">Prioridade:</label>
                        <select id="task-priority">
                            <option value="Baixa">Baixa</option>
                            <option value="Média">Média</option>
                            <option value="Alta">Alta</option>
                        </select>
                    </div>
                    <button type="submit" class="btn">Adicionar Tarefa</button>
                </form>
            </div>

            <div class="section-container">
                <h3>Lista de Tarefas</h3>
                <div id="tasks-list">
                    ${tasks.length === 0 ? '<p>Nenhuma tarefa cadastrada.</p>' : ''}
                    ${tasks.map(task => `
                        <div class="list-item" data-id="${task.id}">
                            <div>
                                <strong>${task.name}</strong><br>
                                Responsável: ${task.responsible} | Prazo: ${task.dueDate || 'N/A'}<br>
                                Status: <span style="font-weight: bold; color: ${task.status === 'Concluída' ? 'green' : (task.status === 'Em Andamento' ? 'orange' : 'red')}">${task.status}</span> | Prioridade: ${task.priority}
                            </div>
                            <div class="item-actions">
                                <button class="btn edit-task-btn" data-id="${task.id}">Editar</button>
                                <button class="btn delete-task-btn" data-id="${task.id}">Excluir</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        // Lógica para adicionar tarefa
        document.getElementById('add-task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('task-name').value;
            const responsible = document.getElementById('task-responsible').value;
            const dueDate = document.getElementById('task-dueDate').value;
            const priority = document.getElementById('task-priority').value;

            const newTask = {
                id: Date.now().toString(), // ID único
                name,
                responsible,
                dueDate,
                priority,
                status: 'A Fazer'
            };
            const currentTasks = getTasks();
            saveTasks([...currentTasks, newTask]);
            renderTarefas(); // Atualiza a lista
        });

        // Lógica para excluir tarefa
        contentArea.querySelectorAll('.delete-task-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const taskId = e.target.dataset.id;
                const updatedTasks = getTasks().filter(task => task.id !== taskId);
                saveTasks(updatedTasks);
                renderTarefas();
            });
        });

        // Lógica para editar tarefa (apenas um exemplo simples de toggle de status)
        contentArea.querySelectorAll('.edit-task-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const taskId = e.target.dataset.id;
                const tasks = getTasks();
                const taskIndex = tasks.findIndex(task => task.id === taskId);
                if (taskIndex > -1) {
                    // Simplificado: Altera o status entre 'A Fazer', 'Em Andamento', 'Concluída'
                    const currentStatus = tasks[taskIndex].status;
                    if (currentStatus === 'A Fazer') {
                        tasks[taskIndex].status = 'Em Andamento';
                    } else if (currentStatus === 'Em Andamento') {
                        tasks[taskIndex].status = 'Concluída';
                    } else {
                        tasks[taskIndex].status = 'A Fazer';
                    }
                    saveTasks(tasks);
                    renderTarefas();
                }
            });
        });
    };

    const renderDificuldades = () => {
        const difficulties = getDifficulties();
        const users = getUsers();

        contentArea.innerHTML = `
            <h2>Dificuldades Encontradas</h2>
            <div class="section-container">
                <h3>Registrar Nova Dificuldade</h3>
                <form id="add-difficulty-form">
                    <div class="form-group">
                        <label for="difficulty-title">Título:</label>
                        <input type="text" id="difficulty-title" required>
                    </div>
                    <div class="form-group">
                        <label for="difficulty-description">Descrição:</label>
                        <textarea id="difficulty-description" rows="4"></textarea>
                    </div>
                    <div class="form-group">
                        <label for="difficulty-responsible">Responsável pela Solução:</label>
                        <select id="difficulty-responsible" required>
                            ${users.map(user => `<option value="${user.name}">${user.name}</option>`).join('')}
                        </select>
                    </div>
                    <button type="submit" class="btn">Registrar Dificuldade</button>
                </form>
            </div>

            <div class="section-container">
                <h3>Lista de Dificuldades</h3>
                <div id="difficulties-list">
                    ${difficulties.length === 0 ? '<p>Nenhuma dificuldade registrada.</p>' : ''}
                    ${difficulties.map(diff => `
                        <div class="list-item" data-id="${diff.id}">
                            <div>
                                <strong>${diff.title}</strong><br>
                                Descrição: ${diff.description || 'N/A'}<br>
                                Responsável: ${diff.responsible} | Status: <span style="font-weight: bold; color: ${diff.status === 'Resolvido' ? 'green' : 'orange'}">${diff.status}</span><br>
                                Registrado em: ${diff.dateRegistered}
                            </div>
                            <div class="item-actions">
                                <button class="btn edit-difficulty-btn" data-id="${diff.id}">Alterar Status</button>
                                <button class="btn delete-difficulty-btn" data-id="${diff.id}">Excluir</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        // Lógica para adicionar dificuldade
        document.getElementById('add-difficulty-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('difficulty-title').value;
            const description = document.getElementById('difficulty-description').value;
            const responsible = document.getElementById('difficulty-responsible').value;

            const newDifficulty = {
                id: Date.now().toString(),
                title,
                description,
                responsible,
                status: 'Aberto',
                dateRegistered: new Date().toLocaleDateString('pt-BR')
            };
            const currentDifficulties = getDifficulties();
            saveDifficulties([...currentDifficulties, newDifficulty]);
            renderDificuldades();
        });

        // Lógica para excluir dificuldade
        contentArea.querySelectorAll('.delete-difficulty-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const diffId = e.target.dataset.id;
                const updatedDifficulties = getDifficulties().filter(diff => diff.id !== diffId);
                saveDifficulties(updatedDifficulties);
                renderDificuldades();
            });
        });

        // Lógica para alterar status da dificuldade
        contentArea.querySelectorAll('.edit-difficulty-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const diffId = e.target.dataset.id;
                const difficulties = getDifficulties();
                const diffIndex = difficulties.findIndex(diff => diff.id === diffId);
                if (diffIndex > -1) {
                    difficulties[diffIndex].status = difficulties[diffIndex].status === 'Aberto' ? 'Resolvido' : 'Aberto';
                    saveDifficulties(difficulties);
                    renderDificuldades();
                }
            });
        });
    };

    const renderCargos = () => {
        const users = getUsers();
        contentArea.innerHTML = `
            <h2>Sistema de Cargos</h2>
            <div class="section-container">
                <h3>Membros da Equipe e Cargos</h3>
                <div id="users-list">
                    ${users.map(user => `
                        <div class="list-item">
                            <div>
                                <strong>${user.name}</strong><br>
                                Cargo: ${user.role}
                            </div>
                        </div>
                    `).join('')}
                </div>
                <p>Aqui você poderá futuramente implementar a gestão de usuários e seus respectivos cargos.</p>
            </div>
        `;
    };

    // --- Event Listeners para a navegação ---
    navDashboard.addEventListener('click', (e) => {
        e.preventDefault();
        renderDashboard();
    });

    navTarefas.addEventListener('click', (e) => {
        e.preventDefault();
        renderTarefas();
    });

    navDificuldades.addEventListener('click', (e) => {
        e.preventDefault();
        renderDificuldades();
    });

    navCargos.addEventListener('click', (e) => {
        e.preventDefault();
        renderCargos();
    });

    // Carrega o Dashboard por padrão ao iniciar
    renderDashboard();
});

// ... (seu código existente no script.js)

document.addEventListener('DOMContentLoaded', () => {
    // ... (outras variáveis e verificações de login)

    const authToken = localStorage.getItem('authToken');
    const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));

    if (!authToken || !loggedInUser) {
        // Se não houver usuário logado, redireciona para a página de login
        window.location.href = 'login.html';
        return; // Impede que o restante do script seja executado
    }

    // Exibe mensagem de boas-vindas e botão de logout
    const header = document.querySelector('header'); // Seleciona o seu cabeçalho
    const welcomeMessage = document.createElement('span'); // Cria um elemento span para a mensagem de boas-vindas
    welcomeMessage.style.color = 'white';
    welcomeMessage.style.marginLeft = '20px';
    welcomeMessage.textContent = `Olá, ${loggedInUser.username} (${loggedInUser.role})`;

    const logoutButton = document.createElement('button'); // Cria o botão
    logoutButton.textContent = 'Sair';
    logoutButton.className = 'btn'; // Aplica a classe CSS 'btn' para estilização
    logoutButton.style.backgroundColor = '#dc3545'; // Cor de fundo vermelha
    logoutButton.style.marginLeft = '20px';
    logoutButton.onclick = () => { // Define a ação ao clicar no botão
        localStorage.removeItem('authToken'); // Remove o token de autenticação
        localStorage.removeItem('loggedInUser'); // Remove as informações do usuário
        window.location.href = 'login.html'; // Redireciona para a página de login
    };

    const headerNav = header.querySelector('nav ul'); // Seleciona a lista não ordenada dentro da navegação no cabeçalho
    if (headerNav) {
        const logoutLi = document.createElement('li'); // Cria um item de lista para envolver a mensagem e o botão
        logoutLi.appendChild(welcomeMessage);
        logoutLi.appendChild(logoutButton);
        headerNav.appendChild(logoutLi); // Adiciona o item de lista à navegação
    }

    // ... (restante do seu script.js)
});