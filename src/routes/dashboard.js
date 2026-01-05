const route = require('express').Router()
const dashboard = require('../controllers/dashboard')

route.get('/get', dashboard.getDashboard)
route.get('/get-six', dashboard.getSixDashboard)

module.exports = route
