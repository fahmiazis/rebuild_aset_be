const route = require('express').Router()
const user = require('../controllers/user')

route.post('/add', user.addUser)
route.get('/get', user.getUser)
route.patch('/update/:id', user.updateUser)
route.patch('/delete', user.deleteUser)
route.get('/detail/:id', user.getDetailUser)
route.post('/master', user.uploadMasterUser)
route.get('/export', user.exportSqlUser)
route.get('/auto', user.createUserAuto)
route.patch('/password', user.changePassword)
route.patch('/reset/:id', user.resetPassword)
route.patch('/passall', user.updatePassword)
route.patch('/chplant', user.choosePlant)
route.patch('/data/:id', user.getLogin)
route.patch('/token/:id', user.getToken)

// role
route.post('/role/add', user.createRole)
route.get('/role/get', user.getRole)
route.get('/role/detail/:id', user.getDetailRole)
route.patch('/role/update/:id', user.updateRole)
route.get('/role/menu-get/:id', user.getRoleMenu)
route.patch('/role/menu-update/:id', user.updateRoleMenu)

// fcm token
route.post('/update-fcm-token', user.updateFcmToken)

module.exports = route
