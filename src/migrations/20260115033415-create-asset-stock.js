'use strict'
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('asset_stocks', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      no_doc: {
        type: Sequelize.STRING
      },
      tanggal: {
        type: Sequelize.DATE
      },
      no_asset: {
        type: Sequelize.STRING,
        unique: true
      },
      nama_asset: {
        type: Sequelize.STRING
      },
      area: {
        type: Sequelize.STRING
      },
      kode_plant: {
        type: Sequelize.STRING
      },
      status: {
        type: Sequelize.STRING
      },
      deskripsi: {
        type: Sequelize.STRING
      },
      merk: {
        type: Sequelize.STRING
      },
      satuan: {
        type: Sequelize.STRING
      },
      unit: {
        type: Sequelize.STRING
      },
      kondisi: {
        type: Sequelize.STRING
      },
      lokasi: {
        type: Sequelize.STRING
      },
      grouping: {
        type: Sequelize.STRING
      },
      keterangan: {
        type: Sequelize.STRING
      },
      status_fisik: {
        type: Sequelize.STRING
      },
      nilai_buku: {
        type: Sequelize.STRING
      },
      nilai_acquis: {
        type: Sequelize.STRING
      },
      accum_dep: {
        type: Sequelize.STRING
      },
      kategori: {
        type: Sequelize.ENUM('IT', 'NON IT')
      },
      cost_center: {
        type: Sequelize.STRING
      },
      profit_center: {
        type: Sequelize.STRING
      },
      no_io: {
        type: Sequelize.STRING
      },
      record_type: {
        type: Sequelize.STRING
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    })
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('asset_stocks')
  }
}
