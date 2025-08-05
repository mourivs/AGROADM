// server.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose(); // Usaremos SQLite

const app = express();
const PORT = 3000;
const SECRET_KEY = 'sua_chave_secreta_muito_segura_e_longa_para_producao'; // MUDE PARA UMA CHAVE MAIS FORTE E ALEATÓRIA!

// --- Configuração do Banco de Dados SQLite ---
// O banco de dados será um arquivo chamado 'database.sqlite' na pasta 'backend'
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('Erro ao abrir o banco de dados', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite.');
        // Cria a tabela de usuários se não existir
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL
        )`);
        // Cria a tabela de tarefas se não existir
        db.run(`CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            responsible TEXT NOT NULL,
            dueDate TEXT,
            priority TEXT,
            status TEXT NOT NULL
        )`);
        // Cria a tabela de dificuldades se não existir
        db.run(`CREATE TABLE IF NOT EXISTS difficulties (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            responsible TEXT NOT NULL,
            status TEXT NOT NULL,
            dateRegistered TEXT NOT NULL
        )`);
    }
});

// --- Middlewares ---
app.use(cors()); // Permite requisições de outras origens (seu front-end)
app.use(bodyParser.json()); // Habilita o Express a ler JSON no corpo das requisições

// --- Rotas de Autenticação ---

// Rota de Cadastro
app.post('/api/register', async (req, res) => {
    const { username, password, role } = req.body;

    if (!username || !password || !role) {
        return res.status(400).json({ message: 'Nome de usuário, senha e cargo são obrigatórios.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10); // Hash da senha
        db.run('INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, role],
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        return res.status(409).json({ message: 'Nome de usuário já existe.' });
                    }
                    console.error('Erro ao cadastrar usuário:', err.message);
                    return res.status(500).json({ message: 'Erro interno do servidor.' });
                }
                res.status(201).json({ message: 'Usuário cadastrado com sucesso!', userId: this.lastID });
            }
        );
    } catch (error) {
        console.error('Erro no hash da senha:', error);
        res.status(500).json({ message: 'Erro interno do servidor.' });
    }
});

// Rota de Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Nome de usuário e senha são obrigatórios.' });
    }

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) {
            console.error('Erro ao buscar usuário:', err.message);
            return res.status(500).json({ message: 'Erro interno do servidor.' });
        }
        if (!user) {
            return res.status(400).json({ message: 'Credenciais inválidas.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Credenciais inválidas.' });
        }

        // Gera um token JWT
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            SECRET_KEY,
            { expiresIn: '1h' } // Token expira em 1 hora
        );

        res.json({
            message: 'Login bem-sucedido!',
            token,
            user: { username: user.username, role: user.role }
        });
    });
});

// Middleware de Autenticação para Rotas Protegidas
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Espera "Bearer TOKEN"

    if (token == null) return res.sendStatus(401); // Sem token

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            console.error('Erro na verificação do token:', err.message);
            return res.sendStatus(403); // Token inválido ou expirado
        }
        req.user = user; // Adiciona as infos do usuário (id, username, role) à requisição
        next(); // Continua para a próxima função (a rota real)
    });
}

// Middleware de Autorização (Opcional, para verificar cargos)
function authorizeRole(roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Você não tem permissão para realizar esta ação.' });
        }
        next();
    };
}

// --- Rotas de Usuários (APENAS PARA ADM) ---
app.get('/api/users', authenticateToken, authorizeRole(['ADM']), (req, res) => {
    db.all('SELECT id, username, role FROM users', [], (err, rows) => {
        if (err) {
            console.error('Erro ao buscar usuários:', err.message);
            return res.status(500).json({ message: 'Erro interno do servidor.' });
        }
        res.json(rows);
    });
});

// --- Rotas de Tarefas (Protegidas) ---
// Obter todas as tarefas
app.get('/api/tasks', authenticateToken, (req, res) => {
    db.all('SELECT * FROM tasks', [], (err, rows) => {
        if (err) {
            console.error('Erro ao buscar tarefas:', err.message);
            return res.status(500).json({ message: 'Erro interno do servidor.' });
        }
        res.json(rows);
    });
});

// Adicionar uma nova tarefa
app.post('/api/tasks', authenticateToken, (req, res) => {
    const { name, responsible, dueDate, priority, status } = req.body;
    if (!name || !responsible || !status) {
        return res.status(400).json({ message: 'Nome, responsável e status são obrigatórios para a tarefa.' });
    }
    db.run('INSERT INTO tasks (name, responsible, dueDate, priority, status) VALUES (?, ?, ?, ?, ?)',
        [name, responsible, dueDate, priority, status],
        function (err) {
            if (err) {
                console.error('Erro ao adicionar tarefa:', err.message);
                return res.status(500).json({ message: 'Erro interno do servidor.' });
            }
            res.status(201).json({ message: 'Tarefa adicionada com sucesso!', taskId: this.lastID });
        }
    );
});

// Atualizar uma tarefa (por ID)
app.put('/api/tasks/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { name, responsible, dueDate, priority, status } = req.body;

    // Autorização: Apenas ADM ou o responsável pela tarefa pode alterar
    db.get('SELECT responsible FROM tasks WHERE id = ?', [id], (err, task) => {
        if (err) return res.status(500).json({ message: 'Erro interno ao buscar tarefa.' });
        if (!task) return res.status(404).json({ message: 'Tarefa não encontrada.' });

        const responsibleUsername = task.responsible.split(' ')[0]; // Pega o nome de usuário puro
        if (req.user.role !== 'ADM' && req.user.username !== responsibleUsername) {
            return res.status(403).json({ message: 'Você não tem permissão para editar esta tarefa.' });
        }

        db.run(`UPDATE tasks SET
            name = COALESCE(?, name),
            responsible = COALESCE(?, responsible),
            dueDate = COALESCE(?, dueDate),
            priority = COALESCE(?, priority),
            status = COALESCE(?, status)
            WHERE id = ?`,
            [name, responsible, dueDate, priority, status, id],
            function (err) {
                if (err) {
                    console.error('Erro ao atualizar tarefa:', err.message);
                    return res.status(500).json({ message: 'Erro interno do servidor.' });
                }
                if (this.changes === 0) {
                    return res.status(404).json({ message: 'Tarefa não encontrada ou sem alterações.' });
                }
                res.json({ message: 'Tarefa atualizada com sucesso!' });
            }
        );
    });
});

// Deletar uma tarefa (por ID)
app.delete('/api/tasks/:id', authenticateToken, (req, res) => {
    const { id } = req.params;

    // Autorização: Apenas ADM ou o responsável pela tarefa pode deletar
    db.get('SELECT responsible FROM tasks WHERE id = ?', [id], (err, task) => {
        if (err) return res.status(500).json({ message: 'Erro interno ao buscar tarefa.' });
        if (!task) return res.status(404).json({ message: 'Tarefa não encontrada.' });

        const responsibleUsername = task.responsible.split(' ')[0]; // Pega o nome de usuário puro
        if (req.user.role !== 'ADM' && req.user.username !== responsibleUsername) {
            return res.status(403).json({ message: 'Você não tem permissão para deletar esta tarefa.' });
        }

        db.run('DELETE FROM tasks WHERE id = ?', id, function (err) {
            if (err) {
                console.error('Erro ao deletar tarefa:', err.message);
                return res.status(500).json({ message: 'Erro interno do servidor.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Tarefa não encontrada.' });
            }
            res.json({ message: 'Tarefa deletada com sucesso!' });
        });
    });
});


// --- Rotas de Dificuldades (Protegidas) ---
// Obter todas as dificuldades
app.get('/api/difficulties', authenticateToken, (req, res) => {
    db.all('SELECT * FROM difficulties', [], (err, rows) => {
        if (err) {
            console.error('Erro ao buscar dificuldades:', err.message);
            return res.status(500).json({ message: 'Erro interno do servidor.' });
        }
        res.json(rows);
    });
});

// Adicionar uma nova dificuldade
app.post('/api/difficulties', authenticateToken, (req, res) => {
    const { title, description, responsible, status } = req.body;
    if (!title || !responsible || !status) {
        return res.status(400).json({ message: 'Título, responsável e status são obrigatórios para a dificuldade.' });
    }
    const dateRegistered = new Date().toLocaleDateString('pt-BR'); // Data de registro
    db.run('INSERT INTO difficulties (title, description, responsible, status, dateRegistered) VALUES (?, ?, ?, ?, ?)',
        [title, description, responsible, status, dateRegistered],
        function (err) {
            if (err) {
                console.error('Erro ao adicionar dificuldade:', err.message);
                return res.status(500).json({ message: 'Erro interno do servidor.' });
            }
            res.status(201).json({ message: 'Dificuldade adicionada com sucesso!', difficultyId: this.lastID });
        }
    );
});

// Atualizar uma dificuldade (por ID)
app.put('/api/difficulties/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { title, description, responsible, status } = req.body;

    // Autorização: Apenas ADM ou o responsável pela dificuldade pode alterar
    db.get('SELECT responsible FROM difficulties WHERE id = ?', [id], (err, difficulty) => {
        if (err) return res.status(500).json({ message: 'Erro interno ao buscar dificuldade.' });
        if (!difficulty) return res.status(404).json({ message: 'Dificuldade não encontrada.' });

        const responsibleUsername = difficulty.responsible.split(' ')[0]; // Pega o nome de usuário puro
        if (req.user.role !== 'ADM' && req.user.username !== responsibleUsername) {
            return res.status(403).json({ message: 'Você não tem permissão para editar esta dificuldade.' });
        }

        db.run(`UPDATE difficulties SET
            title = COALESCE(?, title),
            description = COALESCE(?, description),
            responsible = COALESCE(?, responsible),
            status = COALESCE(?, status)
            WHERE id = ?`,
            [title, description, responsible, status, id],
            function (err) {
                if (err) {
                    console.error('Erro ao atualizar dificuldade:', err.message);
                    return res.status(500).json({ message: 'Erro interno do servidor.' });
                }
                if (this.changes === 0) {
                    return res.status(404).json({ message: 'Dificuldade não encontrada ou sem alterações.' });
                }
                res.json({ message: 'Dificuldade atualizada com sucesso!' });
            }
        );
    });
});

// Deletar uma dificuldade (por ID)
app.delete('/api/difficulties/:id', authenticateToken, (req, res) => {
    const { id } = req.params;

    // Autorização: Apenas ADM ou o responsável pela dificuldade pode deletar
    db.get('SELECT responsible FROM difficulties WHERE id = ?', [id], (err, difficulty) => {
        if (err) return res.status(500).json({ message: 'Erro interno ao buscar dificuldade.' });
        if (!difficulty) return res.status(404).json({ message: 'Dificuldade não encontrada.' });

        const responsibleUsername = difficulty.responsible.split(' ')[0]; // Pega o nome de usuário puro
        if (req.user.role !== 'ADM' && req.user.username !== responsibleUsername) {
            return res.status(403).json({ message: 'Você não tem permissão para deletar esta dificuldade.' });
        }

        db.run('DELETE FROM difficulties WHERE id = ?', id, function (err) {
            if (err) {
                console.error('Erro ao deletar dificuldade:', err.message);
                return res.status(500).json({ message: 'Erro interno do servidor.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Dificuldade não encontrada.' });
            }
            res.json({ message: 'Dificuldade deletada com sucesso!' });
        });
    });
});


// --- Iniciar o Servidor ---
app.listen(PORT, () => {
    console.log(`Servidor back-end rodando em http://localhost:${PORT}`);
    console.log(`Banco de dados SQLite em './database.sqlite'`);
});

