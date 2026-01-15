const { stock, asset, clossing, ttd, approve, role, user, path, depo, status_stock, docUser, document, reservoir, sequelize } = require('../models') // eslint-disable-line
const response = require('../helpers/response')
const { Op } = require('sequelize')
const moment = require('moment')
const joi = require('joi')
const { pagination, capitalize } = require('../helpers/pagination')
const multer = require('multer')
const uploadHelper = require('../helpers/upload')
const exclude = ['Bandung', 'P01H140020']
const uploadMaster = require('../helpers/uploadMaster')
const fs = require('fs')
const readXlsxFile = require('read-excel-file/node')
// const { APP_SAP, APP_CLIENT } = process.env
// const fs = require('fs')
// const { exiftool } = require('exiftool-vendored')
// const wrapMail = require('../helpers/wrapMail')
// const excel = require('exceljs')

// const emailAss = 'fahmi_aziz@pinusmerahabadi.co.id'
// const emailAss2 = 'fahmi_aziz@pinusmerahabadi.co.id'

module.exports = {
  submitStock: async (req, res) => {
    try {
      // const timeV1 = moment().startOf('month')
      // const timeV2 = moment().endOf('month').add(1, 'd')
      const kode = req.user.kode
      const id = req.user.id
      // const level = req.user.level
      const { asetPart } = req.body
      const partArea = asetPart === undefined || asetPart === 'undefined' || asetPart === null || asetPart === 'null' || asetPart === 'all' || asetPart.length === 4 ? 'all' : asetPart
      const findArea = await depo.findOne({
        where: {
          kode_plant: kode
        }
      })
      const findClose = await clossing.findAll({
        where: {
          jenis: 'stock'
        }
      })
      const detailUser = await user.findOne({
        where: {
          id: id
        }
      })
      const depoExclude = await depo.findAll({
        where: {
          [Op.or]: [
            {
              nama_area: {
                [Op.or]: exclude.map(val => ({
                  [Op.like]: `%${val}%`
                }))
              }
            },
            {
              place_asset: {
                [Op.or]: exclude.map(val => ({
                  [Op.like]: `%${val}%`
                }))
              }
            },
            {
              profit_center: {
                [Op.or]: exclude.map(val => ({
                  [Op.like]: `%${val}%`
                }))
              }
            }
          ]
        }
      })
      if (findClose.length > 0 && findArea) {
        // const time = moment().format('L').split('/')
        const start = findClose[0].start
        const end = findClose[0].end
        // if (parseInt(time[1]) > end && parseInt(time[1]) < start) {
        //   return response(res, 'Belum saatnya atau waktu telah terlewat untuk stock opname', {}, 404, false)
        // } else {
        // let awal = ''
        // let akhir = ''
        // if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
        //   const next = moment().subtract(1, 'month').format('L').split('/')
        //   akhir = `${time[2]}-${time[0]}-${findClose[0].end}`
        //   awal = `${next[2]}-${next[0]}-${findClose[0].start}`
        // } else {
        //   const next = moment().add(1, 'month').format('L').split('/')
        //   awal = `${time[2]}-${time[0]}-${findClose[0].start}`
        //   akhir = `${next[2]}-${next[0]}-${findClose[0].end}`
        // }
        const findStock = await stock.findOne({
          where: {
            [Op.and]: [
              { kode_plant: kode },
              { status_form: null }
              // ,
              // {
              //   tanggalStock: {
              //     [Op.lte]: akhir,
              //     [Op.gte]: awal
              //   }
              // }
            ]
          }
        })
        if (findStock && findStock.no_stock !== undefined && findStock.no_stock !== null && findStock.status_form === 1) {
          return response(res, 'Telah melakukan pengajuan untuk periode sekarang', {}, 400, false)
        } else {
          const result = await asset.findAll({
            where: {
              [Op.and]: [
                partArea === 'all' ? { cost_center: findArea.cost_center } : { cost_center: partArea },
                kode.length > 4 && depoExclude.find(x => x.cost_center === detailUser.kode_plant) === undefined
                  ? (
                    detailUser.status_it !== 'it'
                      ? {
                        [Op.or]: [
                          { kategori: { [Op.ne]: 'IT' } },
                          { kategori: { [Op.is]: null } }
                        ]
                      }
                      : { kategori: 'IT' })
                  : { [Op.not]: { id: null } },
                { [Op.not]: { satuan: null } },
                { [Op.not]: { unit: null } },
                { [Op.not]: { lokasi: null } },
                { [Op.not]: { grouping: null } },
                { [Op.not]: { kondisi: null } },
                { [Op.not]: { status_fisik: null } },
                { [Op.not]: { kategori: null } },
                {
                  [Op.or]: [
                    { status: '1' },
                    { status: '11' },
                    { status: null }
                  ]
                }
              ]
            }
          })
          if (result.length > 0) {
            const findAsset = await asset.findAll({
              where: {
                [Op.and]: [
                  partArea === 'all' ? { cost_center: findArea.cost_center } : { cost_center: partArea },
                  kode.length > 4 && depoExclude.find(x => x.cost_center === detailUser.kode_plant) === undefined
                    ? (
                      detailUser.status_it !== 'it'
                        ? {
                          [Op.or]: [
                            { kategori: { [Op.ne]: 'IT' } },
                            { kategori: { [Op.is]: null } }
                          ]
                        }
                        : { kategori: 'IT' })
                    : { [Op.not]: { id: null } }
                ],
                [Op.or]: [
                  { status: '1' },
                  { status: '11' },
                  { status: null }
                ]
              }
            })
            if (result.length === findAsset.length) {
              const findPict = await asset.findAll({
                where: {
                  [Op.and]: [
                    partArea === 'all' ? { cost_center: findArea.cost_center } : { cost_center: partArea },
                    kode.length > 4 && depoExclude.find(x => x.cost_center === detailUser.kode_plant) === undefined
                      ? (
                        detailUser.status_it !== 'it'
                          ? {
                            [Op.or]: [
                              { kategori: { [Op.ne]: 'IT' } },
                              { kategori: { [Op.is]: null } }
                            ]
                          }
                          : { kategori: 'IT' })
                      : { [Op.not]: { id: null } }
                  ],
                  [Op.or]: [
                    { status: '1' },
                    { status: '11' },
                    { status: null }
                  ]
                },
                include: [
                  {
                    model: path,
                    as: 'pict'
                  }
                ]
              })
              if (findPict.length > 0) {
                const cekImage = []
                const failImage = []
                for (let i = 0; i < findPict.length; i++) {
                  const image = findPict[i].pict
                  if (image.length > 0) {
                    const timeIm = moment(image[image.length - 1].createdAt).format('L').split('/')
                    if (parseInt(timeIm[1]) > end && parseInt(timeIm[1]) < start) {
                      failImage.push(findPict[i])
                    } else {
                      cekImage.push(1)
                    }
                  } else {
                    failImage.push(findPict[i])
                  }
                }
                if (cekImage.length === findPict.length) {
                  const findNo = await reservoir.findAll({
                    where: {
                      transaksi: 'stock opname',
                      tipe: 'area'
                      // ,
                      // createdAt: {
                      //   [Op.gte]: timeV1,
                      //   [Op.lt]: timeV2
                      // }
                    },
                    order: [['id', 'DESC']],
                    limit: 50
                  })
                  const cekNo = []
                  if (findNo.length > 0) {
                    for (let i = 0; i < findNo.length; i++) {
                      const no = findNo[i].no_transaksi.split('/')
                      cekNo.push(parseInt(no[0]))
                    }
                  } else {
                    cekNo.push(0)
                  }
                  const noStock = Math.max(...cekNo) + 1
                  const change = noStock.toString().split('')
                  const notrans = change.length === 2 ? '00' + noStock : change.length === 1 ? '000' + noStock : change.length === 3 ? '0' + noStock : noStock
                  const month = parseInt(moment().format('MM'))
                  const year = moment().format('YYYY')
                  let rome = ''
                  if (month === 1) {
                    rome = 'I'
                  } else if (month === 2) {
                    rome = 'II'
                  } else if (month === 3) {
                    rome = 'III'
                  } else if (month === 4) {
                    rome = 'IV'
                  } else if (month === 5) {
                    rome = 'V'
                  } else if (month === 6) {
                    rome = 'VI'
                  } else if (month === 7) {
                    rome = 'VII'
                  } else if (month === 8) {
                    rome = 'VIII'
                  } else if (month === 9) {
                    rome = 'IX'
                  } else if (month === 10) {
                    rome = 'X'
                  } else if (month === 11) {
                    rome = 'XI'
                  } else if (month === 12) {
                    rome = 'XII'
                  }
                    const tempData = findStock && findStock.no_stock !== undefined && findStock.no_stock !== null && findStock // eslint-disable-line
                  const cekData = tempData ? 'ya' : 'no'
                  const noTrans = `${notrans}/${kode}/${findArea.nama_area}/${rome}/${year}-OPNM`
                  const hasil = []
                  for (let i = 0; i < result.length; i++) {
                    const data = {
                      kode_plant: kode,
                      area: `${findArea.nama_area}`,
                      deskripsi: result[i].nama_asset,
                      no_asset: result[i].no_asset,
                      merk: result[i].merk,
                      satuan: result[i].satuan,
                      unit: result[i].unit,
                      kondisi: result[i].kondisi,
                      lokasi: result[i].lokasi,
                      grouping: result[i].grouping,
                      keterangan: result[i].keterangan,
                      status_fisik: result[i].status_fisik
                    }
                    if (findStock && findStock.no_stock !== undefined && findStock.no_stock !== null) {
                      hasil.push('1')
                    } else {
                      const send = await stock.create(data)
                      if (send) {
                        hasil.push('1')
                      }
                    }
                  }
                  if (hasil.length === result.length) {
                    const findAllStock = await stock.findAll({
                      where: {
                        [Op.and]: [
                          { kode_plant: kode },
                          { status_form: null }
                        ]
                      }
                    })
                    if (findAllStock) {
                      const cek = []
                      for (let i = 0; i < findAllStock.length; i++) {
                        const data = {
                          no_stock: noTrans
                        }
                        const result = await stock.findByPk(findAllStock[i].id)
                        if (result) {
                          await result.update(data)
                          cek.push('1')
                        }
                      }
                      if (cek.length > 0) {
                        const findDepo = await depo.findOne({
                          where: {
                            kode_plant: kode
                          }
                        })
                        if (findDepo) {
                          console.log(cekData)
                          if (cekData === 'ya') {
                            const findReser = await reservoir.findOne({
                              where: {
                                no_transaksi: tempData.no_stock
                              }
                            })
                            const findNewReser = await reservoir.findOne({
                              where: {
                                no_transaksi: noTrans
                              }
                            })
                            const upDataReser = {
                              status: 'expired'
                            }
                            const creDataReser = {
                              no_transaksi: noTrans,
                              kode_plant: kode,
                              transaksi: 'stock opname',
                              tipe: 'area',
                              status: 'delayed'
                            }
                            if (findReser && !findNewReser) {
                              await findReser.update(upDataReser)
                              await reservoir.create(creDataReser)
                              return response(res, 'success submit cart', { noStock: noTrans })
                            } else {
                              return response(res, 'success submit cart', { noStock: noTrans })
                            }
                          } else {
                            const findNewReser = await reservoir.findOne({
                              where: {
                                no_transaksi: noTrans
                              }
                            })
                            if (findNewReser) {
                              return response(res, 'success submit cart', { noStock: noTrans })
                            } else {
                              const creDataReser = {
                                no_transaksi: noTrans,
                                kode_plant: kode,
                                transaksi: 'stock opname',
                                tipe: 'area',
                                status: 'delayed'
                              }
                              await reservoir.create(creDataReser)
                              return response(res, 'success submit cart', { noStock: noTrans })
                            }
                          }
                        } else {
                          return response(res, 'success submit stock opname')
                        }
                      } else {
                        return response(res, 'failed submit stock opname1', {}, 400, false)
                      }
                    } else {
                      return response(res, 'failed submit stock opname2', {}, 400, false)
                    }
                  } else {
                    return response(res, 'failed submit stock opname3', {}, 400, false)
                  }
                } else {
                  return response(res, 'upload gambar asset terbaru terlebih dahulu', { img: cekImage.length, asset: findPict.length, dataPict: findPict, failPict: failImage }, 400, false)
                }
              } else {
                return response(res, 'upload gambar asset terbaru terlebih dahulu', {}, 400, false)
              }
            } else {
              return response(res, 'Pastikan lokasi, kategori, status fisik, kondisi, dan status asset telah terisi', { result: result, findaset: findAsset, partArea, detailUser }, 400, false)
            }
          } else {
            return response(res, 'Pastikan lokasi, kategori, status fisik, kondisi, dan status asset telah terisi', { result: result.length, partArea, detailUser }, 400, false)
          }
        }
        // }
      } else {
        return response(res, 'Buat clossing untuk stock opname terlebih dahulu', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  submitStockFinal: async (req, res) => {
    try {
      const { no } = req.body
      const kode = req.user.kode
      // const cost = req.user.kode
      // const level = req.user.level
      const name = req.user.fullname
      const role = req.user.role
      const idUser = req.user.id
      const findArea = await depo.findOne({
        where: {
          kode_plant: kode
        }
      })
      // const findClosing = await clossing.findOne({
      //   where: {
      //     [Op.and]: [
      //       { type_clossing: 'periode' },
      //       []
      //     ]
      //   }
      // })
      // const findClosingAll = await clossing.findOne({
      //   where: {
      //     type_clossing: 'all'
      //   }
      // })
      // const finalClosing = findClosing ? findClosing : findClosingAll
      // const dateClosing =

      // const detailUser = await user.findOne({
      //   where: {
      //     id: id
      //   }
      // })
      if (findArea) {
        const findStock = await stock.findAll({
          where: {
            no_stock: no,
            status_form: null
          },
          include: [
            {
              model: path,
              as: 'pict'
            },
            {
              model: path,
              as: 'img'
            }
          ]
        })
        if (findStock) {
          const cekDoc = []
          const temp = []
          for (let i = 0; i < findStock.length; i++) {
            const item = findStock[i]
            const cekPict = item.pict !== undefined && item.pict.length !== 0
            const cekImg = item.img !== undefined && item.img.length !== 0
            const pict = item.pict.length !== 0 && item.pict[item.pict.length - 1].path
            const img = item.img.length !== 0 && item.img[item.img.length - 1].path
            const findDoc = await docUser.findAll({
              where: {
                [Op.and]: [
                  { no_stock: item.no_asset }
                ]
              },
              include: [
                {
                  model: stock,
                  as: 'stock'
                }
              ]
            })
            if (findDoc.length > 0 && findDoc.find(item => item.stock === null) !== undefined) {
              const validDoc = findDoc.filter(item => item.stock === null)
              for (let j = 0; j < validDoc.length; j++) {
                const data = {
                  status_form: 1,
                  history: `approved by ${role} (${name}) at ${moment().format('DD/MM/YYYY h:mm a')}`,
                  status_app: 1,
                  image: cekPict ? pict : cekImg ? img : null,
                  date_img: moment(),
                  id_doc: validDoc[j].id,
                  tanggalStock: moment(),
                  id_applicant: idUser
                }
                const findData = await stock.findByPk(findStock[i].id)
                if (findData) {
                  await findData.update(data)
                  temp.push(findData)
                  cekDoc.push(validDoc[j])
                }
              }
            } else {
              const data = {
                status_form: 1,
                history: `approved by ${role} (${name}) at ${moment().format('DD/MM/YYYY h:mm a')}`,
                status_app: 1,
                image: cekPict ? pict : cekImg ? img : null,
                date_img: moment(),
                tanggalStock: moment(),
                id_applicant: idUser
              }
              const findData = await stock.findByPk(findStock[i].id)
              if (findData) {
                await findData.update(data)
                temp.push(findData)
              }
            }
          }
          if (temp.length > 0) {
            const updateAsset = []
            for (let i = 0; i < findStock.length; i++) {
              const data = {
                status_fisik: null,
                keterangan: null,
                kondisi: null,
                grouping: null
              }
              const result = await asset.findOne({
                where: {
                  no_asset: findStock[i].no_asset
                }
              })
              if (result) {
                await result.update(data)
                updateAsset.push(result)
              }
            }
            const findNewReser = await reservoir.findOne({
              where: {
                no_transaksi: no
              }
            })
            if (findNewReser) {
              const upDataReser = {
                status: 'used',
                createdAt: moment()
              }
              await findNewReser.update(upDataReser)
              return response(res, 'success submit stock opname', { updateAsset, findNewReser, cekDoc })
            } else {
              return response(res, 'success submit stock opname', { cekDoc })
            }
          } else {
            return response(res, 'failed submit stock opname4', {}, 404, false)
          }
        } else {
          return response(res, 'failed submit stock opname5', {}, 404, false)
        }
      } else {
        return response(res, 'failed submit stock opname6', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getDocument: async (req, res) => {
    try {
      const no = req.params.no
      const id = req.params.id
      const results = await asset.findOne({
        where: {
          no_asset: no
        }
      })
      const cekId = id === undefined || id === '' || id === 'undefined' || id === null
      if (cekId) {
        if (results) {
          const findClose = await clossing.findAll({
            where: {
              jenis: 'stock'
            }
          })
          if (findClose.length > 0) {
            // const time = moment().format('L').split('/')
            // let start = ''
            // let end = ''
            // if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
            //   const next = moment().subtract(1, 'month').format('L').split('/')
            //   end = `${time[2]}-${time[0]}-${findClose[0].end}`
            //   start = `${next[2]}-${next[0]}-${findClose[0].start}`
            // } else {
            //   const next = moment().add(1, 'month').format('L').split('/')
            //   start = `${time[2]}-${time[0]}-${findClose[0].start}`
            //   end = `${next[2]}-${next[0]}-${findClose[0].end}`
            // }
            const result = await docUser.findAll({
              where: {
                [Op.and]: [
                  { no_stock: no }
                  // {
                  //   periode: {
                  //     [Op.lte]: end,
                  //     [Op.gte]: start
                  //   }
                  // }
                ]
              },
              include: [
                {
                  model: stock,
                  as: 'stock'
                }
              ]
            })
            if (result.length > 0 && result.find(item => item.stock === null) !== undefined) {
              const data = result.filter(item => item.stock === null)
              return response(res, 'success get document1', { result: data })
            } else {
              const getDoc = await document.findAll({
                where: {
                  [Op.and]: [
                    { tipe_dokumen: 'stock' },
                    {
                      [Op.or]: [
                        { tipe: 'pengajuan' }
                      ]
                    }
                  ]
                }
              })
              if (getDoc) {
                const hasil = []
                for (let i = 0; i < getDoc.length; i++) {
                  const send = {
                    nama_dokumen: getDoc[i].nama_dokumen,
                    jenis_dokumen: getDoc[i].jenis_dokumen,
                    divisi: getDoc[i].divisi,
                    no_stock: no,
                    tipe: 'pengajuan',
                    path: null
                    // periode: start
                  }
                  const make = await docUser.create(send)
                  if (make) {
                    hasil.push(make)
                  }
                }
                if (hasil.length === getDoc.length) {
                  return response(res, 'success get document2', { result: hasil, cekRes: result })
                } else {
                  return response(res, 'failed get data', {}, 404, false)
                }
              } else {
                return response(res, 'failed get data', {}, 404, false)
              }
            }
          } else {
            return response(res, 'Failed get document 2', {}, 400, false)
          }
        } else {
          return response(res, 'Failed get document 1', {}, 400, false)
        }
      } else {
        if (results) {
          const findClose = await clossing.findAll({
            where: {
              jenis: 'stock'
            }
          })
          if (findClose.length > 0) {
            // const time = moment().format('L').split('/')
            // let start = ''
            // let end = ''
            // if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
            //   const next = moment().subtract(1, 'month').format('L').split('/')
            //   end = `${time[2]}-${time[0]}-${findClose[0].end}`
            //   start = `${next[2]}-${next[0]}-${findClose[0].start}`
            // } else {
            //   const next = moment().add(1, 'month').format('L').split('/')
            //   start = `${time[2]}-${time[0]}-${findClose[0].start}`
            //   end = `${next[2]}-${next[0]}-${findClose[0].end}`
            // }
            const findStock = await stock.findByPk(id)
            if (findStock) {
              const result = await docUser.findAll({
                where: {
                  [Op.and]: [
                    { no_stock: no },
                    { id: findStock.id_doc }
                    // {
                    //   periode: {
                    //     [Op.lte]: end,
                    //     [Op.gte]: start
                    //   }
                    // }
                  ]
                }
              })
              if (result.length > 0) {
                return response(res, 'success get document3', { result })
              } else {
                const getDoc = await document.findAll({
                  where: {
                    [Op.and]: [
                      { tipe_dokumen: 'stock' },
                      {
                        [Op.or]: [
                          { tipe: 'pengajuan' }
                        ]
                      }
                    ]
                  }
                })
                if (getDoc) {
                  const hasil = []
                  for (let i = 0; i < getDoc.length; i++) {
                    const send = {
                      nama_dokumen: getDoc[i].nama_dokumen,
                      jenis_dokumen: getDoc[i].jenis_dokumen,
                      divisi: getDoc[i].divisi,
                      no_stock: no,
                      tipe: 'pengajuan',
                      path: null
                      // periode: start
                    }

                    const addData = await docUser.create(send)
                    if (addData) {
                      const data = {
                        id_doc: addData.id
                      }
                      await findStock.update(data)
                      hasil.push(addData)
                    }
                  }
                  if (hasil.length === getDoc.length) {
                    return response(res, 'success get document4', { result: hasil })
                  } else {
                    return response(res, 'failed get data', {}, 404, false)
                  }
                } else {
                  return response(res, 'failed get data', {}, 404, false)
                }
              }
            } else {
              return response(res, 'Failed get document 3', {}, 400, false)
            }
          } else {
            return response(res, 'Failed get document 2', {}, 400, false)
          }
        } else {
          return response(res, 'Failed get document 1', {}, 400, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  cekDokumen: async (req, res) => {
    try {
      const no = req.params.no
      const results = await asset.findOne({
        where: {
          no_asset: no
        }
      })
      if (results) {
        const findClose = await clossing.findAll({
          where: {
            jenis: 'stock'
          }
        })
        if (findClose.length > 0) {
          const time = moment().format('L').split('/')
          let start = ''
          let end = ''
          if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
            const next = moment().subtract(1, 'month').format('L').split('/')
            end = `${time[2]}-${time[0]}-${findClose[0].end}`
            start = `${next[2]}-${next[0]}-${findClose[0].start}`
          } else {
            const next = moment().add(1, 'month').format('L').split('/')
            start = `${time[2]}-${time[0]}-${findClose[0].start}`
            end = `${next[2]}-${next[0]}-${findClose[0].end}`
          }
          const result = await docUser.findAll({
            where: {
              [Op.and]: [
                { no_stock: no }
              ]
            }
          })
          if (result.length > 0) {
            return response(res, 'success get document', { result, end, start })
          } else {
            return response(res, 'Failed get document', { end, start, time }, 400, false)
          }
        } else {
          return response(res, 'Failed get document', {}, 400, false)
        }
      } else {
        return response(res, 'Failed get document', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getStockArea: async (req, res) => {
    try {
      const kode = req.user.kode
      const cost = req.user.kode
      const level = req.user.level
      let { limit, page, search, sort, status } = req.query
      let searchValue = ''
      let sortValue = ''
      if (typeof search === 'object') {
        searchValue = Object.values(search)[0]
      } else {
        searchValue = search || ''
      }
      if (typeof sort === 'object') {
        sortValue = Object.values(sort)[0]
      } else {
        sortValue = sort || 'id'
      }
      if (!limit) {
        limit = 12
      } else {
        limit = parseInt(limit)
      }
      if (!page) {
        page = 1
      } else {
        page = parseInt(page)
      }
      const findClose = await clossing.findAll({
        where: {
          jenis: 'stock'
        }
      })
      if (findClose.length > 0) {
        // const time = moment().format('L').split('/')
        // let start = ''
        // let end = ''
        // if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
        //   const next = moment().subtract(1, 'month').format('L').split('/')
        //   end = `${time[2]}-${time[0]}-${findClose[0].end}`
        //   start = `${next[2]}-${next[0]}-${findClose[0].start}`
        // } else {
        //   const next = moment().add(1, 'month').format('L').split('/')
        //   start = `${time[2]}-${time[0]}-${findClose[0].start}`
        //   end = `${next[2]}-${next[0]}-${findClose[0].end}`
        // }
        const result = await stock.findAndCountAll({
          where: {
            [Op.and]: [
              { kode_plant: level === 5 ? kode : cost },
              status === 'revisi' ? { status_reject: 1 } : { status_app: (status === 'null' || status === 'draft' ? null : status) },
              status === 'revisi' ? { status_reject: 1 } : { [Op.not]: { id: null } },
              status === 'revisi' ? { [Op.not]: { status_form: 0 } } : status === 'draft' ? { status_form: null } : { [Op.not]: { status_form: null } }
              // ,
              // {
              //   tanggalStock: {
              //     [Op.lte]: end,
              //     [Op.gte]: start
              //   }
              // }
            ],
            [Op.or]: [
              { no_asset: { [Op.like]: `%${searchValue}%` } },
              { deskripsi: { [Op.like]: `%${searchValue}%` } },
              { keterangan: { [Op.like]: `%${searchValue}%` } },
              { merk: { [Op.like]: `%${searchValue}%` } },
              { satuan: { [Op.like]: `%${searchValue}%` } },
              { unit: { [Op.like]: `%${searchValue}%` } },
              { kondisi: { [Op.like]: `%${searchValue}%` } },
              { lokasi: { [Op.like]: `%${searchValue}%` } },
              { grouping: { [Op.like]: `%${searchValue}%` } }
            ]
          },
          include: [
            {
              model: path,
              as: 'pict'
            },
            {
              model: ttd,
              as: 'appForm'
            },
            {
              model: depo,
              as: 'depo'
            }
          ],
          order: [
            [sortValue, 'ASC'],
            [{ model: ttd, as: 'appForm' }, 'id', 'DESC']
          ],
          limit: limit,
          offset: (page - 1) * limit,
          group: [status === 'revisi' ? 'stock.no_stock' : 'stock.id'],
          distinct: true
        })
        const pageInfo = pagination('/stock/area', req.query, page, limit, result.count)
        if (result) {
          return response(res, 'list asset', { result, pageInfo })
        } else {
          return response(res, 'failed to get stock', {}, 404, false)
        }
      } else {
        return response(res, 'Buat clossing untuk stock opname terlebih dahulu', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getStockAll: async (req, res) => {
    try {
      let { limit, page, search, sort, group, status, time1, time2 } = req.query
      const kode = req.user.kode
      const cost = req.user.kode
      const fullname = req.user.fullname
      let searchValue = ''
      let sortValue = ''
      const level = req.user.level
      if (typeof search === 'object') {
        searchValue = Object.values(search)[0]
      } else {
        searchValue = search || ''
      }
      if (typeof sort === 'object') {
        sortValue = Object.values(sort)[0]
      } else {
        sortValue = sort || 'id'
      }
      if (!limit) {
        limit = 1000
      } else {
        limit = 1000
      }
      if (!page) {
        page = 1
      } else {
        page = parseInt(page)
      }
      if (!group) {
        group = ''
      }
      const timeVal1 = time1 === 'undefined' ? 'all' : time1
      const timeVal2 = time2 === 'undefined' ? 'all' : time2
      const timeV1 = moment(timeVal1)
      const timeV2 = timeVal1 !== 'all' && timeVal1 === timeVal2 ? moment(timeVal2).add(1, 'd') : moment(timeVal2).add(1, 'd')
      const findClose = await clossing.findAll({
        where: {
          jenis: 'stock'
        }
      })
      if (findClose.length > 0) {
        const time = moment().format('L').split('/')
        let start = ''
        let end = ''
        if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
          const next = moment().subtract(1, 'month').format('L').split('/')
          end = `${time[2]}-${time[0]}-${findClose[0].end}`
          start = `${next[2]}-${next[0]}-${findClose[0].start}`
        } else {
          const next = moment().add(1, 'month').format('L').split('/')
          start = `${time[2]}-${time[0]}-${findClose[0].start}` // eslint-disable-line
          end = `${next[2]}-${next[0]}-${findClose[0].end}` // eslint-disable-line
        }
        if (level === 5 || level === 9) {
          const result = await stock.findAndCountAll({
            where: {
              [Op.and]: [
                { kode_plant: level === 5 ? kode : cost },
                timeVal1 === 'all'
                  ? { [Op.not]: { no_stock: null } }
                  : {
                    tanggalStock: {
                      [Op.gte]: timeV1,
                      [Op.lt]: timeV2
                    }
                  },
                { [Op.not]: { no_stock: null } },
                { [Op.not]: { status_form: null } }
              ],
              [Op.or]: [
                { no_asset: { [Op.like]: `%${searchValue}%` } },
                { deskripsi: { [Op.like]: `%${searchValue}%` } },
                { keterangan: { [Op.like]: `%${searchValue}%` } },
                { merk: { [Op.like]: `%${searchValue}%` } },
                { satuan: { [Op.like]: `%${searchValue}%` } },
                { unit: { [Op.like]: `%${searchValue}%` } },
                { kondisi: { [Op.like]: `%${searchValue}%` } },
                { lokasi: { [Op.like]: `%${searchValue}%` } },
                { grouping: { [Op.like]: `%${searchValue}%` } }
              ]
            },
            include: [
              {
                model: path,
                as: 'pict'
              },
              {
                model: ttd,
                as: 'appForm'
              },
              {
                model: depo,
                as: 'depo'
              }
            ],
            order: [
              [sortValue, 'ASC'],
              [{ model: ttd, as: 'appForm' }, 'id', 'DESC']
            ],
            limit: limit,
            offset: (page - 1) * limit,
            group: ['stock.no_stock'],
            distinct: true
          })
          const pageInfo = pagination('/stock/get', req.query, page, limit, result.count)
          if (result) {
            return response(res, 'list asset', { result, pageInfo, dataDepo: [], dataAset: [] })
          } else {
            return response(res, 'failed to get stock', {}, 404, false)
          }
        } else if (level === 12 || level === 7 || level === 26 || level === 27 || level === 13 || level === 16 || level === 28 || level === 2) {
          const findDepo = await depo.findAll({
            where: {
              [Op.or]: [
                { nama_bm: level === 12 || level === 13 || level === 16 ? fullname : 'undefined' },
                { nama_om: level === 7 || level === 13 || level === 16 ? fullname : 'undefined' },
                { nama_pic_1: level === 2 ? fullname : 'undefined' },
                { nama_nom: level === 28 ? fullname : 'undefined' },
                { manager_ho: level === 27 ? fullname : 'undefined' },
                { asman_ho: level === 26 ? fullname : 'undefined' }
              ]
            }
          })
          if (findDepo.length > 0) {
            const hasil = []
            const cekAset = []
            for (let i = 0; i < findDepo.length; i++) {
              const result = await stock.findAll({
                where: {
                  [Op.and]: [
                    { kode_plant: findDepo[i].kode_plant },
                    timeVal1 === 'all'
                      ? { [Op.not]: { no_stock: null } }
                      : {
                        tanggalStock: {
                          [Op.gte]: timeV1,
                          [Op.lt]: timeV2
                        }
                      },
                    { [Op.not]: { status_form: null } }
                    // status === 'available' ? { status_form: 2 } : status === 'selesai' ? { status_form: 8 } : status === 'reject' ? { status_reject: 1 } : { [Op.not]: { no_stock: null } }
                    // {
                    //   tanggalStock: {
                    //     [Op.lte]: end,
                    //     [Op.gte]: start
                    //   }
                    // }
                  ],
                  [Op.or]: [
                    { no_stock: { [Op.like]: `%${searchValue}%` } },
                    { area: { [Op.like]: `%${searchValue}%` } },
                    { kode_plant: { [Op.like]: `%${searchValue}%` } },
                    { no_asset: { [Op.like]: `%${searchValue}%` } },
                    { deskripsi: { [Op.like]: `%${searchValue}%` } },
                    { keterangan: { [Op.like]: `%${searchValue}%` } },
                    { kondisi: { [Op.like]: `%${searchValue}%` } },
                    { grouping: { [Op.like]: `%${searchValue}%` } }
                  ],
                  [Op.not]: { no_stock: null }
                },
                include: [
                  {
                    model: path,
                    as: 'pict'
                  },
                  {
                    model: ttd,
                    as: 'appForm'
                  },
                  {
                    model: depo,
                    as: 'depo'
                  }
                ],
                order: [
                  [sortValue, 'ASC'],
                  [{ model: ttd, as: 'appForm' }, 'id', 'DESC']
                ],
                limit: limit,
                offset: (page - 1) * limit,
                group: ['stock.no_stock'],
                distinct: true
              })
              const findAset = await asset.findOne({
                where: {
                  [Op.and]: [
                    { kode_plant: findDepo[i].kode_plant },
                    { [Op.not]: { grouping: null } }
                  ]
                },
                attributes: ['id', 'kode_plant', 'cost_center', 'no_asset', 'grouping']
              })
              if (findAset) {
                cekAset.push(findAset)
              }

              if (result.length > 0) {
                for (let j = 0; j < result.length; j++) {
                  hasil.push(result[j])
                }
              }
            }
            if (hasil.length > 0) {
              const result = { rows: hasil, count: hasil.length }
              const pageInfo = pagination('/stock/get', req.query, page, limit, result.count)
              return response(res, 'list stock', { result, pageInfo, dataDepo: findDepo, dataAset: cekAset })
            } else {
              const result = { rows: hasil, count: 0 }
              const pageInfo = pagination('/stock/get', req.query, page, limit, result.count)
              return response(res, 'list stock', { result, pageInfo, dataDepo: findDepo, dataAset: cekAset })
            }
          } else {
            return response(res, 'failed get data stock', {}, 404, false)
          }
        } else {
          const result = await stock.findAndCountAll({
            where: {
              [Op.and]: [
                status === 'available' ? { status_form: 9 } : status === 'selesai' ? { status_form: 8 } : status === 'reject' ? { status_reject: 1 } : { [Op.not]: { no_stock: null } },
                timeVal1 === 'all'
                  ? { [Op.not]: { no_stock: null } }
                  : {
                    tanggalStock: {
                      [Op.gte]: timeV1,
                      [Op.lt]: timeV2
                    }
                  },
                { [Op.not]: { status_form: null } }
                // {
                //   tanggalStock: {
                //     [Op.lte]: end,
                //     [Op.gte]: start
                //   }
                // }
              ],
              [Op.or]: [
                { no_stock: { [Op.like]: `%${searchValue}%` } },
                { area: { [Op.like]: `%${searchValue}%` } },
                { kode_plant: { [Op.like]: `%${searchValue}%` } },
                { no_asset: { [Op.like]: `%${searchValue}%` } },
                { deskripsi: { [Op.like]: `%${searchValue}%` } },
                { keterangan: { [Op.like]: `%${searchValue}%` } },
                { kondisi: { [Op.like]: `%${searchValue}%` } },
                { grouping: { [Op.like]: `%${searchValue}%` } }
              ],
              [Op.not]: { no_stock: null }
            },
            include: [
              {
                model: path,
                as: 'pict'
              },
              {
                model: ttd,
                as: 'appForm'
              },
              {
                model: depo,
                as: 'depo'
              }
            ],
            order: [
              [sortValue, 'ASC'],
              [{ model: ttd, as: 'appForm' }, 'id', 'DESC']
            ],
            limit: limit,
            offset: (page - 1) * limit,
            group: ['stock.no_stock'],
            distinct: true
          })
          const findAset = await asset.findAll({
            where: {
              [Op.and]: [
                { [Op.not]: { grouping: null } }
              ]
            },
            attributes: ['id', 'kode_plant', 'cost_center', 'no_asset', 'grouping']
          })
          const findDepo = await depo.findAll()
          const pageInfo = pagination('/stock/get', req.query, page, limit, result.count.length)
          if (result) {
            return response(res, 'list stock', { result, pageInfo, dataDepo: findDepo, dataAset: findAset })
          } else {
            return response(res, 'failed get data stock', {}, 404, false)
          }
        }
      } else {
        return response(res, 'Buat clossing untuk stock opname terlebih dahulu', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getDetailStock: async (req, res) => {
    try {
      const { no } = req.body
      const findId = await stock.findOne({
        where: {
          no_stock: no
        }
      })
      if (findId) {
        const result = await stock.findAll({
          where: {
            [Op.and]: [
              { kode_plant: findId.kode_plant },
              { no_stock: findId.no_stock }
            ]
          },
          include: [
            {
              model: path,
              as: 'pict'
            },
            {
              model: ttd,
              as: 'appForm'
            },
            {
              model: depo,
              as: 'depo'
            }
          ]
        })
        if (result.length > 0) {
          return response(res, 'success get detail stock', { result })
        } else {
          return response(res, 'failed get detail', {}, 400, false)
        }
      } else {
        return response(res, 'failed get detail', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  updateStock: async (req, res) => {
    try {
      const id = req.params.id
      const schema = joi.object({
        // area: joi.string(),
        // tanggal: joi.string(),
        // no_doc: joi.string(),
        no_asset: joi.string().allow(''),
        // nama_asset: joi.string(),
        // kode_plant: joi.string(),
        keterangan: joi.string().allow(''),
        deskripsi: joi.string().allow(''),
        nilai_buku: joi.string().allow(''),
        merk: joi.string().allow(''),
        satuan: joi.string().allow(''),
        unit: joi.string().allow(''),
        kondisi: joi.string().allow(''),
        lokasi: joi.string().allow(''),
        grouping: joi.string().allow(''),
        status_fisik: joi.string().allow('')
      })
      const { value: results, error } = schema.validate(req.body)
      if (error) {
        return response(res, 'Error', { error: error.message }, 401, false)
      } else {
        const findId = await stock.findByPk(id)
        if (results.no_asset && findId.status_doc !== 1) {
          // const result = await asset.findAll({
          //   where:
          //     {
          //       no_asset: results.no_asset,
          //       [Op.not]: { id: id }
          //     }
          // })
          // if (result.length > 0) {
          //   return response(res, 'no asset already use', {}, 400, false)
          // } else {
          // const result = await asset.findByPk(id)
          const result = await stock.findByPk(id)
          if (result) {
            await result.update(results)
            return response(res, 'successfully update asset', { result })
          } else {
            return response(res, 'failed update asset', {}, 404, false)
          }
          // }
        } else {
          const result = await stock.findByPk(id)
          if (result) {
            await result.update(results)
            return response(res, 'successfully update asset', { result })
          } else {
            return response(res, 'failed update asset', {}, 404, false)
          }
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getDetailItem: async (req, res) => {
    try {
      const id = req.params.id
      const result = await stock.findOne({
        where: {
          id: id
        },
        include: [
          {
            model: path,
            as: 'pict'
          },
          {
            model: path,
            as: 'img'
          }
        ]
      })
      if (result) {
        return response(res, 'success get detail stock', { result })
      } else {
        return response(res, 'failed get detail', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getApproval: async (req, res) => {
    try {
      const id = req.params.id
      const findId = await stock.findByPk(id)
      const nama = findId.kode_plant.split('').length === 4 ? 'stock opname' : 'stock opname HO'
      const result = await ttd.findAll({
        where: {
          no_doc: findId.no_stock
        }
      })
      const findRole = await role.findAll()
      if (result.length > 0) {
        const penyetuju = []
        const pembuat = []
        const pemeriksa = []
        for (let i = 0; i < result.length; i++) {
          if (result[i].sebagai === 'pembuat') {
            pembuat.push(result[i])
          } else if (result[i].sebagai === 'pemeriksa') {
            pemeriksa.push(result[i])
          } else if (result[i].sebagai === 'penyetuju') {
            penyetuju.push(result[i])
          }
        }
        return response(res, 'success get template approve', { result: { pembuat, pemeriksa, penyetuju } })
      } else {
        const result = await stock.findAll({
          where: {
            no_stock: findId.no_stock
          }
        })
        if (result) {
          const getDepo = await depo.findOne({
            where: {
              kode_plant: result[0].kode_plant
            }
          })
          const getApp = await approve.findAll({
            where: {
              nama_approve: nama
            }
          })
          if (getApp && getDepo) {
            const hasil = []
            for (let i = 0; i < getApp.length; i++) {
              const send = {
                jabatan: getApp[i].jabatan === '' || getApp[i].jabatan === null ? null : getApp[i].jabatan,
                jenis: getApp[i].jenis === '' || getApp[i].jenis === null ? null : getApp[i].jenis,
                sebagai: getApp[i].sebagai === '' || getApp[i].sebagai === null ? null : getApp[i].sebagai,
                kategori: null,
                no_doc: findId.no_stock,
                struktur: getApp[i].struktur,
                way_app: getApp[i].way_app,
                id_role: findRole.find(item => item.name === getApp[i].jabatan).nomor,
                status_view: getApp[i].status_view
              }
              if (getDepo.kode_plant.split('').length > 4 && getDepo.nama_asman === null && getApp[i].jabatan === 'Asisten Manager') {
                hasil.push(1)
              } else {
                const make = await ttd.create(send)
                if (make) {
                  hasil.push(make)
                }
              }
            }
            if (hasil.length === getApp.length) {
              const result = await ttd.findAll({
                where: {
                  no_doc: findId.no_stock
                }
              })
              if (result.length > 0) {
                const findArea = await ttd.findByPk(result[0].id)
                const findUser = await user.findOne({
                  where: {
                    kode_plant: getDepo.kode_plant
                  }
                })
                if (findArea && findUser) {
                  const data = {
                    nama: findUser.fullname,
                    status: 1
                  }
                  const updateArea = await findArea.update(data)
                  if (updateArea) {
                    const findRes = await ttd.findAll({
                      where: {
                        no_doc: findId.no_stock
                      }
                    })
                    if (findRes.length > 0) {
                      const penyetuju = []
                      const pembuat = []
                      const pemeriksa = []
                      for (let i = 0; i < findRes.length; i++) {
                        if (findRes[i].sebagai === 'pembuat') {
                          pembuat.push(findRes[i])
                        } else if (findRes[i].sebagai === 'pemeriksa') {
                          pemeriksa.push(findRes[i])
                        } else if (findRes[i].sebagai === 'penyetuju') {
                          penyetuju.push(findRes[i])
                        }
                      }
                      return response(res, 'success get template approve', { result: { pembuat, pemeriksa, penyetuju, getApp } })
                    }
                  }
                }
              } else {
                return response(res, 'failed get data', {}, 404, false)
              }
            } else {
              return response(res, 'failed get data', {}, 404, false)
            }
          } else {
            return response(res, 'failed get data', {}, 404, false)
          }
        } else {
          return response(res, 'failed get data', {}, 404, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  deleteStock: async (req, res) => {
    try {
      const id = req.params.id
      const result = await stock.findByPk(id)
      if (result) {
        const findStock = await stock.findAll({
          where: {
            no_stock: result.no_stock
          }
        })
        if (findStock.length > 0) {
          const cek = []
          for (let i = 0; i < findStock.length; i++) {
            const result = await stock.findByPk(findStock[i].id)
            if (result) {
              await result.destroy()
              cek.push(1)
            }
          }
          if (cek.length === findStock.length) {
            return response(res, 'success delete stock')
          } else {
            return response(res, 'failed delete stock 1', {}, 404, false)
          }
        } else {
          return response(res, 'failed delete stock 2', {}, 404, false)
        }
      } else {
        return response(res, 'failed delete stock 3', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  deleteAdditional: async (req, res) => {
    try {
      const id = req.params.id
      const result = await stock.findByPk(id)
      if (result) {
        await result.destroy()
        return response(res, 'success delete stock')
      } else {
        return response(res, 'failed delete stock', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  approveStock: async (req, res) => {
    try {
      const level = req.user.level
      const name = req.user.fullname
      const { no, indexApp } = req.body
      const findDiv = await role.findAll()
      const result = await role.findAll({
        where: {
          nomor: level
        }
      })
      if (result.length > 0 && findDiv.length > 0) {
        const find = await ttd.findAll({
          where: {
            no_doc: no
          }
        })
        if (find.length > 0) {
          const convIndex = (find.length - 1) - parseInt(indexApp)
          const hasil = find[convIndex].id
          const arr = convIndex
          // let hasil = 0
          // let arr = null
          // console.log(findDiv.find(({ nomor }) => nomor === 27).name)
          // for (let i = 0; i < find.length; i++) {
          //   if ((level === 16 || level === 13 ? findDiv.find(({ nomor }) => nomor === 27).name : result[0].name) === find[i].jabatan) {
          //     hasil = find[i].id
          //     arr = i
          //   }
          // }
          if (hasil !== 0) {
            if (arr !== find.length - 1 && (find[arr + 1].status !== null || find[arr + 1].status === 1 || find[arr + 1].status === 0)) {
              return response(res, 'Anda tidak memiliki akses lagi untuk mengapprove', {}, 404, false)
            } else {
              if (arr === 0 || find[arr - 1].status === 1) {
                const data = {
                  nama: name,
                  status: 1,
                  path: null
                }
                const findTtd = await ttd.findByPk(hasil)
                if (findTtd) {
                  const sent = await findTtd.update(data)
                  if (sent) {
                    const results = await ttd.findAll({
                      where: {
                        [Op.and]: [
                          { no_doc: no },
                          { status: 1 }
                        ]
                      }
                    })
                    const findDoc = await stock.findAll({
                      where: {
                        no_stock: no
                      }
                    })
                    if (findDoc) {
                      const valid = []
                      for (let i = 0; i < findDoc.length; i++) {
                        const data = {
                          status_form: results.length === find.length ? 9 : findDoc[i].status_form,
                          status_reject: null,
                          isreject: null,
                          history: `${findDoc[i].history}, approved by ${name} at ${moment().format('DD/MM/YYYY h:mm a')}`
                        }
                        const findAsset = await stock.findByPk(findDoc[i].id)
                        if (findAsset) {
                          await findAsset.update(data)
                          valid.push(1)
                        }
                      }
                      if (valid.length === findDoc.length) {
                        return response(res, 'success approve opname')
                      }
                    }
                  } else {
                    return response(res, 'failed approve disposal 1', {}, 404, false)
                  }
                } else {
                  return response(res, 'failed approve disposal 2', {}, 404, false)
                }
              } else {
                return response(res, `${find[arr - 1].jabatan} belum approve`, {}, 404, false)
              }
            }
          } else {
            return response(res, 'failed approve disposal 3', {}, 404, false)
          }
        } else {
          return response(res, 'failed approve disposal 4', {}, 404, false)
        }
      } else {
        return response(res, 'failed approve disposal 5', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  rejectStock: async (req, res) => {
    try {
      const level = req.user.level
      const name = req.user.fullname
      const schema = joi.object({
        alasan: joi.string().required(),
        no: joi.string().required(),
        menu: joi.string().required(),
        list: joi.array(),
        type: joi.string(),
        type_reject: joi.string(),
        indexApp: joi.string()
      })
      const { value: results, error } = schema.validate(req.body)
      if (error) {
        return response(res, 'Error', { error: error.message }, 404, false)
      } else {
        const no = results.no
        const list = results.list
        const alasan = results.alasan
        const histRev = `reject perbaikan by ${name} at ${moment().format('DD/MM/YYYY h:mm a')}; reason: ${results.alasan.replace(/\,/g, ' ')}` //eslint-disable-line
        const histBatal = `reject pembatalan by ${name} at ${moment().format('DD/MM/YYYY h:mm a')}; reason: ${results.alasan.replace(/\,/g, ' ')}` //eslint-disable-line
        const result = await role.findAll({
          where: {
            nomor: level
          }
        })
        if (result.length > 0) {
          if (results.type === 'verif') {
            const cek = []
            const findAllData = await stock.findAll({
              where: {
                no_stock: no
              }
            })
            for (let i = 0; i < findAllData.length; i++) {
              const send = {
                status_form: results.type_reject === 'pembatalan' ? 0 : findAllData[i].status_form,
                status_reject: 1,
                isreject: list.find(item => item === findAllData[i].id) !== undefined ? 1 : null,
                reason: results.alasan,
                menu_rev: results.type_reject === 'pembatalan' ? null : results.menu,
                user_reject: level,
                history: `${findAllData[i].history}, ${results.type_reject === 'pembatalan' ? histBatal : histRev}`
              }
              const findStock = await stock.findByPk(findAllData[i].id)
              if (findStock) {
                await findStock.update(send)
                cek.push(1)
              }
            }
            if (cek.length > 0) {
              return response(res, 'success reject stock opname', {})
            } else {
              return response(res, 'failed reject stock opname1', {}, 404, false)
            }
          } else {
            const find = await ttd.findAll({
              where: {
                no_doc: no
              }
            })
            if (find.length > 0) {
              const convIndex = (find.length - 1) - parseInt(results.indexApp)
              const hasil = find[convIndex].id
              const arr = convIndex
              // let hasil = 0
              // let arr = null
              // for (let i = 0; i < find.length; i++) {
              //   if (result[0].name === find[i].jabatan) {
              //     hasil = find[i].id
              //     arr = i
              //   }
              // }
              if (hasil !== 0) {
                if (arr !== find.length - 1 && (find[arr + 1].status !== null || find[arr + 1].status === 1 || find[arr + 1].status === 0)) {
                  return response(res, 'Anda tidak memiliki akses lagi untuk mereject', {}, 404, false)
                } else {
                  if (arr === 0 || find[arr - 1].status === 1) {
                    const data = {
                      nama: name,
                      status: 0,
                      path: alasan
                    }
                    const findTtd = await ttd.findByPk(hasil)
                    if (findTtd) {
                      await findTtd.update(data)
                      const cek = []
                      const findAllData = await stock.findAll({
                        where: {
                          no_stock: no
                        }
                      })
                      for (let i = 0; i < findAllData.length; i++) {
                        const send = {
                          status_form: results.type_reject === 'pembatalan' ? 0 : findAllData[i].status_form,
                          status_reject: 1,
                          isreject: list.find(item => item === findAllData[i].id) !== undefined ? 1 : null,
                          reason: results.alasan,
                          menu_rev: results.type_reject === 'pembatalan' ? null : results.menu,
                          user_reject: level,
                          history: `${findAllData[i].history}, ${results.type_reject === 'pembatalan' ? histBatal : histRev}`
                        }
                        const findStock = await stock.findByPk(findAllData[i].id)
                        if (findStock) {
                          await findStock.update(send)
                          cek.push(1)
                        }
                      }
                      if (cek.length > 0) {
                        return response(res, 'success reject stock opname', {})
                      } else {
                        return response(res, 'failed reject stock opname2', {}, 404, false)
                      }
                    } else {
                      return response(res, 'failed reject stock opname3', {}, 404, false)
                    }
                  } else {
                    return response(res, `${find[arr - 1].jabatan} belum approve`, {}, 404, false)
                  }
                }
              } else {
                return response(res, 'failed reject stock opname4', {}, 404, false)
              }
            } else {
              return response(res, 'failed reject stock opname5', {}, 404, false)
            }
          }
        } else {
          return response(res, 'failed reject stock opname6', {}, 404, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  uploadPicture: async (req, res) => {
    const no = req.params.no
    uploadHelper(req, res, async function (err) {
      try {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length === 0) {
            console.log(err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length > 0)
            return response(res, 'fieldname doesnt match', {}, 500, false)
          }
          return response(res, err.message, {}, 500, false)
        } else if (err) {
          return response(res, err.message, {}, 401, false)
        }
        const dokumen = `uploads/${req.file.filename}`
        // const filePath = `assets/documents/${req.file.filename}`
        // const photo = fs.readFileSync(filePath)
        // const stat = await exiftool.readMetaData(filePath)
        // const stat = await exiftool.read(filePath)
        const findAsset = await asset.findOne({
          where: {
            no_asset: no
          }
        })
        if (findAsset) {
          const send = {
            path: dokumen,
            no_asset: no,
            no_doc: 'opname'
          }
          const result = await path.create(send)
          if (result) {
            return response(res, 'successfully upload', { send, infoFile: req.file })
          } else {
            return response(res, 'failed upload', {}, 404, false)
          }
        } else {
          return response(res, 'failed upload', {}, 404, false)
        }
      } catch (error) {
        return response(res, error.message, {}, 500, false)
      }
    })
  },
  uploadImage: async (req, res) => {
    const no = req.params.no
    uploadHelper(req, res, async function (err) {
      try {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length === 0) {
            console.log(err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length > 0)
            return response(res, 'fieldname doesnt match', {}, 500, false)
          }
          return response(res, err.message, {}, 500, false)
        } else if (err) {
          return response(res, err.message, {}, 401, false)
        }
        const dokumen = `uploads/${req.file.filename}`
        const findStock = await stock.findByPk(no)
        if (findStock) {
          if (findStock.no_asset && findStock.no_asset !== '' && findStock.status_doc !== 1) {
            const send = {
              path: dokumen,
              no_asset: findStock.no_asset,
              no_doc: 'opname'
            }
            const data = {
              image: dokumen,
              date_img: moment()
            }
            const result = await path.create(send)
            const updateStock = await findStock.update(data)
            if (result && updateStock) {
              return response(res, 'successfully upload', { send })
            } else {
              return response(res, 'failed upload', {}, 404, false)
            }
          } else {
            const send = {
              path: dokumen,
              no_asset: no,
              no_doc: 'opname'
            }
            const data = {
              image: dokumen,
              date_img: moment()
            }
            const result = await path.create(send)
            const updateStock = await findStock.update(data)
            if (result && updateStock) {
              return response(res, 'successfully upload', { send })
            } else {
              return response(res, 'failed upload', {}, 404, false)
            }
          }
        } else {
          return response(res, 'failed upload', {}, 404, false)
        }
      } catch (error) {
        return response(res, error.message, {}, 500, false)
      }
    })
  },
  uploadDocument: async (req, res) => {
    const id = req.params.id
    const fullname = req.user.fullname
    uploadHelper(req, res, async function (err) {
      try {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length === 0) {
            console.log(err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length > 0)
            return response(res, 'fieldname doesnt match', {}, 500, false)
          }
          return response(res, err.message, {}, 500, false)
        } else if (err) {
          return response(res, err.message, {}, 401, false)
        }
        const dokumen = `assets/documents/${req.file.filename}`
        const result = await docUser.findByPk(id)
        if (result) {
          const send = {
            path: dokumen,
            status_dokumen: `${result.status_dokumen}, upload by ${fullname} at ${moment().format('DD/MM/YYYY h:mm:ss a')};`,
            desc: req.file.originalname
          }
          await result.update(send)
          return response(res, 'successfully upload dokumen', { send })
        } else {
          return response(res, 'failed upload dokumen', {}, 404, false)
        }
      } catch (error) {
        return response(res, error.message, {}, 500, false)
      }
    })
  },
  addStatus: async (req, res) => {
    try {
      const schema = joi.object({
        fisik: joi.string().valid('ada', 'tidak ada'),
        kondisi: joi.string().allow(''),
        status: joi.string(),
        isSap: joi.string().valid('true', 'false')
      })
      const { value: results, error } = schema.validate(req.body)
      if (error) {
        return response(res, 'Error', { error: error.message }, 404, false)
      } else {
        const result = await status_stock.findAll({
          where: {
            fisik: results.fisik,
            [Op.and]: [
              { kondisi: results.kondisi },
              { status: results.status }
            ]
          }
        })
        if (result.length > 0) {
          return response(res, 'success create status stock')
        } else {
          const result = await status_stock.create(results)
          if (result) {
            return response(res, 'success create status stock')
          } else {
            return response(res, 'failed create status stock', {}, 404, false)
          }
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getStatus: async (req, res) => {
    try {
      let { fisik, kondisi, sap } = req.query
      if (!fisik) {
        fisik = ''
      }
      if (!kondisi) {
        kondisi = ''
      }

      if (kondisi === '') {
        const result = await status_stock.findAll({
          where: {
            isSap: sap,
            [Op.and]: [
              { fisik: fisik },
              {
                [Op.or]: [
                  { kondisi: null },
                  { kondisi: '' }
                ]
              }
            ]
          },
          order: [
            ['status', 'ASC']
          ]
        })
        if (result) {
          return response(res, 'success get status stock', { result })
        } else {
          return response(res, 'failed get status stock', {}, 404, false)
        }
      } else {
        const result = await status_stock.findAll({
          where: {
            isSap: sap,
            [Op.and]: [
              { fisik: fisik },
              { kondisi: kondisi }
            ]
          },
          order: [
            ['status', 'ASC']
          ]
        })
        if (result) {
          return response(res, 'success get status stock', { result })
        } else {
          return response(res, 'failed get status stock', {}, 404, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getStatusAll: async (req, res) => {
    try {
      const result = await status_stock.findAll({
        order: [
          ['status', 'ASC']
        ]
      })
      if (result) {
        return response(res, 'success get status stock', { result })
      } else {
        return response(res, 'failed get status stock', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  rekapStock: async (req, res) => {
    try {
      const findCond = await status_stock.findAll()
      if (findCond.length > 0) {
        const data = []
        for (let i = 0; i < findCond.length; i++) {
          const result = await stock.findAll({
            where: {
              grouping: findCond.status
            }
          })
          if (result.length > 0) {
            data.push(result)
          }
        }
        return response(res, 'success rekap', { data })
      } else {
        return response(res, 'failed get rekap stock', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getReportAll: async (req, res) => {
    // try {
    let { limit, page, search, sort, group, fisik, sap, kondisi, plant, time1, time2 } = req.query
    let searchValue = ''
    let sortValue = ''
    if (typeof search === 'object') {
      searchValue = Object.values(search)[0]
    } else {
      searchValue = search || ''
    }
    console.log(searchValue)
    if (typeof sort === 'object') {
      sortValue = Object.values(sort)[0]
    } else {
      sortValue = sort || 'id'
    }
    if (!limit) {
      limit = 1000
    } else {
      limit = parseInt(1000)
    }
    if (!page) {
      page = 1
    } else {
      page = parseInt(page)
    }
    if (!group) {
      group = ''
    }
    if (!fisik) {
      fisik = ''
    }
    if (!sap) {
      sap = ''
    }
    if (!kondisi) {
      kondisi = ''
    }
    if (!plant) {
      plant = ''
    }
    const findClose = await clossing.findAll({
      where: {
        jenis: 'stock'
      }
    })
    if (findClose.length > 0) {
      const timeVal1 = time1 === 'undefined' ? 'all' : time1
      const timeVal2 = time2 === 'undefined' ? 'all' : time2
      const timeV1 = moment(timeVal1)
      const timeV2 = timeVal1 !== 'all' && timeVal1 === timeVal2 ? moment(timeVal2).add(1, 'd') : moment(timeVal2).add(1, 'd')
      const result = await stock.findAll({
        where: {
          grouping: group === 'all' ? { [Op.not]: null } : { [Op.like]: `%${group}%` },
          status_fisik: fisik === 'all' ? { [Op.not]: null } : { [Op.like]: `%${fisik}%` },
          kode_plant: plant === 'all' ? { [Op.not]: null } : { [Op.like]: `%${plant}%` },
          kondisi: kondisi === 'all' ? { [Op.not]: 'king' } : { [Op.like]: `%${kondisi}%` },
          [Op.and]: [
            // { status_form: 8 },
            timeVal1 === 'all'
              ? { [Op.not]: { no_stock: null } }
              : {
                tanggalStock: {
                  [Op.gte]: timeV1,
                  [Op.lt]: timeV2
                }
              }
          ],
          [Op.or]: [
            { no_asset: sap === 'null' ? null : { [Op.not]: null } },
            { no_asset: sap === 'all' ? null : sap === 'null' ? null : { [Op.not]: null } }
          ]
        },
        // include: [
        //   {
        //     model: asset,
        //     as: 'dataAsset'
        //   },
        //   {
        //     model: depo,
        //     as: 'depo'
        //   }
        // ],
        order: [[sortValue, 'ASC']],
        limit: null,
        offset: (page - 1) * limit
      })
      const pageInfo = pagination('/stock/get', req.query, page, limit, result.length)
      if (result) {
        return response(res, 'list stock', { result: { rows: result, count: result.length }, pageInfo })
      } else {
        return response(res, 'failed get data stock', {}, 404, false)
      }
    } else {
      return response(res, 'Buat clossing untuk stock opname terlebih dahulu', {}, 400, false)
    }
    // } catch (error) {
    //   return response(res, error.message, {}, 500, false)
    // }
  },
  getReportAllNew: async (req, res) => {
    try {
      let { limit, page, search, sort, group, fisik, sap, kondisi, plant, time1, time2 } = req.query
      let searchValue = ''
      let sortValue = ''

      if (typeof search === 'object') {
        searchValue = Object.values(search)[0]
      } else {
        searchValue = search || ''
      }

      if (typeof sort === 'object') {
        sortValue = Object.values(sort)[0]
      } else {
        sortValue = sort || 'id'
      }

      // Handle limit: 'all' means no limit
      let useLimit = true
      if (!limit || limit === 'all') {
        limit = null
        useLimit = false
      } else {
        limit = parseInt(limit)
      }

      if (!page) {
        page = 1
      } else {
        page = parseInt(page)
      }

      if (!group) {
        group = ''
      }
      if (!fisik) {
        fisik = ''
      }
      if (!sap) {
        sap = ''
      }
      if (!kondisi) {
        kondisi = ''
      }
      if (!plant) {
        plant = ''
      }

      const findClose = await clossing.findAll({
        where: {
          jenis: 'stock'
        }
      })

      if (findClose.length > 0) {
        const timeVal1 = time1 === 'undefined' ? 'all' : time1
        const timeVal2 = time2 === 'undefined' ? 'all' : time2
        const timeV1 = moment(timeVal1)
        const timeV2 = timeVal1 !== 'all' && timeVal1 === timeVal2 ? moment(timeVal2).add(1, 'd') : moment(timeVal2).add(1, 'd')

        // Build WHERE conditions for both parts of UNION
        const groupWhere = group === 'all' ? '' : `AND (COALESCE(s.grouping, a.grouping) LIKE '%${group}%' OR (s.grouping IS NULL AND a.grouping LIKE '%${group}%'))`
        const fisikWhere = fisik === 'all' ? '' : `AND (COALESCE(s.status_fisik, a.status_fisik) LIKE '%${fisik}%' OR (s.status_fisik IS NULL AND a.status_fisik LIKE '%${fisik}%'))`
        const plantWhere = plant === 'all' ? '' : `AND (COALESCE(s.kode_plant, a.kode_plant) LIKE '%${plant}%' OR (s.kode_plant IS NULL AND a.kode_plant LIKE '%${plant}%'))`
        const kondisiWhere = kondisi === 'all' ? 'AND (COALESCE(s.kondisi, a.kondisi) != \'king\' OR (s.kondisi IS NULL AND a.kondisi != \'king\'))' : `AND (COALESCE(s.kondisi, a.kondisi) LIKE '%${kondisi}%' OR (s.kondisi IS NULL AND a.kondisi LIKE '%${kondisi}%'))`

        let timeWhere = ''
        if (timeVal1 !== 'all') {
          const formattedTimeV1 = timeV1.format('YYYY-MM-DD HH:mm:ss')
          const formattedTimeV2 = timeV2.format('YYYY-MM-DD HH:mm:ss')
          timeWhere = `AND (s.tanggalStock >= '${formattedTimeV1}' AND s.tanggalStock < '${formattedTimeV2}' OR s.tanggalStock IS NULL)`
        }

        let sapWhere = ''
        if (sap === 'null') {
          sapWhere = 'AND COALESCE(s.no_asset, a.no_asset) IS NULL'
        } else if (sap !== 'all' && sap) {
          sapWhere = 'AND (COALESCE(s.no_asset, a.no_asset) IS NOT NULL OR a.no_asset IS NOT NULL)'
        }

        // For status_doc = 1 stocks
        const groupWhere2 = group === 'all' ? '' : `AND s.grouping LIKE '%${group}%'`
        const fisikWhere2 = fisik === 'all' ? '' : `AND s.status_fisik LIKE '%${fisik}%'`
        const plantWhere2 = plant === 'all' ? '' : `AND s.kode_plant LIKE '%${plant}%'`
        const kondisiWhere2 = kondisi === 'all' ? 'AND s.kondisi != \'king\'' : `AND s.kondisi LIKE '%${kondisi}%'`

        let timeWhere2 = ''
        if (timeVal1 !== 'all') {
          const formattedTimeV1 = timeV1.format('YYYY-MM-DD HH:mm:ss')
          const formattedTimeV2 = timeV2.format('YYYY-MM-DD HH:mm:ss')
          timeWhere2 = `AND s.tanggalStock >= '${formattedTimeV1}' AND s.tanggalStock < '${formattedTimeV2}'`
        }

        let sapWhere2 = ''
        if (sap === 'null') {
          sapWhere2 = 'AND s.no_asset IS NULL'
        } else if (sap !== 'all' && sap) {
          sapWhere2 = 'AND s.no_asset IS NOT NULL'
        }

        const offset = useLimit ? (page - 1) * limit : 0

        const query = `
        SELECT * FROM (
          SELECT 
            s.id,
            COALESCE(s.kode_plant, a.kode_plant) as kode_plant,
            COALESCE(s.area, a.area) as area,
            COALESCE(s.no_asset, a.no_asset) as no_asset,
            COALESCE(s.deskripsi, a.deskripsi) as deskripsi,
            COALESCE(s.merk, a.merk) as merk,
            COALESCE(s.satuan, a.satuan) as satuan,
            COALESCE(s.unit, a.unit) as unit,
            COALESCE(s.kondisi, a.kondisi) as kondisi,
            COALESCE(s.lokasi, a.lokasi) as lokasi,
            COALESCE(s.grouping, a.grouping) as grouping,
            COALESCE(s.keterangan, a.keterangan) as keterangan,
            s.no_stock,
            s.status_app,
            s.status_doc,
            s.status_form,
            s.tanggalStock,
            COALESCE(s.status_fisik, a.status_fisik) as status_fisik,
            s.reason,
            s.status_reject,
            s.isreject,
            s.menu_rev,
            s.user_reject,
            s.history,
            s.image,
            s.date_img,
            s.id_doc,
            s.user_rev,
            s.pic_aset,
            COALESCE(s.nilai_buku, a.nilai_buku) as nilai_buku,
            COALESCE(s.nilai_acquis, a.nilai_acquis) as nilai_acquis,
            COALESCE(s.accum_dep, a.accum_dep) as accum_dep,
            s.id_applicant,
            s.periode_stock,
            s.start_stock,
            s.end_stock,
            s.type_asset,
            s.createdAt,
            s.updatedAt,
            a.id as asset_id,
            a.no_doc as asset_no_doc,
            a.tanggal as asset_tanggal,
            a.no_asset as asset_no_asset,
            a.nama_asset,
            a.area as asset_area,
            a.kode_plant as asset_kode_plant,
            a.status as asset_status,
            a.deskripsi as asset_deskripsi,
            a.merk as asset_merk,
            a.satuan as asset_satuan,
            a.unit as asset_unit,
            a.kondisi as asset_kondisi,
            a.lokasi as asset_lokasi,
            a.grouping as asset_grouping,
            a.keterangan as asset_keterangan,
            a.status_fisik as asset_status_fisik,
            a.nilai_buku as asset_nilai_buku,
            a.nilai_acquis as asset_nilai_acquis,
            a.accum_dep as asset_accum_dep,
            a.kategori as asset_kategori,
            a.cost_center as asset_cost_center,
            a.profit_center as asset_profit_center,
            a.no_io as asset_no_io,
            a.record_type as asset_record_type,
            a.createdAt as asset_createdAt,
            a.updatedAt as asset_updatedAt,
            d.id as depo_id,
            d.kode_plant as depo_kode_plant,
            d.nama_area as depo_nama_area,
            d.profit_center as depo_profit_center,
            d.cost_center as depo_cost_center,
            d.createdAt as depo_createdAt,
            d.updatedAt as depo_updatedAt
          FROM assets a
          LEFT JOIN (
            SELECT s1.*
            FROM stocks s1
            INNER JOIN (
              SELECT 
                no_asset,
                MIN(CASE 
                  WHEN status_reject IS NULL OR status_reject != 1 THEN 1
                  ELSE 2
                END) as min_priority
              FROM stocks
              WHERE no_asset IS NOT NULL
                AND (status_doc IS NULL OR status_doc != 1)
                AND status_form = 8
              GROUP BY no_asset
            ) s2 ON s1.no_asset = s2.no_asset
            WHERE s1.no_asset IS NOT NULL
              AND (s1.status_doc IS NULL OR s1.status_doc != 1)
              AND s1.status_form = 8
              AND (
                (s2.min_priority = 1 AND (s1.status_reject IS NULL OR s1.status_reject != 1))
                OR (s2.min_priority = 2 AND s1.status_reject = 1)
              )
            GROUP BY s1.no_asset
            HAVING s1.id = MIN(s1.id)
          ) s ON a.no_asset = s.no_asset
          LEFT JOIN depos d ON COALESCE(s.kode_plant, a.kode_plant) = d.kode_plant
          WHERE 1=1
            ${groupWhere}
            ${fisikWhere}
            ${plantWhere}
            ${kondisiWhere}
            ${timeWhere}
            ${sapWhere}
          
          UNION ALL
          
          SELECT 
            s.id,
            s.kode_plant,
            s.area,
            s.no_asset,
            s.deskripsi,
            s.merk,
            s.satuan,
            s.unit,
            s.kondisi,
            s.lokasi,
            s.grouping,
            s.keterangan,
            s.no_stock,
            s.status_app,
            s.status_doc,
            s.status_form,
            s.tanggalStock,
            s.status_fisik,
            s.reason,
            s.status_reject,
            s.isreject,
            s.menu_rev,
            s.user_reject,
            s.history,
            s.image,
            s.date_img,
            s.id_doc,
            s.user_rev,
            s.pic_aset,
            s.nilai_buku,
            s.nilai_acquis,
            s.accum_dep,
            s.id_applicant,
            s.periode_stock,
            s.start_stock,
            s.end_stock,
            s.type_asset,
            s.createdAt,
            s.updatedAt,
            NULL as asset_id,
            NULL as asset_no_doc,
            NULL as asset_tanggal,
            NULL as asset_no_asset,
            NULL as nama_asset,
            NULL as asset_area,
            NULL as asset_kode_plant,
            NULL as asset_status,
            NULL as asset_deskripsi,
            NULL as asset_merk,
            NULL as asset_satuan,
            NULL as asset_unit,
            NULL as asset_kondisi,
            NULL as asset_lokasi,
            NULL as asset_grouping,
            NULL as asset_keterangan,
            NULL as asset_status_fisik,
            NULL as asset_nilai_buku,
            NULL as asset_nilai_acquis,
            NULL as asset_accum_dep,
            NULL as asset_kategori,
            NULL as asset_cost_center,
            NULL as asset_profit_center,
            NULL as asset_no_io,
            NULL as asset_record_type,
            NULL as asset_createdAt,
            NULL as asset_updatedAt,
            d.id as depo_id,
            d.kode_plant as depo_kode_plant,
            d.nama_area as depo_nama_area,
            d.profit_center as depo_profit_center,
            d.cost_center as depo_cost_center,
            d.createdAt as depo_createdAt,
            d.updatedAt as depo_updatedAt
          FROM stocks s
          LEFT JOIN depos d ON s.kode_plant = d.kode_plant
          WHERE s.status_doc = 1
            AND s.status_form = 8
            ${groupWhere2}
            ${fisikWhere2}
            ${plantWhere2}
            ${kondisiWhere2}
            ${timeWhere2}
            ${sapWhere2}
        ) AS final
        ORDER BY final.${sortValue} ASC
        ${useLimit ? `LIMIT ${limit} OFFSET ${offset}` : ''}
      `

        const countQuery = `
        SELECT COUNT(*) as total FROM (
          SELECT 1
          FROM assets a
          LEFT JOIN (
            SELECT s1.*
            FROM stocks s1
            INNER JOIN (
              SELECT 
                no_asset,
                MIN(CASE 
                  WHEN status_reject IS NULL OR status_reject != 1 THEN 1
                  ELSE 2
                END) as min_priority
              FROM stocks
              WHERE no_asset IS NOT NULL
                AND (status_doc IS NULL OR status_doc != 1)
                AND status_form = 8
              GROUP BY no_asset
            ) s2 ON s1.no_asset = s2.no_asset
            WHERE s1.no_asset IS NOT NULL
              AND (s1.status_doc IS NULL OR s1.status_doc != 1)
              AND s1.status_form = 8
              AND (
                (s2.min_priority = 1 AND (s1.status_reject IS NULL OR s1.status_reject != 1))
                OR (s2.min_priority = 2 AND s1.status_reject = 1)
              )
            GROUP BY s1.no_asset
            HAVING s1.id = MIN(s1.id)
          ) s ON a.no_asset = s.no_asset
          WHERE 1=1
            ${groupWhere}
            ${fisikWhere}
            ${plantWhere}
            ${kondisiWhere}
            ${timeWhere}
            ${sapWhere}
          
          UNION ALL
          
          SELECT 1
          FROM stocks s
          WHERE s.status_doc = 1
            AND s.status_form = 8
            ${groupWhere2}
            ${fisikWhere2}
            ${plantWhere2}
            ${kondisiWhere2}
            ${timeWhere2}
            ${sapWhere2}
        ) AS final
      `

        const [result] = await sequelize.query(query)
        const [[{ total }]] = await sequelize.query(countQuery)

        // Transform result to match expected format with nested objects
        const transformedResult = result.map(row => {
          const stockData = {}
          const assetData = {}
          const depoData = {}

          // Separate stock, asset, and depo fields
          Object.keys(row).forEach(key => {
            if (key.startsWith('asset_')) {
              const assetKey = key.replace('asset_', '')
              assetData[assetKey] = row[key]
            } else if (key.startsWith('depo_')) {
              const depoKey = key.replace('depo_', '')
              depoData[depoKey] = row[key]
            } else {
              stockData[key] = row[key]
            }
          })

          return {
            ...stockData,
            dataAsset: Object.keys(assetData).length > 0 && assetData.id ? assetData : null,
            depo: Object.keys(depoData).length > 0 && depoData.id ? depoData : null
          }
        })

        const pageInfo = pagination('/stock/get', req.query, page, useLimit ? limit : total, total)

        if (transformedResult) {
          return response(res, 'list stock', {
            result: {
              rows: transformedResult,
              count: total
            },
            pageInfo
          })
        } else {
          return response(res, 'failed get data stock', {}, 404, false)
        }
      } else {
        return response(res, 'Buat clossing untuk stock opname terlebih dahulu', {}, 400, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  submitAsset: async (req, res) => {
    try {
      const { no } = req.body
      const name = req.user.fullname
      const findStock = await stock.findAll({
        where: {
          no_stock: no
        }
      })
      if (findStock.length > 0) {
        const cek = []
        for (let i = 0; i < findStock.length; i++) {
          const find = await stock.findByPk(findStock[i].id)
          const findAset = await asset.findOne({
            where: {
              no_asset: findStock[i].no_asset
            }
          })
          if (find) {
            const data = {
              status_form: 8,
              status_reject: null,
              pic_aset: name,
              isreject: null,
              nilai_buku: !findAset ? 0 : findAset.nilai_buku,
              nilai_acquis: !findAset ? 0 : findAset.nilai_acquis,
              accum_dep: !findAset ? 0 : findAset.accum_dep,
              history: `${findStock[i].history}, submit aset by ${name} at ${moment().format('DD/MM/YYYY h:mm a')}`
            }
            await find.update(data)
            cek.push(1)
          }
        }
        if (findStock.length === cek.length) {
          // const valid = []
          // const prev = moment().subtract(1, 'month').format('L').split('/')
          // for (let i = 0; i < findStock.length; i++) {
          //   const findApi = await axios.get(`${APP_SAP}/sap/bc/zast/?sap-client=${APP_CLIENT}&pgmna=zfir0090&p_anln1=${findStock[i].no_asset}&p_bukrs=pp01&p_gjahr=${prev[2]}&p_monat=${prev[0]}`).then(response => { return (response) }).catch(err => { return (err.isAxiosError) })
          // }
          return response(res, 'success submit stock opname')
        } else {
          return response(res, 'failed submit stock2', {}, 404, false)
        }
      } else {
        return response(res, 'failed submit stock1', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  appRevisi: async (req, res) => {
    try {
      const id = req.params.id
      const findIo = await stock.findByPk(id)
      if (findIo) {
        const data = {
          isreject: 0
        }
        const updateIo = await findIo.update(data)
        if (updateIo) {
          return response(res, 'success update revisi')
        } else {
          return response(res, 'failed update revisi', {}, 404, false)
        }
      } else {
        return response(res, 'failed update revisi', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  submitRevisi: async (req, res) => {
    try {
      const id = req.params.id
      const name = req.user.fullname
      const findStock = await stock.findByPk(id)
      if (findStock.status_form === 2) {
        const findSign = await ttd.findAll({
          where: {
            no_doc: findStock.no_stock
          }
        })
        if (findSign.length > 0) {
          const cekSign = []
          for (let i = 0; i < findSign.length; i++) {
            if (findSign[i].sebagai === 'pembuat' || findSign[i].jabatan === 'area' || findSign[i].jabatan === 'aos') {
              cekSign.push(findSign[i])
            } else {
              const data = {
                status: null,
                nama: null
              }
              const findId = await ttd.findByPk(findSign[i].id)
              if (findId) {
                await findId.update(data)
                cekSign.push(findId)
              }
            }
          }
          if (cekSign.length > 0) {
            const findAllData = await stock.findAll({
              where: {
                no_stock: findStock.no_stock
              }
            })
            if (findAllData.length > 0) {
              const cek = []
              for (let i = 0; i < findAllData.length; i++) {
                const findData = await stock.findByPk(findAllData[i].id)
                const data = {
                  status_reject: 0,
                  isreject: null,
                  history: `${findAllData[i].history}, submit revisi by ${name} at ${moment().format('DD/MM/YYYY h:mm a')}`
                }
                if (findData) {
                  await findData.update(data)
                  cek.push(1)
                }
              }
              if (cek.length > 0) {
                return response(res, 'success submit revisi (reset approval)')
              } else {
                return response(res, 'failed submit', {}, 404, false)
              }
            } else {
              return response(res, 'failed submit revisi stock', {}, 404, false)
            }
          } else {
            return response(res, 'failed submit revisi stock', {}, 404, false)
          }
        } else {
          return response(res, 'failed submit revisi stock', {}, 404, false)
        }
      } else {
        const findAllData = await stock.findAll({
          where: {
            no_stock: findStock.no_stock
          }
        })
        if (findAllData.length > 0) {
          const cek = []
          for (let i = 0; i < findAllData.length; i++) {
            const findData = await stock.findByPk(findAllData[i].id)
            const data = {
              status_reject: 0,
              isreject: null,
              history: `${findAllData[i].history}, submit revisi by ${name} at ${moment().format('DD/MM/YYYY h:mm a')}`
            }
            if (findData) {
              await findData.update(data)
              cek.push(1)
            }
          }
          if (cek.length > 0) {
            return response(res, 'success submit revisi (no reset approval)')
          } else {
            return response(res, 'failed submit', {}, 404, false)
          }
        } else {
          return response(res, 'failed submit revisi stock', {}, 404, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  addStock: async (req, res) => {
    try {
      const cost = req.user.kode
      const level = req.user.level
      const kode = req.user.kode
      const { type } = req.query
      if (type === 'revisi') {
        uploadHelper(req, res, async function (err) {
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length === 0) {
              console.log(err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length > 0)
              return response(res, 'fieldname doesnt match', {}, 500, false)
            }
            return response(res, err.message, {}, 500, false)
          } else if (err) {
            return response(res, err.message, {}, 401, false)
          }
          const dokumen = `uploads/${req.file.filename}`
          const dataBody = req.body
          const findStock = await stock.findByPk(dataBody.idStock)
          const data = {
            kode_plant: kode,
            area: dataBody.area,
            no_asset: dataBody.no_asset,
            deskripsi: dataBody.deskripsi,
            merk: dataBody.merk,
            satuan: dataBody.satuan,
            unit: dataBody.unit,
            kondisi: dataBody.kondisi,
            lokasi: dataBody.lokasi,
            grouping: dataBody.grouping,
            keterangan: dataBody.keterangan,
            status_fisik: dataBody.status_fisik,
            tanggalStock: findStock.tanggalStock,
            image: dokumen,
            date_img: moment(),
            status_doc: 1,
            status_app: findStock.status_app,
            status_form: findStock.status_form,
            status_reject: findStock.status_reject,
            history: findStock.history,
            id_applicant: findStock.id_applicant,
            no_stock: findStock.no_stock,
            type_asset: 'additional'
          }
          const createStock = await stock.create(data)
          if (findStock && createStock) {
            const send = {
              path: dokumen,
              no_asset: createStock.id,
              no_doc: 'opname'
            }

            const result = await path.create(send)
            if (result) {
              return response(res, 'successfully upload', { send })
            } else {
              return response(res, 'failed upload', {}, 404, false)
            }
          } else {
            return response(res, 'failed upload', {}, 404, false)
          }
        })
      } else {
        const schema = joi.object({
          no_asset: joi.string().allow(''),
          area: joi.string().allow(''),
          kode_plant: joi.string().allow(''),
          keterangan: joi.string().allow(''),
          deskripsi: joi.string().allow(''),
          nilai_buku: joi.string().allow(''),
          merk: joi.string().allow(''),
          satuan: joi.string().allow(''),
          unit: joi.string().allow(''),
          kondisi: joi.string().allow(''),
          lokasi: joi.string().allow(''),
          grouping: joi.string().allow(''),
          status_fisik: joi.string().allow('')
        })
        const { value: results, error } = schema.validate(req.body)
        if (error) {
          return response(res, 'Error', { error: error.message }, 401, false)
        } else {
          const findClose = await clossing.findAll({
            where: {
              jenis: 'stock'
            }
          })
          if (findClose.length > 0) {
            const time = moment().format('L').split('/')
            // const start = findClose[0].start
            // const end = findClose[0].end
            // if (parseInt(time[1]) > end && parseInt(time[1]) < start) {
            //   return response(res, 'Belum saatnya atau waktu telah terlewat untuk stock opname', {}, 404, false)
            // } else {
            let awal = ''
            let akhir = ''
            if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
              const next = moment().subtract(1, 'month').format('L').split('/')
              akhir = `${time[2]}-${time[0]}-${findClose[0].end}`
              awal = `${next[2]}-${next[0]}-${findClose[0].start}`
            } else {
              const next = moment().add(1, 'month').format('L').split('/')
              awal = `${time[2]}-${time[0]}-${findClose[0].start}`
              akhir = `${next[2]}-${next[0]}-${findClose[0].end}`
            }
            const findStock = await stock.findOne({
              where: {
                [Op.and]: [
                  { kode_plant: level === 5 ? kode : cost },
                  {
                    tanggalStock: {
                      [Op.lte]: akhir,
                      [Op.gte]: awal
                    }
                  }
                ]
              }
            })
            const data = {
              kode_plant: kode,
              area: results.area,
              no_asset: results.no_asset,
              deskripsi: results.deskripsi,
              merk: results.merk,
              satuan: results.satuan,
              unit: results.unit,
              kondisi: results.kondisi,
              lokasi: results.lokasi,
              grouping: results.grouping,
              keterangan: results.keterangan,
              status_fisik: results.status_fisik,
              tanggalStock: moment().format('L'),
              status_doc: 1,
              status_app: null,
              type_asset: 'additional'
            }
            if (findStock) {
            // if (findStock.no_stock !== null) {
            //   return response(res, 'Telah melakukan pengajuan untuk periode sekarang', {}, 400, false)
            // } else {
              const send = await stock.create(data)
              if (send) {
                return response(res, 'success add stock opname', { result: send })
              } else {
                return response(res, 'failed add stock opname', {}, 400, false)
              }
            // }
            } else {
              const send = await stock.create(data)
              if (send) {
                return response(res, 'success add stock opname', { result: send })
              } else {
                return response(res, 'failed add stock opname', {}, 400, false)
              }
            }
          // }
          } else {
            return response(res, 'Buat clossing untuk stock opname terlebih dahulu', {}, 400, false)
          }
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  exportStock: async (req, res) => {
    try {
      const { no } = req.body
      const level = req.user.level
      const fullname = req.user.fullname
      // const { date } = req.query
      if (no === 'all') {
        const findClose = await clossing.findAll({
          where: {
            jenis: 'stock'
          }
        })
        if (findClose.length > 0) {
          const time = moment().format('L').split('/')
          let start = ''
          let end = ''
          if (parseInt(time[1]) >= 1 && parseInt(time[1]) <= findClose[0].end) {
            const next = moment().subtract(1, 'month').format('L').split('/')
            end = `${time[2]}-${time[0]}-${findClose[0].end}`
            start = `${next[2]}-${next[0]}-${findClose[0].start}`
          } else {
            const next = moment().add(1, 'month').format('L').split('/')
            start = `${time[2]}-${time[0]}-${findClose[0].start}`
            end = `${next[2]}-${next[0]}-${findClose[0].end}`
          }
          const findUser = await user.findOne({
            where: {
              user_level: level
            }
          })
          if (findUser) {
            if (level === 2) {
              const findStock = await stock.findAll({
                where: {
                  [Op.and]: [
                    {
                      [Op.or]: [
                        { status_form: level === 2 ? 9 : 1 },
                        { status_form: level === 2 ? 8 : 1 }
                      ]
                    },
                    {
                      tanggalStock: {
                        [Op.lte]: end,
                        [Op.gte]: start
                      }
                    }
                  ]
                },
                include: [
                  {
                    model: path,
                    as: 'pict'
                  },
                  {
                    model: path,
                    as: 'img'
                  }
                ]
              })
              if (findStock.length > 0) {
                return response(res, 'success get stock', { result: findStock })
              } else {
                return response(res, 'failed export stock', {}, 404, false)
              }
            } else if (level === 7 || level === 12) {
              const findDepo = await depo.findAll({
                where: {
                  [Op.or]: [
                    { nama_bm: level === 7 ? 'undefined' : fullname },
                    { nama_om: level === 12 ? 'undefined' : fullname }
                  ]
                }
              })
              if (findDepo.length > 0) {
                const hasil = []
                for (let i = 0; i < findDepo.length; i++) {
                  const result = await stock.findAll({
                    where: {
                      [Op.and]: [
                        { kode_plant: findDepo[i].kode_plant },
                        {
                          tanggalStock: {
                            [Op.lte]: end,
                            [Op.gte]: start
                          }
                        }
                      ]
                    },
                    include: [
                      {
                        model: path,
                        as: 'pict'
                      },
                      {
                        model: path,
                        as: 'img'
                      }
                    ]
                  })
                  if (result.length > 0) {
                    for (let j = 0; j < result.length; j++) {
                      hasil.push(result[j])
                    }
                  }
                }
                if (hasil.length > 0) {
                  return response(res, 'list stock', { result: hasil })
                } else {
                  return response(res, 'list stock', { result: hasil })
                }
              } else {
                return response(res, 'failed get data stock', {}, 404, false)
              }
            } else {
              return response(res, 'failed to download', {}, 404, false)
            }
          } else {
            return response(res, 'failed export stock', {}, 404, false)
          }
        } else {
          return response(res, 'failed export stock', {}, 404, false)
        }
      } else {
        const findStock = await stock.findAll({
          where: {
            no_stock: no
          },
          include: [
            {
              model: path,
              as: 'pict'
            },
            {
              model: path,
              as: 'img'
            }
          ]
        })
        if (findStock.length > 0) {
          return response(res, 'success get stock', { result: findStock })
        } else {
          return response(res, 'failed export stock', {}, 404, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  updateImageStock: async (req, res) => {
    try {
      const { no } = req.body
      const kode = req.user.kode
      const cost = req.user.kode
      const level = req.user.level
      const findArea = await depo.findOne({
        where: {
          kode_plant: level === 5 ? kode : cost
        }
      })
      if (findArea) {
        const findStock = await stock.findAll({
          where: {
            no_stock: no,
            status_form: null
          },
          include: [
            {
              model: path,
              as: 'pict'
            },
            {
              model: path,
              as: 'img'
            }
          ]
        })
        if (findStock) {
          const temp = []
          for (let i = 0; i < findStock.length; i++) {
            const item = findStock[i]
            const cekPict = item.pict !== undefined && item.pict.length !== 0
            const cekImg = item.img !== undefined && item.img.length !== 0
            const pict = item.pict.length !== 0 && item.pict[item.pict.length - 1].path
            const img = item.img.length !== 0 && item.img[item.img.length - 1].path
            const data = {
              image: cekPict ? pict : cekImg ? img : null
            }
            const findData = await stock.findByPk(findStock[i].id)
            if (findData) {
              await findData.update(data)
              temp.push(findData)
            }
          }
          if (temp.length > 0) {
            return response(res, 'success update image stock opname')
          } else {
            return response(res, 'failed update image stock opname4', {}, 404, false)
          }
        } else {
          return response(res, 'failed update image stock opname5', {}, 404, false)
        }
      } else {
        return response(res, 'failed update image stock opname6', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  uploadDraftStock: async (req, res) => {
    // const level = req.user.level
    uploadMaster(req, res, async function (err) {
      // try {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length === 0) {
          console.log(err.code === 'LIMIT_UNEXPECTED_FILE' && req.files.length > 0)
          return response(res, 'fieldname doesnt match', {}, 500, false)
        }
        return response(res, err.message, {}, 500, false)
      } else if (err) {
        return response(res, err.message, {}, 401, false)
      }
      const dokumen = `assets/masters/${req.files[0].filename}`
      const rows = await readXlsxFile(dokumen)
      const count = []
      const cek = [
        'KD COST CENTER',
        'CABANG/DEPO/CP',
        'NO. ASET',
        'DESKRIPSI',
        'MERK',
        'SATUAN',
        'UNIT',
        'KATEGORI',
        'STATUS FISIK',
        'KONDISI',
        'STATUS ASET',
        'LOKASI',
        'KETERANGAN'
      ]
      const valid = rows[0]
      for (let i = 0; i < cek.length; i++) {
        console.log(valid[i] === cek[i])
        if (valid[i] === cek[i]) {
          count.push(1)
        }
      }
      if (count.length === cek.length) {
        const plant = []
        const kode = []
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i]
          if (a[0] !== null) {
            plant.push(`No Aset ${a[2]}`)
            kode.push(`${a[0]}`)
          }
        }
        const object = {}
        const result = []

        plant.forEach(item => {
          if (!object[item]) { object[item] = 0 }
          object[item] += 1
        })

        for (const prop in object) {
          if (object[prop] >= 2) {
            result.push(prop)
          }
        }
        if (result.length > 0) {
          return response(res, 'there is duplication in your file master', { result }, 404, false)
        } else {
          const arr = []
          rows.shift()
          for (let i = 0; i < rows.length; i++) {
            // const select = await sequelize.query(`SELECT no_asset from assets WHERE no_asset='${rows[i][0]}'`, {
            //   type: QueryTypes.SELECT
            // })
            const dataAsset = rows[i]
            const send = {
              merk: dataAsset[4],
              satuan: dataAsset[5],
              unit: dataAsset[6] ? capitalize(dataAsset[6]) : 'Unit',
              kategori: dataAsset[7],
              status_fisik: dataAsset[8] ? dataAsset[8].toString().toLowerCase() : '',
              kondisi: dataAsset[9] === '-' || !dataAsset[9] ? '' : dataAsset[9].toString().toLowerCase(),
              grouping: dataAsset[10],
              lokasi: dataAsset[11],
              keterangan: dataAsset[12]
            }
            const cekAsset = await asset.findOne({
              where: {
                no_asset: `00${dataAsset[2]}`
              }
            })
            if (cekAsset) {
              const updateAsset = await cekAsset.update(send)
              if (updateAsset) {
                arr.push(updateAsset)
              }
            }
          }
          if (arr.length > 0) {
            return response(res, 'success upload asset balance', { result: arr })
          } else {
            return response(res, 'failed upload asset balance')
          }
        }
      } else {
        fs.unlink(dokumen, function (err) {
          if (err) throw err
          console.log('success')
        })
        return response(res, 'Failed to upload master file, please use the template provided', {}, 400, false)
      }
      // } catch (error) {
      //   return response(res, error.message, {}, 500, false)
      // }
    })
  }
}
