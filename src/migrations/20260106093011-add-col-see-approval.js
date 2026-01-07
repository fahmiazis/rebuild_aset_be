'use strict'

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('approves', 'status_view', {
      type: Sequelize.DataTypes.STRING(10)
    })
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('approves', 'status_view', {})
  }
}
