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

module.exports = app;