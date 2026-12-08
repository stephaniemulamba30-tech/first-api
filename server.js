const bcrypt = require('bcryptjs');
const express = require('express');
// const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql');

const db = require('./config/db');

// Load environment variables from .env file
dotenv.config();
const app = express();
// Mysql connection configuration is already set up in config/db.js, so we can use the exported db object directly in server.js.

const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'mydatabase',
});

// app.use(cors());

// Comment: Middleware to parse incoming JSON requests
app.use(express.json());

// Run the server on port 3000
const PORT = process.env.PORT || 3000;

// Route to handle GET requests to the root URL
app.get('/', (req, res) => {
    res.send('Hello, World!');
});


app.get('/api/data', (req, res) => {
    const data = {
        message: 'This is some sample data from the API.',
        timestamp: new Date().toISOString(),
    };
    res.json(data);
});

app.get('/api/users', (req, res) => {
    connection.query('SELECT * FROM utilisateurs', (err, results) => {
        if (err) {
            console.error('Error fetching users:', err);
            res.status(500).json({ error: 'Internal Server Error' });
            return;
        }
        res.json({ data: results, status: 200, message: 'Users fetched successfully' });
    });
});

// Route to get one user by ID
app.get('/api/users/:id', (req, res) => {
    const userId = req.params.id;
    connection.query('SELECT * FROM utilisateurs WHERE id = ?', [userId], (err, results) => {
        if (err) {
            console.error('Error fetching user:', err);
            res.status(500).json({ error: 'Internal Server Error' });
            return;
        }
        if (results.length === 0) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ data: results[0], status: 200, message: 'User fetched successfully' });
    });
});

app.post('/api/users', (request, response) => {
    const { nom, email, photo, mot_de_passe, role } = request.body;

    if (!nom || !email || !mot_de_passe || !role) {
        response.status(400).json({ error: 'Missing required fields' });
        return;
    }
    // To remove empty spaces to the name
    const trimmedNom = nom.trim();

    if (trimmedNom.length === 0) {
        response.status(400).json({ error: 'Name cannot be empty' });
        return;
    }

    if (trimmedNom.length < 3) {
        response.status(400).json({ error: 'Name must be at least 3 characters long' });
        return;
    }

    // Hash the password before storing it in the database
    const saltRounds = 10;
    const salt = bcrypt.genSaltSync(saltRounds);
    const hashedPassword = bcrypt.hashSync(mot_de_passe, salt);

    // Check if the email is valid using a simple regex pattern
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        response.status(400).json({ error: 'Invalid email format' });
        return;
    }


    // To check if the email already exists in the database
    connection.query('SELECT * FROM utilisateurs WHERE email = ?', [email], (err, results) => {
        if (err) {
            console.error('Error checking email existence:', err);
            response.status(500).json({ error: 'Internal Server Error' });
            return;
        }
        if (results.length > 0) {
            response.status(400).json({ error: 'Email already exists' });
            return;
        }
    });

    connection.query('INSERT INTO utilisateurs (nom, email, photo, mot_de_passe, role) VALUES (?, ?, ?, ?, ?)', [trimmedNom, email, photo, hashedPassword, role], (err, results) => {
        if (err) {
            console.error('Error inserting user:', err);
            response.status(500).json({ error: 'Internal Server Error' });
            return;
        }
        response.status(201).json({ data: request.body, status: 201, message: 'User created successfully' });
    });
});

app.listen(PORT, () => {
    connection.connect((err) => {
        if (err) {
            console.error('Error connecting to the database:', err);
            return;
        }
        console.log('Connected to the MySQL database.');
        console.log(`Server is running on port http://localhost:${PORT}`);
    });
});