'use strict'

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('pengadaans', 'type_ajuan', {
      type: Sequelize.DataTypes.STRING(20)
    })
    await queryInterface.addColumn('pengadaans', 'cost_center', {
      type: Sequelize.DataTypes.TEXT
    })
    await queryInterface.addColumn('pengadaans', 'nik', {
      type: Sequelize.DataTypes.TEXT
    })
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('pengadaans', 'type_ajuan', {})
    await queryInterface.removeColumn('pengadaans', 'cost_center', {})
    await queryInterface.removeColumn('pengadaans', 'nik', {})
  }
}
