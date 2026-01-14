'use strict'
const {
  Model
} = require('sequelize')
module.exports = (sequelize, DataTypes) => {
  class detail_item extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate (models) {
      // define association here
    }
  };
  detail_item.init({
    pengadaan_id: DataTypes.INTEGER,
    no_transaksi: DataTypes.STRING,
    cost_center: DataTypes.STRING,
    nik: DataTypes.STRING,
    qty: DataTypes.INTEGER,
    no_io: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'detail_item'
  })
  return detail_item
}
