'use strict'
const {
  Model
} = require('sequelize')
module.exports = (sequelize, DataTypes) => {
  class asset_stock extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate (models) {
      asset_stock.hasMany(models.path, {
        foreignKey: 'no_asset',
        as: 'pict',
        sourceKey: 'no_asset'
      })
    }
  };
  asset_stock.init({
    no_doc: DataTypes.STRING,
    tanggal: DataTypes.DATE,
    no_asset: DataTypes.STRING,
    nama_asset: DataTypes.STRING,
    area: DataTypes.STRING,
    kode_plant: DataTypes.STRING,
    status: DataTypes.STRING,
    deskripsi: DataTypes.STRING,
    merk: DataTypes.STRING,
    satuan: DataTypes.STRING,
    unit: DataTypes.STRING,
    kondisi: DataTypes.STRING,
    lokasi: DataTypes.STRING,
    grouping: DataTypes.STRING,
    keterangan: DataTypes.STRING,
    status_fisik: DataTypes.STRING,
    nilai_buku: DataTypes.STRING,
    nilai_acquis: DataTypes.STRING,
    accum_dep: DataTypes.STRING,
    kategori: DataTypes.ENUM('IT', 'NON IT'),
    cost_center: DataTypes.STRING,
    profit_center: DataTypes.STRING,
    no_io: DataTypes.STRING,
    record_type: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'asset_stock'
  })
  return asset_stock
}
