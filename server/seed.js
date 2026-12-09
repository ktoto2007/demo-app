const {sequelize, Category, User, Product, Order} = require('./models')
const mockData = require('../src/data/mockData.json').variantB

const seed = async () => {
  try {
    await sequelize.authenticate()
    await sequelize.sync({ force: true })

    await Category.bulkCreate(
      mockData.categories.map(category => ({
        id: category.id,
        name: category.name
      }))
    )

    await User.bulkCreate(
      mockData.users.map(user => ({
        id: user.id,
        login: user.login,
        fullName: user.full_name,
        role: user.role_code
      }))
    )

    await Product.bulkCreate(
      mockData.products.map(product => ({
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.base_price,
        stock: product.variants.reduce(
          (sum, variant) => sum + variant.quantity,
          0
        ),
        image: product.image || null,
        manufacturerName: product.manufacturer_name,
        composition: product.composition,
        categoryId: product.category_id
      }))
    )

    const orders = mockData.orders.flatMap(order =>
      order.items.map(item => ({
        userId: order.user_id,
        productId: item.product_id,
        quantity: item.quantity,
        totalPrice: item.unit_price * item.quantity,
        status: 'new',
        createdAt: new Date(order.order_date)
      }))
    )

    await Order.bulkCreate(orders)
    await sequelize.query(`SELECT setval(pg_get_serial_sequence('"Categories"', 'id'), COALESCE(MAX(id), 1)) FROM "Categories"`)
    await sequelize.query(`SELECT setval(pg_get_serial_sequence('"Users"', 'id'), COALESCE(MAX(id), 1)) FROM "Users"`)
    await sequelize.query(`SELECT setval(pg_get_serial_sequence('"Products"', 'id'), COALESCE(MAX(id), 1)) FROM "Products"`)
    await sequelize.query(`SELECT setval(pg_get_serial_sequence('"Orders"', 'id'), COALESCE(MAX(id), 1)) FROM "Orders"`)

    console.log('База данных успешно заполнена!')
  } 
  catch (error) {
    console.error('Ошибка заполнения базы:', error)
  } 
  finally {
    await sequelize.close()
  }
}

seed()