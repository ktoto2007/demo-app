const express = require('express')
const { Op } = require('sequelize')
const router = express.Router()
const { sequelize, User, Product, Order } = require('../models')

router.use(async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id']

    if (!userId) {
      return res.status(401).json({message: 'Не указан x-user-id'})
    }

    const user = await User.findByPk(userId)

    if (!user) {
      return res.status(401).json({message: 'Пользователь не найден'})
    }

    req.user = user
    next()

  } catch (error) {
    res.status(500).json({message: 'Ошибка проверки пользователя', error: error.message})
  }
})

router.get('/', async (req, res) => {
  try {
    const where = {}

    if (req.user.role === 'client') {
      where.userId = req.user.id
    }

    const orders = await Order.findAll({
      where,
      include: [
        {model: Product},
        {
          model: User,
          attributes: ['id', 'login', 'fullName', 'role']
        }
      ],
      order: [['createdAt', 'DESC']]
    })

    res.json(orders)
  } 
  catch (error) {
    res.status(500).json({message: 'Ошибка получения заказов',error: error.message})
  }
})

router.post('/', async (req, res) => {
  try {
    const { productId, quantity } = req.body

    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) < 1 ||
      !Number.isInteger(Number(productId)) ||
      Number(productId) < 1
    ) {
      return res.status(400).json({message: 'Некорректное количество или ID товара'})
    }

    const order = await sequelize.transaction(async transaction => {
      const product = await Product.findByPk(productId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      })

      if (!product) {
        const error = new Error('Товар не найден')
        error.status = 404
        throw error
      }

      if (product.stock < Number(quantity)) {
        const error = new Error('Недостаточно товара на складе')
        error.status = 400
        throw error
      }

      const monthAgo = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000
      )

      const recentOrder = await Order.findOne({
        where: {
          productId: product.id,
          status: {
            [Op.ne]: 'cancelled'
          },
          createdAt: {
            [Op.gte]: monthAgo
          }
        },
        transaction
      })

      const discountPercent = recentOrder ? 0 : 25
      const finalPrice = Number(
        (Number(product.price) * (1 - discountPercent / 100)).toFixed(2)
      )
      const totalPrice = Number(
        (finalPrice * Number(quantity)).toFixed(2)
      )
      product.stock -= Number(quantity)
      await product.save({ transaction })
      const newOrder = await Order.create({
        userId: req.user.id,
        productId: product.id,
        quantity: Number(quantity),
        totalPrice,
        status: 'new'
      }, { transaction })
      return newOrder
    })

    res.status(201).json(order)
  } 
  catch (error) {
    res.status(error.status || 500).json({message: error.message})
  }
})

router.patch('/:id', async (req, res) => {
  try {
    const { status } = req.body
    const allowedStatuses = ['new', 'completed', 'cancelled']
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Некорректный статус заказа'
      })
    }
    const updatedOrder = await sequelize.transaction(async transaction => {
      const order = await Order.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      })

      if (!order) {
        const error = new Error('Заказ не найден')
        error.status = 404
        throw error
      }
      
      if (order.status === 'cancelled') {
        const error = new Error('Заказ уже отменён')
        error.status = 400
        throw error
      }

      if (status === 'cancelled') {
        const product = await Product.findByPk(order.productId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        })
        if (!product) {
          const error = new Error('Товар не найден')
          error.status = 404
          throw error
        }
        product.stock += order.quantity
        await product.save({ transaction })
      }
      order.status = status
      await order.save({ transaction })
      return order
    })

    res.json(updatedOrder)
  } 
  catch (error) {
    res.status(error.status || 500).json({message: error.message})
  }
})

router.delete('/:id', async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Недостаточно прав для удаления заказа'
      })
    }
    const order = await Order.findByPk(req.params.id)
    if (!order) {
      return res.status(404).json({
        message: 'Заказ не найден'
      })
    }
    await order.destroy()

    res.json({message: 'Заказ успешно удалён'})
  } catch (error) {
    res.status(500).json({message: 'Ошибка удаления заказа', error: error.message})
  }
})

module.exports = router