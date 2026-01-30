'use strict'

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('stocks', 'clear_flag', {
      type: Sequelize.DataTypes.STRING(50)
    })
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('stocks', 'clear_flag', {})
  }
}
