'use strict'

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('ttds', 'status_view', {
      type: Sequelize.DataTypes.STRING(10)
    })
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('ttds', 'status_view', {})
  }
}
