const { asset, assettemp, depo } = require('../models')
const response = require('../helpers/response')
const moment = require('moment')
const axios = require('axios')
const SAP_PROD_URL = 'http://prdhana.nabatigroup.com:8000'
const SAP_PROD_CLIENT = 300

module.exports = {
  syncAssetAll: async (req, res) => {
    try {
      req.setTimeout(1000 * 60 * 60)
      const timeSync1 = moment().format('L').split('/')
      const time = timeSync1

      const body = {
        asset: [],
        asset_class: [],
        company: 'PP01',
        year: `${time[2]}`,
        period: `${time[0]}`
      }
      const listAsset = await asset.findAll({
        where: {
          record_type: 'WEB'
        }
      })
      // const listAsset = ['004200000200']
      // const findApi = await axios.get(`${SAP_PROD_URL}/sap/bc/zast/?sap-client=${SAP_PROD_CLIENT}&pgmna=zfir0090&p_bukrs=pp01&p_gjahr=${time[2]}&p_monat=${time[0]}`,
      //   { timeout: (1000 * 60 * 10) })
      const findApi = await axios({
        method: 'get',
        url: `${SAP_PROD_URL}/sap/bc/zapclaim?sap-client=${SAP_PROD_CLIENT}&q=asset`,
        headers: {
          'Content-Type': 'application/json',
                'Cookie': `sap-usercontext=sap-client=${SAP_PROD_CLIENT}` // eslint-disable-line
        },
        data: body,
        timeout: 1000 * 60 * 5
      })
      // const findApi = await axios.get(`${SAP_PROD_URL}/sap/bc/zapclaim?sap-client=${SAP_PROD_CLIENT}&q=asset`,
      // { timeout: (1000 * 60 * 10) })

      const data = findApi.data

      if (!data || data.length === 0) {
        return response(res, 'failed sync asset, no data', {}, 404, false)
      }

      const findDepo = await depo.findAll()
      if (findDepo.length === 0) {
        return response(res, 'failed sync asset, no depo data', {}, 404, false)
      }

      // FIX: Ambil SEMUA field dari existing assets, bukan cuma no_asset & status
      const allAssets = await asset.findAll()
      const existingAssetMap = new Map(allAssets.map(a => [a.no_asset, a]))

      // ambil data dari assettemp
      const assetTempData = await assettemp.findAll({ attributes: ['no_asset'] })
      const tempAssets = new Set(assetTempData.map(i => i.no_asset))

      // simpan semua asset dari API ke Set juga
      // const apiAssets = new Set(data.map(item => item.anln1))

      // HELPER FUNCTION: biar gak nulis panjang-panjang
      const mapApiDataToAsset = (apiItem, depoData, existingAsset = null) => {
        const send = {
          no_asset: apiItem.anln1,
          no_doc: 0,
          tanggal: apiItem.aktiv || '',
          nama_asset: apiItem.txt50 || '',
          nilai_acquis: apiItem.kansw ? apiItem.kansw.toString().split('.')[0] : 0,
          accum_dep: apiItem.knafa ? apiItem.knafa.toString().split('.')[0] : 0,
          nilai_buku: apiItem.nafap ? apiItem.nafap.toString().split('.')[0] : 0,
          kode_plant: depoData ? depoData.kode_plant : '',
          cost_center: apiItem.kostl,
          area: depoData ? depoData.place_asset : '',
          unit: 1,
          no_io: apiItem.eaufn
        }

        // handle status
        if ((apiItem.deakt !== undefined && apiItem.deakt !== null && apiItem.deakt !== '0000-00-00') || listAsset.find(item => item.no_asset === apiItem.anln1)) {
          send.status = '0'
        } else if (listAsset.find(item => item.no_asset === apiItem.anln1)) {
          send.record_type = 'WEB'
        } else if (listAsset.find(item => item.no_asset !== apiItem.anln1)) {
          send.record_type = 'SAP'
        } else if (existingAsset && existingAsset.status === '100') {
          send.status = null
        } else if (existingAsset && existingAsset.status !== undefined) {
          send.status = existingAsset.status
        }
        return send
      }

      const bulkData = allAssets.map(existing => {
        const no_asset = existing.no_asset
        const apiItem = data.find(item => item.anln1 === no_asset)
        const depoData = apiItem ? findDepo.find(d => d.cost_center === apiItem.kostl) : null

        // kalau asset ada di API, update dari data API
        if (apiItem) {
          return mapApiDataToAsset(apiItem, depoData, existing)
        }

        // FIX: kalau tidak ada di API
        // cek apakah ada di assettemp
        if (!tempAssets.has(no_asset)) {
          // tidak ada di API dan tidak ada di assettemp → cuma update status jadi '0'
          // TAPI TETEP PAKE DATA LAMA untuk field lainnya!
          return {
            no_asset: existing.no_asset,
            no_doc: existing.no_doc,
            tanggal: existing.tanggal,
            nama_asset: existing.nama_asset,
            nilai_acquis: existing.nilai_acquis,
            accum_dep: existing.accum_dep,
            nilai_buku: existing.nilai_buku,
            kode_plant: existing.kode_plant,
            cost_center: existing.cost_center,
            area: existing.area,
            unit: existing.unit,
            no_io: existing.no_io,
            status: '0' // ← cuma ini aja yang berubah
          }
        }

        // kalau ada di assettemp tapi tidak di API → tetep pake data lama semua
        return {
          no_asset: existing.no_asset,
          no_doc: existing.no_doc,
          tanggal: existing.tanggal,
          nama_asset: existing.nama_asset,
          nilai_acquis: existing.nilai_acquis,
          accum_dep: existing.accum_dep,
          nilai_buku: existing.nilai_buku,
          kode_plant: existing.kode_plant,
          cost_center: existing.cost_center,
          area: existing.area,
          unit: existing.unit,
          no_io: existing.no_io,
          status: existing.status
        }
      })

      // untuk memastikan ada juga aset baru dari API yg belum ada di asset (insert baru)
      const newApiAssets = data.filter(item => {
        const no_asset = item.anln1
        return !existingAssetMap.has(no_asset)
      }).map(item => {
        const depoData = findDepo.find(d => d.cost_center === item.kostl)
        return mapApiDataToAsset(item, depoData)
      })

      // gabungkan keduanya (update existing + insert baru)
      const finalBulk = [...bulkData, ...newApiAssets]

      await asset.bulkCreate(finalBulk, {
        updateOnDuplicate: [
          'no_doc', 'tanggal', 'nama_asset', 'nilai_acquis',
          'accum_dep', 'nilai_buku', 'kode_plant',
          'cost_center', 'area', 'unit', 'no_io', 'status'
        ]
      })

      // cek GR logic - SAMA KAYAK type === 'no': kalau gak dapat data, skip aja
      const findGr = await asset.findAll({ where: { status: '100' } })
      const cekGr = []

      for (let x = 0; x < findGr.length; x++) {
        try {
          // const findApi = await axios.get(
          //   `${SAP_PROD_URL}/sap/bc/zast/?sap-client=${SAP_PROD_CLIENT}&pgmna=zfir0090&p_anln1=${findGr[x].no_asset}&p_bukrs=pp01&p_gjahr=${time[2]}&p_monat=${time[0]}`,
          //   { timeout: (1000 * 60 * 10) }
          // )
          const cekApi = data.find(item => item.anln1 === findGr[x].no_asset)

          const findApi = {
            data: cekApi !== undefined ? [cekApi] : []
          }

          // SAMA KAYAK type === 'no': kalau API return data, baru update
          // if (findApi.status === 200 && findApi.data.length > 0) {
          if (findApi.data.length > 0) {
            const apiData = findApi.data[0]
            const depoData = findDepo.find(d => d.cost_center === apiData.kostl)

            const updateData = mapApiDataToAsset(apiData, depoData, findGr[x])
            delete updateData.no_asset // gak usah update no_asset

            await asset.update(updateData, { where: { id: findGr[x].id } })
            cekGr.push({ id: findGr[x].id, no_asset: findGr[x].no_asset, updated: true })
          }
          // Kalau gak dapat data (else) → SKIP, gak update apa-apa
        } catch (err) {
          console.error(`Error checking GR asset ${findGr[x].no_asset}:`, err.message)
          // Kalau error juga di-skip, gak update apa-apa
        }
      }

      return response(res, 'success sync asset', {
        updatedGr: cekGr,
        totalProcessed: finalBulk.length,
        totalGrChecked: findGr.length
      })
    } catch (error) {
      console.error('Error sync asset:', error)
      return response(res, error.message, {}, 500, false)
    }
  },
  test: async (req, res) => {
    try {
      const findGr = await asset.findAll({ where: { status: '100' } })
      console.log(findGr)
      return response('success get and running cron king', { findGr })
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  }
}
