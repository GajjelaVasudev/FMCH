const dotenv = require('dotenv')
const express = require('express')
const cookieParser = require('cookie-parser')

dotenv.config()
const app = express()

app.use(express.json())
app.use(cookieParser())

app.use('/api/auth', require('./routes/auth.routes'))
app.use('/api/mothers', require('./routes/mothers.routes'))
app.use('/api/questions', require('./routes/questions.routes'))
app.use('/api/admin', require('./routes/admin.routes'))

app.use((err, req, res, next) => {
    if (err.name === 'MulterError') {
        return res.status(400).json({ message: err.message });
    }

    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ message: 'Invalid JSON payload' });
    }

    const statusCode = err.statusCode || err.status || 500;
    const isProduction = process.env.NODE_ENV === 'production';

    const response = {
        message: statusCode >= 500 && isProduction
            ? 'Internal server error'
            : (err.message || 'Internal server error')
    };

    if (!isProduction) {
        response.stack = err.stack;
    }

    return res.status(statusCode).json(response);
});

module.exports = app;