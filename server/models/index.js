const sequelize = require('../config/database')
const Category = require('./Category')
const User = require('./User')
const Product = require('./Product')
const Order = require('./Order')

Category.hasMany(Product, { foreignKey: 'categoryId' })
Product.belongsTo(Category, { foreignKey: 'categoryId' })

User.hasMany(Order, { foreignKey: 'userId' })
Order.belongsTo(User, { foreignKey: 'userId' })

Product.hasMany(Order, { foreignKey: 'productId' })
Order.belongsTo(Product, { foreignKey: 'productId' })

module.exports = {sequelize, Category, User, Product, Order}