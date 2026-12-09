const express = require('express')
const { Op } = require('sequelize')
const router = express.Router()
const { Product, Category, Order } = require('../models')

const getDiscountedProducts = async () => {
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const orders = await Order.findAll({
    attributes: ['productId'],
    where: {
      status: {
        [Op.ne]: 'cancelled'
      },
      createdAt: {
        [Op.gte]: monthAgo
      }
    }
  })
  return orders.map(order => order.productId)
}

const addDiscount = (product, orderedProducts) => {
  const data = product.toJSON()
  const hasRecentOrders = orderedProducts.includes(data.id)
  const discountPercent = hasRecentOrders ? 0 : 25
  const finalPrice = Number((Number(data.price) * (1 - discountPercent / 100)).toFixed(2))
  return {...data, discountPercent, finalPrice}
}

router.get('/', async (req, res) => {
  try {
    const { search, categoryId, sort } = req.query
    const where = {}
    if (search) {
      where[Op.or] = [
        {
          name: {
            [Op.iLike]: `%${search}%`
          }
        },
        {
          description: {
            [Op.iLike]: `%${search}%`
          }
        }
      ]
    }
    if (categoryId) {
      where.categoryId = categoryId
    }

    let order = [['id', 'ASC']]

    if (sort === 'price_asc') {
      order = [['price', 'ASC']]
    } else if (sort === 'price_desc') {
      order = [['price', 'DESC']]
    }

    const products = await Product.findAll({
      where,
      include: [{model: Category}],
      order
    })

    const orderedProducts = await getDiscountedProducts()
    const result = products.map(product => addDiscount(product, orderedProducts))
    res.json(result)
  } 
  catch (error) {
    res.status(500).json({message: 'Ошибка получения товаров', error: error.message})
  }
})

router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [Category]
    })

    if (!product) {
      return res.status(404).json({message: 'Товар не найден'})
    }

    const orderedProducts = await getDiscountedProducts()

    res.json(addDiscount(product, orderedProducts))
  } 
  catch (error) {
    res.status(500).json({message: 'Ошибка получения товара', error: error.message})
  }
})

module.exports = router