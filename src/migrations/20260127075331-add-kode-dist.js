'use strict'

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('depos', 'kode_dist', {
      type: Sequelize.DataTypes.STRING(50)
    })
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('depos', 'kode_dist', {})
  }
}
