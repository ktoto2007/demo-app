const express = require('express')
const cors = require('cors')
const { sequelize } = require('./models')
const authRouter = require('./routes/auth')
const categoriesRouter = require('./routes/categories')
const productsRouter = require('./routes/products')
const ordersRouter = require('./routes/orders')

const app = express()

app.use(cors())
app.use(express.json())
app.use('/api/auth', authRouter)
app.use('/api/categories', categoriesRouter)
app.use('/api/products', productsRouter)
app.use('/api/orders', ordersRouter)

const PORT = process.env.PORT || 5000

const start = async () => {
  try {
    await sequelize.authenticate()
    console.log('Подключение к PostgreSQL успешно!')
    app.listen(PORT, () => {
      console.log(`Сервер запущен: http://localhost:${PORT}`)
    })
  } 
  catch (error) {
    console.error('Ошибка запуска сервера:', error)
  }
}

start()