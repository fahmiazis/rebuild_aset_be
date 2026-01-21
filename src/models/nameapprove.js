'use strict'
const {
  Model
} = require('sequelize')
module.exports = (sequelize, DataTypes) => {
  class nameApprove extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate (models) {
      // define association here
    }
  };
  nameApprove.init({
    name: DataTypes.STRING,
    tipe: DataTypes.STRING,
    kode_plant: DataTypes.STRING,
    history: DataTypes.TEXT
  }, {
    sequelize,
    modelName: 'nameApprove'
  })
  return nameApprove
}
