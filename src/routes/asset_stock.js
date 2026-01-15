const route = require('express').Router()
const asset_stock = require('../controllers/asset_stock')

route.post('/add', asset_stock.addAsset)
route.get('/get', asset_stock.getAsset)
route.get('/detail/:id', asset_stock.getDetailAsset)
route.get('/all', asset_stock.getAssetAll)
route.patch('/update/:id', asset_stock.updateAsset)
route.delete('/delete/:id', asset_stock.deleteAsset)
route.post('/master', asset_stock.uploadMasterAsset)
route.get('/export', asset_stock.exportSqlAsset)
route.get('/sync', asset_stock.syncAsset)
route.delete('/duplikat', asset_stock.deleteDuplikat)
route.post('/delete/gudang', asset_stock.deleteAsetGudang)

module.exports = route
