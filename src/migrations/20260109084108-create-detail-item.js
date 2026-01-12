'use strict'
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('detail_items', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      pengadaan_id: {
        type: Sequelize.INTEGER
      },
      no_transaksi: {
        type: Sequelize.STRING(100)
      },
      cost_center: {
        type: Sequelize.STRING(100)
      },
      nik: {
        type: Sequelize.STRING(50)
      },
      qty: {
        type: Sequelize.INTEGER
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
    await queryInterface.dropTable('detail_items')
  }
}
