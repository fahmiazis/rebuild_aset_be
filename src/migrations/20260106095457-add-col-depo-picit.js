'use strict'

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('depos', 'pic_it', {
      type: Sequelize.DataTypes.STRING(100)
    })
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('depos', 'pic_it', {})
  }
}
