const cron = require('node-cron')
const { syncAssetAll, test } = require('../services/all.service') // eslint-disable-line
const { syncOnBoarding, syncOffBoarding } = require('../controllers/edot')

// sync asset SAP
// cron.schedule('0 0 * * *', async () => {
//   try {
//     console.log('Cron asset sync start')
//     await syncAssetAll()
//     console.log('Cron asset sync done')
//   } catch (err) {
//     console.error('Cron asset sync error:', err.message)
//   }
// }, {
//   timezone: 'Asia/Jakarta'
// })

// sync on boarding
cron.schedule('10 0 * * *', async () => {
  try {
    console.log('Cron on boarding sync start')
    await syncOnBoarding()
    console.log('Cron on boarding sync done')
  } catch (err) {
    console.error('Cron on boarding sync error:', err.message)
  }
}, {
  timezone: 'Asia/Jakarta'
})

// sync off boarding
cron.schedule('20 0 * * *', async () => {
  try {
    console.log('Cron off boarding sync start')
    await syncOffBoarding()
    console.log('Cron off boarding sync done')
  } catch (err) {
    console.error('Cron off boarding sync error:', err.message)
  }
}, {
  timezone: 'Asia/Jakarta'
})

// cron.schedule('47 8,15 * * 1-5', async () => {
//   await test()
// }, {
//   scheduled: true,
//   timezone: 'Asia/Jakarta'
// })
