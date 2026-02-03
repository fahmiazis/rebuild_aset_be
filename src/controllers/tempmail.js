const { assettemp, clossing, resmail, tempmail, ttd, role, depo, user, pengadaan, disposal, mutasi, stock, role_user, detail_item } = require('../models') // eslint-disable-line
const joi = require('joi')
const { Op } = require('sequelize')
const response = require('../helpers/response')
const { pagination } = require('../helpers/pagination')
const wrapMail = require('../helpers/wrapMail')
const moment = require('moment')

module.exports = {
  addEmail: async (req, res) => {
    try {
      const schema = joi.object({
        type: joi.string().required(),
        menu: joi.string().required(),
        access: joi.string().required(),
        status: joi.string().required(),
        cc: joi.string().allow(''),
        to: joi.string().allow(''),
        message: joi.string().required()
      })
      const { value: results, error } = schema.validate(req.body)
      if (error) {
        return response(res, 'Error', { error: error.message }, 404, false)
      } else {
        const findName = await tempmail.findOne({
          where: {
            [Op.and]: [
              { type: { [Op.like]: `%${results.type}` } },
              { menu: { [Op.like]: `%${results.menu}` } }
            ]
          }
        })
        if (findName && (findName.type === results.type) && (findName.menu === results.menu) && (findName.access === results.access)) {
          return response(res, 'draft email telah terdftar')
        } else {
          const createEmail = await tempmail.create(results)
          if (createEmail) {
            return response(res, 'success create email')
          } else {
            return response(res, 'failed create email', {}, 404, false)
          }
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  updateEmail: async (req, res) => {
    try {
      const id = req.params.id
      const schema = joi.object({
        type: joi.string().required(),
        menu: joi.string().required(),
        access: joi.string().required(),
        status: joi.string().required(),
        cc: joi.string().allow(''),
        to: joi.string().allow(''),
        message: joi.string().required()
      })
      const { value: results, error } = schema.validate(req.body)
      if (error) {
        return response(res, 'Error', { error: error.message }, 404, false)
      } else {
        const findName = await tempmail.findOne({
          where: {
            [Op.and]: [
              { type: { [Op.like]: `%${results.type}` } },
              { menu: { [Op.like]: `%${results.menu}` } }
            ],
            [Op.not]: {
              id: id
            }
          }
        })
        if (findName && (findName.type === results.type) && (findName.menu === results.menu) && (findName.access === results.access)) {
          return response(res, 'draft email telah terdaftar')
        } else {
          const findEmail = await tempmail.findByPk(id)
          if (findEmail) {
            const updateEmail = await findEmail.update(results)
            if (updateEmail) {
              return response(res, 'success create email')
            } else {
              return response(res, 'failed create email', {}, 404, false)
            }
          } else {
            return response(res, 'failed create email', {}, 404, false)
          }
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getAllEmail: async (req, res) => {
    try {
      const findEmail = await tempmail.findAll()
      if (findEmail.length > 0) {
        return response(res, 'succes get email', { result: findEmail, length: findEmail.length })
      } else {
        return response(res, 'failed get email', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getEmail: async (req, res) => {
    try {
      let { limit, page, search, sort } = req.query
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
        limit = 10
      } else if (limit === 'all') {
        const findLimit = await tempmail.findAll()
        limit = findLimit.length
      } else {
        limit = parseInt(limit)
      }
      if (!page) {
        page = 1
      } else {
        page = parseInt(page)
      }
      const findEmail = await tempmail.findAndCountAll({
        where: {
          [Op.or]: [
            { type: { [Op.like]: `%${searchValue}%` } },
            { menu: { [Op.like]: `%${searchValue}%` } }
          ]
        },
        order: [[sortValue, 'ASC']],
        limit: limit,
        offset: (page - 1) * limit
      })
      const pageInfo = pagination('/email/get', req.query, page, limit, findEmail.count)
      if (findEmail.rows.length > 0) {
        return response(res, 'succes get email', { result: findEmail, pageInfo })
      } else {
        return response(res, 'failed get email', { findEmail }, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  draftEmail: async (req, res) => {
    try {
      const name = req.user.name
      const level = req.user.level
      const { no, kode, tipe, menu, jenis, typeReject, indexApp, listData } = req.body
      const transaksi = jenis === 'pengadaan'
        ? pengadaan : (jenis === 'disposal' || jenis === 'persetujuan') // eslint-disable-line
          ? disposal : jenis === 'mutasi'                               // eslint-disable-line
            ? mutasi : jenis === 'user'                                 // eslint-disable-line
              ? user : stock                                            // eslint-disable-line

      const noTrans = jenis === 'pengadaan'
        ? { no_pengadaan: no } : jenis === 'disposal'     // eslint-disable-line
          ? { no_disposal: no } : jenis === 'persetujuan' // eslint-disable-line
            ? { no_persetujuan: no } : jenis === 'mutasi' // eslint-disable-line
              ? { no_mutasi: no } : jenis === 'user'      // eslint-disable-line
                ? { mpn_number: no } : { no_stock: no }   // eslint-disable-line

      const findDepo = await depo.findOne({
        where: {
          kode_plant: kode
        },
        attributes: {
          exclude: ['nama_pic_4', 'nama_pic_3']
        }
      })

      const findAllRole = await role.findAll()

      const cekLevel = kode.length > 4 ? 9 : 5
      const roleHo = findAllRole.find(item => parseInt(item.nomor) === 9) ? findAllRole.find(item => parseInt(item.nomor) === 9).name : ''
      const roleAos = findAllRole.find(item => parseInt(item.nomor) === 5) ? findAllRole.find(item => parseInt(item.nomor) === 5).name : ''
      const findTrans = await transaksi.findOne({
        where: {
        // noTrans,
          [Op.and]: [
            noTrans,
            tipe === 'revisi' ? { [Op.not]: { user_reject: null } } : { [Op.not]: { id: null } }
          ]
        }
      })
      const findAllTrans = await transaksi.findAll({
        where: {
          [Op.and]: [
            noTrans
          ]
        }
      })
      const findRole = await role.findOne({
        where: {
          nomor: jenis === 'disposal' && findTrans.status_form === 26 ? cekLevel : level
        }
      })

      if (findRole && findDepo && findTrans && findAllTrans.length > 0) {
        const listName = Object.values(findDepo.dataValues)
        if (tipe === 'submit') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: tipe },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const arrLevel = []
            const firstArrCc = findDraft.cc.split(',')
            const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
            for (let i = 0; i < arrCc.length; i++) {
              const findLevel = await role.findOne({
                where: {
                  name: arrCc[i]
                }
              })
              if (findLevel && findLevel.type === 'area') {
                const findDataUser = await user.findAll({
                  where: {
                    user_level: findLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                const findRoleUser = await role_user.findAll({
                  where: {
                    id_role: findLevel.nomor
                  },
                  include: [
                    {
                      model: user,
                      as: 'detail_user'
                    },
                    {
                      model: role,
                      as: 'detail_role'
                    }
                  ]
                })
                const dataRole = []
                for (let i = 0; i < findRoleUser.length; i++) {
                  if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                    dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                  }
                }
                const findDraftUser = [
                  ...findDataUser,
                  ...dataRole
                ]
                if (findDraftUser) {
                  for (let i = 0; i < findDraftUser.length; i++) {
                    const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                    const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                    if (jenis === 'user') {
                      const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                      if (cekTemp === undefined) {
                        temp.push(findDraftUser[i])
                      }
                    } else if (cekLevel === 9) {
                      arrLevel.push({ type: 'cekLevel 9', user: 'area' })
                      const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                      const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                      const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                      if (cekBm || cekOm || cekAos) {
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser[i])
                        }
                      }
                    } else {
                      arrLevel.push({ type: 'cekLevel not 9', user: 'area' })
                      if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser[i])
                        }
                      }
                    }
                  }
                }
              } else if (findLevel && findLevel.type !== 'area') {
                const findDraftUser = await user.findOne({
                  where: {
                    user_level: findLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                arrLevel.push({ type: 'cekLevel not 9', user: 'nasional' })
                if (findDraftUser) {
                  temp.push(findDraftUser)
                }
              }
            }
            if (temp.length > 0) {
              let noLevel = null
              const cek1 = (parseInt(findTrans.status_form) === 1 && jenis === 'disposal') || (parseInt(findTrans.status_form) === 9 && jenis === 'pengadaan')
              const cek2 = (parseInt(findTrans.status_form) === 1 || parseInt(findTrans.status_form) === 9 || (parseInt(findTrans.status_form) === 4 && jenis === 'mutasi'))
              const cek3 = (parseInt(findTrans.status_form) === 26 && jenis === 'disposal')
              const cekEksSell = (parseInt(findTrans.status_form) === 4 && jenis === 'disposal' && findTrans.nilai_jual !== '0')
              const cekEksDispose = (parseInt(findTrans.status_form) === 4 && jenis === 'disposal' && findTrans.nilai_jual === '0')
              const cekTax = (parseInt(findTrans.status_form) === 5 && jenis === 'disposal')
              const cekFinal = (parseInt(findTrans.status_form) === 7 && jenis === 'disposal')
              const cekUser = parseInt(level) === 50 && jenis === 'user'
              const cekUserVerif = parseInt(level) === 1 && jenis === 'user'
              const tipeStat = cek1 ? 6 : cekEksSell ? 3 : cekEksDispose ? 5 : cekTax ? 4 : cek2 || cek3 || cekFinal ? cekLevel : cekUser ? 32 : cekUserVerif ? 50 : 2
              // const tipeStat = 5
              for (let i = 0; i < 1; i++) {
                const findLevel = await role.findOne({
                  where: {
                    nomor: tipeStat
                  }
                })
                if (findLevel) {
                  noLevel = findLevel
                }
              }
              if (noLevel.type === 'area') {
                const findDataUser = await user.findAll({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                const findRoleUser = await role_user.findAll({
                  where: {
                    id_role: noLevel.nomor
                  },
                  include: [
                    {
                      model: user,
                      as: 'detail_user'
                    },
                    {
                      model: role,
                      as: 'detail_role'
                    }
                  ]
                })
                const dataRole = []
                for (let i = 0; i < findRoleUser.length; i++) {
                  if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                    dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                  }
                }
                const findUser = [
                  ...findDataUser,
                  ...dataRole
                ]
                if (findUser.length > 0) {
                  let toMail = null
                  for (let i = 0; i < findUser.length; i++) {
                    const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                    const findEmail = findUser[i].email === null ? '' : findUser[i].email
                    if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                      toMail = findUser[i]
                    }
                  }
                  if (toMail !== null) {
                    if (findDraft) {
                      return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                    } else {
                      return response(res, 'failed get email 2', { toMail }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 1 king submit', { toMail, findUser, listName }, 404, false)
                  }
                } else {
                  return response(res, 'failed get email 0', { findUser }, 404, false)
                }
              } else {
                const findUser = await user.findOne({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findUser) {
                  return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                } else {
                  return response(res, 'failed get email5', { findUser }, 404, false)
                }
              }
            } else {
              return response(res, 'failed get email4 submit', { temp, arrCc, arrLevel }, 404, false)
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'approve') {
          const findApp = await ttd.findAll({
            where: {
              no_doc: no
            }
          })
          if (findApp.length > 0) {
            const findDraft = await tempmail.findOne({
              where: {
                [Op.and]: [
                  { type: { [Op.like]: `%${tipe}` } },
                  { menu: { [Op.like]: `%${menu}` } }
                ],
                [Op.or]: [
                  { access: { [Op.like]: '%all' } },
                  { access: { [Op.like]: `%${kode}` } }
                ]
              }
            })
            if (findDraft) {
              const temp = []
              const firstArrCc = findDraft.cc.split(',')
              const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
              let cekCC = ''
              if (jenis === 'persetujuan') {
                cekCC = 'persetujuan'
                for (let x = 0; x < listData.length; x++) {
                  const findDepo = await depo.findOne({
                    where: {
                      kode_plant: listData[x]
                    },
                    attributes: {
                      exclude: ['nama_pic_4', 'nama_pic_3']
                    }
                  })
                  const listName = Object.values(findDepo.dataValues)
                  for (let j = 0; j < arrCc.length; j++) {
                    const findLevel = await role.findOne({
                      where: {
                        name: arrCc[j]
                      }
                    })
                    if (findLevel && findLevel.type === 'area') {
                      const findDataUser = await user.findAll({
                        where: {
                          user_level: findLevel.nomor,
                          [Op.or]: [
                            { status: { [Op.ne]: 'inactive' } },
                            { status: { [Op.is]: null } }
                          ]
                        },
                        include: [
                          {
                            model: role,
                            as: 'role'
                          }
                        ]
                      })
                      const findRoleUser = await role_user.findAll({
                        where: {
                          id_role: findLevel.nomor
                        },
                        include: [
                          {
                            model: user,
                            as: 'detail_user'
                          },
                          {
                            model: role,
                            as: 'detail_role'
                          }
                        ]
                      })
                      const dataRole = []
                      for (let y = 0; y < findRoleUser.length; y++) {
                        if (findRoleUser[y].detail_user !== undefined && findRoleUser[y].detail_user !== null && findRoleUser[y].detail_user.dataValues !== undefined && findRoleUser[y].detail_user.dataValues !== null) {
                          dataRole.push({ ...findRoleUser[y].detail_user.dataValues, role: findRoleUser[y].detail_role })
                        }
                      }
                      const findDraftUser = [
                        ...findDataUser,
                        ...dataRole
                      ]
                      if (findDraftUser) {
                        for (let i = 0; i < findDraftUser.length; i++) {
                          const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                          const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                          if (cekLevel === 9) {
                            const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                            const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                            const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                            if (cekBm || cekOm || cekAos) {
                              const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                              if (cekTemp === undefined) {
                                temp.push(findDraftUser[i])
                              }
                            }
                          } else {
                            if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                              const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                              if (cekTemp === undefined) {
                                temp.push(findDraftUser[i])
                              }
                            }
                          }
                        }
                      }
                    } else if (findLevel && findLevel.type !== 'area') {
                      const findDraftUser = await user.findOne({
                        where: {
                          user_level: findLevel.nomor,
                          [Op.or]: [
                            { status: { [Op.ne]: 'inactive' } },
                            { status: { [Op.is]: null } }
                          ]
                        },
                        include: [
                          {
                            model: role,
                            as: 'role'
                          }
                        ]
                      })
                      if (findDraftUser) {
                        const findName = findDraftUser.fullname === null ? '' : findDraftUser.fullname
                        const findEmail = findDraftUser.email === null ? '' : findDraftUser.email
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser)
                        }
                      }
                    }
                  }
                }
              } else {
                cekCC = 'bukan persetujuan'
                for (let i = 0; i < arrCc.length; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      name: arrCc[i]
                    }
                  })
                  if (findLevel && findLevel.type === 'area') {
                    const findDataUser = await user.findAll({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    const findRoleUser = await role_user.findAll({
                      where: {
                        id_role: findLevel.nomor
                      },
                      include: [
                        {
                          model: user,
                          as: 'detail_user'
                        },
                        {
                          model: role,
                          as: 'detail_role'
                        }
                      ]
                    })
                    const dataRole = []
                    for (let i = 0; i < findRoleUser.length; i++) {
                      if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                        dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                      }
                    }
                    const findDraftUser = [
                      ...findDataUser,
                      ...dataRole
                    ]
                    if (findDraftUser) {
                      for (let i = 0; i < findDraftUser.length; i++) {
                        const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                        const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        }
                      }
                    }
                  } else if (findLevel && findLevel.type !== 'area') {
                    const findDraftUser = await user.findOne({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    if (findDraftUser) {
                      temp.push(findDraftUser)
                    }
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                let arr = null
                console.log(findApp)
                for (let i = 0; i < findApp.length; i++) {
                  if (jenis === 'mutasi') {
                    const convIndex = (findApp.length - 1) - parseInt(indexApp === 'first' ? (findApp.length - 1) : indexApp)
                    arr = convIndex + 1
                    const findLevel = await role.findOne({
                      where: {
                        name: (findApp[arr].jabatan === roleAos && jenis === 'mutasi' && findTrans.kode_plant_rec.length > 4) ? roleHo : findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  } else if (findRole.name === findApp[i].jabatan) {
                    arr = i + 1
                    const findLevel = await role.findOne({
                      where: {
                        name: (findApp[arr].jabatan === roleAos && jenis === 'mutasi' && findTrans.kode_plant_rec.length > 4) ? roleHo : findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  } else if (parseInt(findRole.nomor) === 2 && jenis === 'persetujuan') {
                    arr = 0
                    const findLevel = await role.findOne({
                      where: {
                        name: findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  } else if (jenis === 'persetujuan') {
                    const convIndex = (findApp.length - 1) - parseInt(indexApp === 'first' ? (findApp.length) : indexApp)
                    arr = convIndex + 1
                    const findLevel = await role.findOne({
                      where: {
                        name: findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  const cekName = []
                  if (findUser.length > 0) {
                    if (jenis === 'mutasi' && findApp[arr].struktur === 'penerima') {
                      const findArea = await depo.findOne({
                        where: {
                          kode_plant: findTrans.kode_plant_rec
                        }
                      })
                      const listUser = Object.values(findArea.dataValues)
                      let toMail = null
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        cekName.push(findName)
                        if (cekLevel === 9) {
                          const cekBm = findArea.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findArea.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findArea.nama_om.toString().toLowerCase() === findName.toLowerCase() || findArea.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findArea.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findArea.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            toMail = findUser[i]
                          }
                        } else {
                          if (listUser.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            toMail = findUser[i]
                          }
                        }
                      }
                      if (toMail !== null) {
                        if (findDraft) {
                          return response(res, 'success get draft email area', { from: name, to: toMail, cc: temp, result: findDraft, findDepo })
                        } else {
                          return response(res, 'failed get emai7l', { toMail, findUser, listUser, cekName }, 404, false)
                        }
                      } else {
                        return response(res, 'failed get emai6llll', { toMail, findUser, listUser, cekName }, 404, false)
                      }
                    } else {
                      let toMail = null
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        cekName.push(findName)
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm) {
                            toMail = findUser[i]
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            toMail = findUser[i]
                          }
                        }
                      }
                      if (toMail !== null) {
                        if (findDraft) {
                          return response(res, 'success get draft email area', { from: name, to: toMail, cc: temp, result: findDraft, findDepo, noLevel, findRole, findApp })
                        } else {
                          return response(res, 'failed get emai7l', { toMail, findUser, listName, cekName }, 404, false)
                        }
                      } else {
                        return response(res, 'failed get emai6llll', { toMail, findUser, listName, cekName }, 404, false)
                      }
                    }
                  } else {
                    return response(res, 'failed get emai5l', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email nasional', { from: name, to: findUser, cc: temp, result: findDraft, findDepo, noLevel, cekCC, listData })
                  } else {
                    return response(res, 'failed get emai4l1', { findUser, noLevel }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get emai1l not found cc email', { temp, listName, findDepo }, 404, false)
              }
            } else {
              return response(res, 'failed get emai2l', { findDraft }, 404, false)
            }
          } else {
            return response(res, 'failed get emai3l', { findApp }, 404, false)
          }
        } else if (tipe === 'full approve') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: tipe },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const firstArrCc = findDraft.cc.split(',')
            const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
            if (jenis === 'persetujuan') {
              for (let x = 0; x < listData.length; x++) {
                const findDepo = await depo.findOne({
                  where: {
                    kode_plant: listData[x]
                  },
                  attributes: {
                    exclude: ['nama_pic_4', 'nama_pic_3']
                  }
                })
                const listName = Object.values(findDepo.dataValues)
                for (let i = 0; i < arrCc.length; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      name: arrCc[i]
                    }
                  })
                  if (findLevel && findLevel.type === 'area') {
                    const findDataUser = await user.findAll({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    const findRoleUser = await role_user.findAll({
                      where: {
                        id_role: findLevel.nomor
                      },
                      include: [
                        {
                          model: user,
                          as: 'detail_user'
                        },
                        {
                          model: role,
                          as: 'detail_role'
                        }
                      ]
                    })
                    const dataRole = []
                    for (let i = 0; i < findRoleUser.length; i++) {
                      if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                        dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                      }
                    }
                    const findDraftUser = [
                      ...findDataUser,
                      ...dataRole
                    ]
                    if (findDraftUser) {
                      for (let i = 0; i < findDraftUser.length; i++) {
                        const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                        const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        }
                      }
                    }
                  } else if (findLevel && findLevel.type !== 'area') {
                    const findDraftUser = await user.findOne({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    if (findDraftUser) {
                      const findName = findDraftUser.fullname === null ? '' : findDraftUser.fullname
                      const findEmail = findDraftUser.email === null ? '' : findDraftUser.email
                      const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                      if (cekTemp === undefined) {
                        temp.push(findDraftUser)
                      }
                    }
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                const tipeStat = cekLevel
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    const toMail = []
                    for (let x = 0; x < listData.length; x++) {
                      const findDepo = await depo.findOne({
                        where: {
                          kode_plant: listData[x]
                        },
                        attributes: {
                          exclude: ['nama_pic_4', 'nama_pic_3']
                        }
                      })
                      const listName = Object.values(findDepo.dataValues)
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        const findKode = findUser[i].kode_plant === null ? '' : findUser[i].kode_plant
                        if (noLevel.nomor === 5) {
                          if (findDepo.kode_plant === findKode && (findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase())) {
                            const cekTo = toMail.find(item => (item.fullname === findUser[i].fullname))
                            if (cekTo === undefined) {
                              toMail.push(findUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTo = toMail.find(item => (item.fullname === findUser[i].fullname))
                            if (cekTo === undefined) {
                              toMail.push(findUser[i])
                            }
                          }
                        }
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 12 king', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 reject 1', { temp }, 404, false)
              }
            } else {
              for (let i = 0; i < arrCc.length; i++) {
                const findLevel = await role.findOne({
                  where: {
                    name: arrCc[i]
                  }
                })
                if (findLevel && findLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: findLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findDraftUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findDraftUser) {
                    for (let i = 0; i < findDraftUser.length; i++) {
                      const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                      const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                      if (cekLevel === 9) {
                        const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                        if (cekBm || cekOm || cekAos) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      } else {
                        if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      }
                    }
                  }
                } else if (findLevel && findLevel.type !== 'area') {
                  const findDraftUser = await user.findOne({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findDraftUser) {
                    temp.push(findDraftUser)
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                // const tempStat = findTrans.status_transaksi
                // const cekData = findAllTrans.find(({stat_skb}) => stat_skb === 'ya') === undefined ? 'ya' : 'no' // eslint-disable-line
                // const tipeStat = tempStat === 2 ? 2 : 5
                // const tipeStat = cekData === 'ya' ? 2 : 4
                // const tipeStat = jenis === 'pengadaan' && findTrans.kategori === 'return' ? 2 : jenis === 'pengadaan' ? 8 : jenis === 'mutasi' && findTrans.isbudget === 'ya' ? 8 : 2
                const tipeStat = jenis === 'pengadaan' ? 8 : jenis === 'mutasi' && findAllTrans.find(item => item.isbudget === 'ya') !== undefined ? 8 : jenis === 'disposal' ? 32 : 2
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    let toMail = null
                    for (let i = 0; i < findUser.length; i++) {
                      const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                      const findEmail = findUser[i].email === null ? '' : findUser[i].email
                      if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                        toMail = findUser[i]
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 1 king full approve', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 full approve', { temp }, 404, false)
              }
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'reject') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: tipe },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const firstArrCc = findDraft.cc.split(',')
            const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
            if (jenis === 'persetujuan') {
              for (let x = 0; x < listData.length; x++) {
                const findDepo = await depo.findOne({
                  where: {
                    kode_plant: listData[x]
                  },
                  attributes: {
                    exclude: ['nama_pic_4', 'nama_pic_3']
                  }
                })
                const listName = Object.values(findDepo.dataValues)
                for (let i = 0; i < arrCc.length; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      name: arrCc[i]
                    }
                  })
                  if (findLevel && findLevel.type === 'area') {
                    const findDataUser = await user.findAll({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    const findRoleUser = await role_user.findAll({
                      where: {
                        id_role: findLevel.nomor
                      },
                      include: [
                        {
                          model: user,
                          as: 'detail_user'
                        },
                        {
                          model: role,
                          as: 'detail_role'
                        }
                      ]
                    })
                    const dataRole = []
                    for (let i = 0; i < findRoleUser.length; i++) {
                      if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                        dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                      }
                    }
                    const findDraftUser = [
                      ...findDataUser,
                      ...dataRole
                    ]
                    if (findDraftUser) {
                      for (let i = 0; i < findDraftUser.length; i++) {
                        const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                        const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        }
                      }
                    }
                  } else if (findLevel && findLevel.type !== 'area') {
                    const findDraftUser = await user.findOne({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    if (findDraftUser) {
                      const findName = findDraftUser.fullname === null ? '' : findDraftUser.fullname
                      const findEmail = findDraftUser.email === null ? '' : findDraftUser.email
                      const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                      if (cekTemp === undefined) {
                        temp.push(findDraftUser)
                      }
                    }
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                const tipeStat = cekLevel
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    const toMail = []
                    for (let x = 0; x < listData.length; x++) {
                      const findDepo = await depo.findOne({
                        where: {
                          kode_plant: listData[x]
                        },
                        attributes: {
                          exclude: ['nama_pic_4', 'nama_pic_3']
                        }
                      })
                      const listName = Object.values(findDepo.dataValues)
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        const findKode = findUser[i].kode_plant === null ? '' : findUser[i].kode_plant
                        if (noLevel.nomor === 5) {
                          if (findDepo.kode_plant === findKode && (findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase())) {
                            toMail.push(findUser[i])
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            toMail.push(findUser[i])
                          }
                        }
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        const dataRes = {
                          ...findDraft.dataValues,
                          message: 'Transaksi berikut telah dibatalkan'
                        }
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: typeReject === 'pembatalan' ? dataRes : findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 12 king', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 reject 2', { temp }, 404, false)
              }
            } else {
              const temp = []
              const firstArrCc = findDraft.cc.split(',')
              const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
              for (let i = 0; i < arrCc.length; i++) {
                const findLevel = await role.findOne({
                  where: {
                    name: arrCc[i]
                  }
                })
                if (findLevel && findLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: findLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findDraftUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findDraftUser) {
                    for (let i = 0; i < findDraftUser.length; i++) {
                      const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                      const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                      if (jenis === 'user') {
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser[i])
                        }
                      } else if (cekLevel === 9) {
                        const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                        if (cekBm || cekOm || cekAos) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      } else {
                        if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      }
                    }
                  }
                } else if (findLevel && findLevel.type !== 'area') {
                  const findDraftUser = await user.findOne({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findDraftUser) {
                    temp.push(findDraftUser)
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                const tipeStat = jenis === 'user' ? 50 : cekLevel
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    let toMail = null
                    for (let i = 0; i < findUser.length; i++) {
                      const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                      const findEmail = findUser[i].email === null ? '' : findUser[i].email
                      const findKode = findUser[i].kode_plant === null ? '' : findUser[i].kode_plant
                      if (noLevel.nomor === 5) {
                        if (findDepo.kode_plant === findKode && (findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase())) {
                          toMail = findUser[i]
                        }
                      } else {
                        if (listName.find(e => e && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                          toMail = findUser[i]
                        }
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        const dataRes = {
                          ...findDraft.dataValues,
                          message: 'Transaksi berikut telah dibatalkan'
                        }
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: typeReject === 'pembatalan' ? dataRes : findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 12 king', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      [Op.and]: [
                        jenis === 'user' ? { id: findTrans.id } : { user_level: noLevel.nomor }
                      ],
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 reject 3', { temp }, 404, false)
              }
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'revisi') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: 'submit' },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const firstArrCc = findDraft.cc.split(',')
            const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
            for (let i = 0; i < arrCc.length; i++) {
              const findLevel = await role.findOne({
                where: {
                  name: arrCc[i]
                }
              })
              if (findLevel && findLevel.type === 'area') {
                const findDataUser = await user.findAll({
                  where: {
                    user_level: findLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                const findRoleUser = await role_user.findAll({
                  where: {
                    id_role: findLevel.nomor
                  },
                  include: [
                    {
                      model: user,
                      as: 'detail_user'
                    },
                    {
                      model: role,
                      as: 'detail_role'
                    }
                  ]
                })
                const dataRole = []
                for (let i = 0; i < findRoleUser.length; i++) {
                  if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                    dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                  }
                }
                const findDraftUser = [
                  ...findDataUser,
                  ...dataRole
                ]
                if (findDraftUser) {
                  for (let i = 0; i < findDraftUser.length; i++) {
                    const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                    const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                    if (cekLevel === 9) {
                      const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                      const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                      const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                      if (cekBm || cekOm || cekAos) {
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser[i])
                        }
                      }
                    } else {
                      if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser[i])
                        }
                      }
                    }
                  }
                }
              } else if (findLevel && findLevel.type !== 'area') {
                const findDraftUser = await user.findOne({
                  where: {
                    user_level: findLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findDraftUser) {
                  temp.push(findDraftUser)
                }
              }
            }
            if (temp.length > 0) {
              let noLevel = null
              const tipeStat = parseInt(findTrans.user_reject)
              for (let i = 0; i < 1; i++) {
                const findLevel = await role.findOne({
                  where: {
                    nomor: tipeStat
                  }
                })
                if (findLevel) {
                  noLevel = findLevel
                }
              }
              if (noLevel.type === 'area') {
                const findDataUser = await user.findAll({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                const findRoleUser = await role_user.findAll({
                  where: {
                    id_role: noLevel.nomor
                  },
                  include: [
                    {
                      model: user,
                      as: 'detail_user'
                    },
                    {
                      model: role,
                      as: 'detail_role'
                    }
                  ]
                })
                const dataRole = []
                for (let i = 0; i < findRoleUser.length; i++) {
                  if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                    dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                  }
                }
                const findUser = [
                  ...findDataUser,
                  ...dataRole
                ]
                if (findUser.length > 0) {
                  let toMail = null
                  for (let i = 0; i < findUser.length; i++) {
                    const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                    const findEmail = findUser[i].email === null ? '' : findUser[i].email
                    if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                      toMail = findUser[i]
                    }
                  }
                  if (toMail !== null) {
                    if (findDraft) {
                      return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                    } else {
                      return response(res, 'failed get email 2', { toMail }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 13 king', { toMail, findUser, listName }, 404, false)
                  }
                } else {
                  return response(res, 'failed get email 0', { findUser }, 404, false)
                }
              } else {
                const findUser = await user.findOne({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findUser) {
                  return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                } else {
                  return response(res, 'failed get email5', { findUser }, 404, false)
                }
              }
            } else {
              return response(res, 'failed get email4 revisi', { temp }, 404, false)
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'reminder') {
          const findApp = await ttd.findAll({
            where: {
              no_doc: no
            }
          })
          if (findApp.length > 0) {
            const findDraft = await tempmail.findOne({
              where: {
                [Op.and]: [
                  { type: 'submit' },
                  { menu: menu }
                ],
                [Op.or]: [
                  { access: { [Op.like]: '%all' } },
                  { access: { [Op.like]: `%${kode}` } }
                ]
              }
            })
            if (findDraft) {
              const temp = []
              const firstArrCc = findDraft.cc.split(',')
              const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
              for (let i = 0; i < arrCc.length; i++) {
                const findLevel = await role.findOne({
                  where: {
                    name: arrCc[i]
                  }
                })
                if (findLevel && findLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: findLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findDraftUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findDraftUser) {
                    for (let i = 0; i < findDraftUser.length; i++) {
                      const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                      const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                      if (cekLevel === 9) {
                        const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                        if (cekBm || cekOm || cekAos) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      } else {
                        if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      }
                    }
                  }
                } else if (findLevel && findLevel.type !== 'area') {
                  const findDraftUser = await user.findOne({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findDraftUser) {
                    temp.push(findDraftUser)
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                let arr = null
                for (let i = 0; i < findApp.length; i++) {
                  if (findRole.name === findApp[i].jabatan) {
                    arr = i
                    const findLevel = await role.findOne({
                      where: {
                        name: findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  const cekName = []
                  if (findUser.length > 0) {
                    let toMail = null
                    for (let i = 0; i < findUser.length; i++) {
                      const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                      const findEmail = findUser[i].email === null ? '' : findUser[i].email
                      cekName.push(findName)
                      if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                        toMail = findUser[i]
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        return response(res, 'success get draft email area', { from: name, to: toMail, cc: temp, result: findDraft, findDepo })
                      } else {
                        return response(res, 'failed get emai7l', { toMail, findUser, listName, cekName }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get emai6llll', { toMail, findUser, listName, cekName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get emai5l', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email nasional', { from: name, to: findUser, cc: temp, result: findDraft, findDepo })
                  } else {
                    return response(res, 'failed get emai4l 2', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get emai1l', { temp }, 404, false)
              }
            } else {
              return response(res, 'failed get emai2l', { findDraft }, 404, false)
            }
          } else {
            return response(res, 'failed get emai3l', { findApp }, 404, false)
          }
        }
      } else {
        return response(res, 'failed get email 1', { findRole, findDepo, findTrans, noTrans }, 404, false)
      }
    } catch (error) {
      const stackLines = error.stack ? error.stack.split('\n') : ['', '']
      const errorLine = stackLines ? stackLines[1] : ''
      return response(res, error.message, { errorLine }, 500, false)
    }
  },
  draftEmailHo: async (req, res) => {
    try {
      const name = req.user.name
      const level = req.user.level
      const { no, kode, tipe, menu, jenis, typeReject, indexApp, listData } = req.body
      const transaksi = jenis === 'pengadaan'
        ? pengadaan : (jenis === 'disposal' || jenis === 'persetujuan') // eslint-disable-line
          ? disposal : jenis === 'mutasi'                               // eslint-disable-line
            ? mutasi : jenis === 'user'                                 // eslint-disable-line
              ? user : stock                                            // eslint-disable-line

      const noTrans = jenis === 'pengadaan'
        ? { no_pengadaan: no } : jenis === 'disposal'     // eslint-disable-line
          ? { no_disposal: no } : jenis === 'persetujuan' // eslint-disable-line
            ? { no_persetujuan: no } : jenis === 'mutasi' // eslint-disable-line
              ? { no_mutasi: no } : jenis === 'user'      // eslint-disable-line
                ? { mpn_number: no } : { no_stock: no }   // eslint-disable-line

      const findAllRole = await role.findAll()

      const roleHo = findAllRole.find(item => parseInt(item.nomor) === 9) ? findAllRole.find(item => parseInt(item.nomor) === 9).name : ''
      const roleAos = findAllRole.find(item => parseInt(item.nomor) === 5) ? findAllRole.find(item => parseInt(item.nomor) === 5).name : ''
      const findTrans = await transaksi.findOne({
        where: {
        // noTrans,
          [Op.and]: [
            noTrans,
            tipe === 'revisi' ? { [Op.not]: { user_reject: null } } : { [Op.not]: { id: null } }
          ]
        }
      })

      const findUserLevel = await user.findOne({
        where: {
          id: findTrans.id_applicant,
          [Op.or]: [
            { status: { [Op.ne]: 'inactive' } },
            { status: { [Op.is]: null } }
          ]
        }
      })

      const cekLevel = findUserLevel.user_level

      const findAllTrans = await transaksi.findAll({
        where: {
          [Op.and]: [
            noTrans
          ]
        }
      })
      const findRole = await role.findOne({
        where: {
          nomor: level
        }
      })

      const findDetail = await detail_item.findOne({
        where: {
          pengadaan_id: findTrans.id
        }
      })

      const costCtr = findDetail.cost_center.split('-')[1]

      const findDepo = await depo.findOne({
        where: {
          cost_center: costCtr
        },
        attributes: {
          exclude: ['nama_pic_4', 'nama_pic_3']
        }
      })

      if (findRole && findTrans && findAllTrans.length > 0) {
        const listName = Object.values(findDepo.dataValues)
        if (tipe === 'submit') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: tipe },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const arrLevel = []
            for (let i = 0; i < 1; i++) {
              const findDraftUser = await user.findOne({
                where: {
                  id: findTrans.id_applicant,
                  [Op.or]: [
                    { status: { [Op.ne]: 'inactive' } },
                    { status: { [Op.is]: null } }
                  ]
                },
                include: [
                  {
                    model: role,
                    as: 'role'
                  }
                ]
              })
              if (findDraftUser) {
                temp.push(findDraftUser)
              }
            }
            if (temp.length > 0) {
              let noLevel = null
              const cek1 = (parseInt(findTrans.status_form) === 1 && jenis === 'disposal')
              const cek2 = (parseInt(findTrans.status_form) === 1 || parseInt(findTrans.status_form) === 9 || (parseInt(findTrans.status_form) === 4 && jenis === 'mutasi'))
              const cek3 = (parseInt(findTrans.status_form) === 26 && jenis === 'disposal')
              const cekEksSell = (parseInt(findTrans.status_form) === 4 && jenis === 'disposal' && findTrans.nilai_jual !== '0')
              const cekEksDispose = (parseInt(findTrans.status_form) === 4 && jenis === 'disposal' && findTrans.nilai_jual === '0')
              const cekTax = (parseInt(findTrans.status_form) === 5 && jenis === 'disposal')
              const cekFinal = (parseInt(findTrans.status_form) === 7 && jenis === 'disposal')
              const cekUser = parseInt(level) === 50 && jenis === 'user'
              const cekUserVerif = parseInt(level) === 1 && jenis === 'user'
              const tipeStat = cek1 ? 6 : cekEksSell ? 3 : cekEksDispose ? 5 : cekTax ? 4 : cek2 || cek3 || cekFinal ? cekLevel : cekUser ? 32 : cekUserVerif ? 50 : 2
              // const tipeStat = 5
              for (let i = 0; i < 1; i++) {
                const findLevel = await role.findOne({
                  where: {
                    nomor: tipeStat
                  }
                })
                if (findLevel) {
                  noLevel = findLevel
                }
              }
              if (noLevel.type === 'area') {
                const findDataUser = await user.findAll({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                const findRoleUser = await role_user.findAll({
                  where: {
                    id_role: noLevel.nomor
                  },
                  include: [
                    {
                      model: user,
                      as: 'detail_user'
                    },
                    {
                      model: role,
                      as: 'detail_role'
                    }
                  ]
                })
                const dataRole = []
                for (let i = 0; i < findRoleUser.length; i++) {
                  if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                    dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                  }
                }
                const findUser = [
                  ...findDataUser,
                  ...dataRole
                ]
                if (findUser.length > 0) {
                  let toMail = null
                  for (let i = 0; i < findUser.length; i++) {
                    const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                    const findEmail = findUser[i].email === null ? '' : findUser[i].email
                    if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                      toMail = findUser[i]
                    }
                  }
                  if (toMail !== null) {
                    if (findDraft) {
                      return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                    } else {
                      return response(res, 'failed get email 2', { toMail }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 1 king submit', { toMail, findUser, listName }, 404, false)
                  }
                } else {
                  return response(res, 'failed get email 0', { findUser }, 404, false)
                }
              } else {
                const findUser = await user.findOne({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findUser) {
                  return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                } else {
                  return response(res, 'failed get email5', { findUser }, 404, false)
                }
              }
            } else {
              return response(res, 'failed get email4 submit', { temp, arrLevel }, 404, false)
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'approve') {
          const findApp = await ttd.findAll({
            where: {
              no_doc: no
            }
          })
          if (findApp.length > 0) {
            const findDraft = await tempmail.findOne({
              where: {
                [Op.and]: [
                  { type: { [Op.like]: `%${tipe}` } },
                  { menu: { [Op.like]: `%${menu}` } }
                ],
                [Op.or]: [
                  { access: { [Op.like]: '%all' } },
                  { access: { [Op.like]: `%${kode}` } }
                ]
              }
            })
            if (findDraft) {
              const temp = []
              const firstArrCc = findDraft.cc.split(',')
              const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
              let cekCC = ''
              if (jenis === 'persetujuan') {
                cekCC = 'persetujuan'
                for (let x = 0; x < listData.length; x++) {
                  const findDepo = await depo.findOne({
                    where: {
                      kode_plant: listData[x]
                    },
                    attributes: {
                      exclude: ['nama_pic_4', 'nama_pic_3']
                    }
                  })
                  const listName = Object.values(findDepo.dataValues)
                  for (let j = 0; j < arrCc.length; j++) {
                    const findLevel = await role.findOne({
                      where: {
                        name: arrCc[j]
                      }
                    })
                    if (findLevel && findLevel.type === 'area') {
                      const findDataUser = await user.findAll({
                        where: {
                          user_level: findLevel.nomor,
                          [Op.or]: [
                            { status: { [Op.ne]: 'inactive' } },
                            { status: { [Op.is]: null } }
                          ]
                        },
                        include: [
                          {
                            model: role,
                            as: 'role'
                          }
                        ]
                      })
                      const findRoleUser = await role_user.findAll({
                        where: {
                          id_role: findLevel.nomor
                        },
                        include: [
                          {
                            model: user,
                            as: 'detail_user'
                          },
                          {
                            model: role,
                            as: 'detail_role'
                          }
                        ]
                      })
                      const dataRole = []
                      for (let y = 0; y < findRoleUser.length; y++) {
                        if (findRoleUser[y].detail_user !== undefined && findRoleUser[y].detail_user !== null && findRoleUser[y].detail_user.dataValues !== undefined && findRoleUser[y].detail_user.dataValues !== null) {
                          dataRole.push({ ...findRoleUser[y].detail_user.dataValues, role: findRoleUser[y].detail_role })
                        }
                      }
                      const findDraftUser = [
                        ...findDataUser,
                        ...dataRole
                      ]
                      if (findDraftUser) {
                        for (let i = 0; i < findDraftUser.length; i++) {
                          const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                          const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                          if (cekLevel === 9) {
                            const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                            const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                            const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                            if (cekBm || cekOm || cekAos) {
                              const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                              if (cekTemp === undefined) {
                                temp.push(findDraftUser[i])
                              }
                            }
                          } else {
                            if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                              const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                              if (cekTemp === undefined) {
                                temp.push(findDraftUser[i])
                              }
                            }
                          }
                        }
                      }
                    } else if (findLevel && findLevel.type !== 'area') {
                      const findDraftUser = await user.findOne({
                        where: {
                          user_level: findLevel.nomor,
                          [Op.or]: [
                            { status: { [Op.ne]: 'inactive' } },
                            { status: { [Op.is]: null } }
                          ]
                        },
                        include: [
                          {
                            model: role,
                            as: 'role'
                          }
                        ]
                      })
                      if (findDraftUser) {
                        const findName = findDraftUser.fullname === null ? '' : findDraftUser.fullname
                        const findEmail = findDraftUser.email === null ? '' : findDraftUser.email
                        const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                        if (cekTemp === undefined) {
                          temp.push(findDraftUser)
                        }
                      }
                    }
                  }
                }
              } else {
                cekCC = 'bukan persetujuan'
                for (let i = 0; i < 1; i++) {
                  const findDraftUser = await user.findOne({
                    where: {
                      id: findTrans.id_applicant,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findDraftUser) {
                    temp.push(findDraftUser)
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                let arr = null
                console.log(findApp)
                for (let i = 0; i < findApp.length; i++) {
                  if (jenis === 'mutasi') {
                    const convIndex = (findApp.length - 1) - parseInt(indexApp === 'first' ? (findApp.length - 1) : indexApp)
                    arr = convIndex + 1
                    const findLevel = await role.findOne({
                      where: {
                        name: (findApp[arr].jabatan === roleAos && jenis === 'mutasi' && findTrans.kode_plant_rec.length > 4) ? roleHo : findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  } else if (findRole.name === findApp[i].jabatan) {
                    arr = i + 1
                    const findLevel = await role.findOne({
                      where: {
                        name: (findApp[arr].jabatan === roleAos && jenis === 'mutasi' && findTrans.kode_plant_rec.length > 4) ? roleHo : findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  } else if (parseInt(findRole.nomor) === 2 && jenis === 'persetujuan') {
                    arr = 0
                    const findLevel = await role.findOne({
                      where: {
                        name: findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  } else if (jenis === 'persetujuan') {
                    const convIndex = (findApp.length - 1) - parseInt(indexApp === 'first' ? (findApp.length) : indexApp)
                    arr = convIndex + 1
                    const findLevel = await role.findOne({
                      where: {
                        name: findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                    break
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  const cekName = []
                  if (findUser.length > 0) {
                    if (jenis === 'mutasi' && findApp[arr].struktur === 'penerima') {
                      const findArea = await depo.findOne({
                        where: {
                          kode_plant: findTrans.kode_plant_rec
                        }
                      })
                      const listUser = Object.values(findArea.dataValues)
                      let toMail = null
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        cekName.push(findName)
                        if (cekLevel === 9) {
                          const cekBm = findArea.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findArea.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findArea.nama_om.toString().toLowerCase() === findName.toLowerCase() || findArea.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findArea.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findArea.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            toMail = findUser[i]
                          }
                        } else {
                          if (listUser.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            toMail = findUser[i]
                          }
                        }
                      }
                      if (toMail !== null) {
                        if (findDraft) {
                          return response(res, 'success get draft email area', { from: name, to: toMail, cc: temp, result: findDraft, findDepo })
                        } else {
                          return response(res, 'failed get emai7l', { toMail, findUser, listUser, cekName }, 404, false)
                        }
                      } else {
                        return response(res, 'failed get emai6llll', { toMail, findUser, listUser, cekName }, 404, false)
                      }
                    } else {
                      let toMail = null
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        cekName.push(findName)
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm) {
                            toMail = findUser[i]
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            toMail = findUser[i]
                          }
                        }
                      }
                      if (toMail !== null) {
                        if (findDraft) {
                          return response(res, 'success get draft email area', { from: name, to: toMail, cc: temp, result: findDraft, findDepo, noLevel, findRole, findApp })
                        } else {
                          return response(res, 'failed get emai7l', { toMail, findUser, listName, cekName }, 404, false)
                        }
                      } else {
                        return response(res, 'failed get emai6llll', { toMail, findUser, listName, cekName }, 404, false)
                      }
                    }
                  } else {
                    return response(res, 'failed get emai5l', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email nasional', { from: name, to: findUser, cc: temp, result: findDraft, findDepo, noLevel, cekCC, listData })
                  } else {
                    return response(res, 'failed get emai4l1', { findUser, noLevel }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get emai1l not found cc email', { temp, listName, findDepo }, 404, false)
              }
            } else {
              return response(res, 'failed get emai2l', { findDraft }, 404, false)
            }
          } else {
            return response(res, 'failed get emai3l', { findApp }, 404, false)
          }
        } else if (tipe === 'full approve') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: tipe },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const firstArrCc = findDraft.cc.split(',')
            const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
            if (jenis === 'persetujuan') {
              for (let x = 0; x < listData.length; x++) {
                const findDepo = await depo.findOne({
                  where: {
                    kode_plant: listData[x]
                  },
                  attributes: {
                    exclude: ['nama_pic_4', 'nama_pic_3']
                  }
                })
                const listName = Object.values(findDepo.dataValues)
                for (let i = 0; i < arrCc.length; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      name: arrCc[i]
                    }
                  })
                  if (findLevel && findLevel.type === 'area') {
                    const findDataUser = await user.findAll({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    const findRoleUser = await role_user.findAll({
                      where: {
                        id_role: findLevel.nomor
                      },
                      include: [
                        {
                          model: user,
                          as: 'detail_user'
                        },
                        {
                          model: role,
                          as: 'detail_role'
                        }
                      ]
                    })
                    const dataRole = []
                    for (let i = 0; i < findRoleUser.length; i++) {
                      if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                        dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                      }
                    }
                    const findDraftUser = [
                      ...findDataUser,
                      ...dataRole
                    ]
                    if (findDraftUser) {
                      for (let i = 0; i < findDraftUser.length; i++) {
                        const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                        const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        }
                      }
                    }
                  } else if (findLevel && findLevel.type !== 'area') {
                    const findDraftUser = await user.findOne({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    if (findDraftUser) {
                      const findName = findDraftUser.fullname === null ? '' : findDraftUser.fullname
                      const findEmail = findDraftUser.email === null ? '' : findDraftUser.email
                      const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                      if (cekTemp === undefined) {
                        temp.push(findDraftUser)
                      }
                    }
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                const tipeStat = cekLevel
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    const toMail = []
                    for (let x = 0; x < listData.length; x++) {
                      const findDepo = await depo.findOne({
                        where: {
                          kode_plant: listData[x]
                        },
                        attributes: {
                          exclude: ['nama_pic_4', 'nama_pic_3']
                        }
                      })
                      const listName = Object.values(findDepo.dataValues)
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        const findKode = findUser[i].kode_plant === null ? '' : findUser[i].kode_plant
                        if (noLevel.nomor === 5) {
                          if (findDepo.kode_plant === findKode && (findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase())) {
                            const cekTo = toMail.find(item => (item.fullname === findUser[i].fullname))
                            if (cekTo === undefined) {
                              toMail.push(findUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTo = toMail.find(item => (item.fullname === findUser[i].fullname))
                            if (cekTo === undefined) {
                              toMail.push(findUser[i])
                            }
                          }
                        }
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 12 king', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 reject 1', { temp }, 404, false)
              }
            } else {
              for (let i = 0; i < 1; i++) {
                const findDraftUser = await user.findOne({
                  where: {
                    id: findTrans.id_applicant,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findDraftUser) {
                  temp.push(findDraftUser)
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                // const tempStat = findTrans.status_transaksi
                // const cekData = findAllTrans.find(({stat_skb}) => stat_skb === 'ya') === undefined ? 'ya' : 'no' // eslint-disable-line
                // const tipeStat = tempStat === 2 ? 2 : 5
                // const tipeStat = cekData === 'ya' ? 2 : 4
                // const tipeStat = jenis === 'pengadaan' && findTrans.kategori === 'return' ? 2 : jenis === 'pengadaan' ? 8 : jenis === 'mutasi' && findTrans.isbudget === 'ya' ? 8 : 2
                const tipeStat = jenis === 'pengadaan' ? 8 : jenis === 'mutasi' && findAllTrans.find(item => item.isbudget === 'ya') !== undefined ? 8 : jenis === 'disposal' ? 32 : 2
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    let toMail = null
                    for (let i = 0; i < findUser.length; i++) {
                      const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                      const findEmail = findUser[i].email === null ? '' : findUser[i].email
                      if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                        toMail = findUser[i]
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 1 king full approve', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 full approve', { temp }, 404, false)
              }
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'reject') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: tipe },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            const firstArrCc = findDraft.cc.split(',')
            const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
            if (jenis === 'persetujuan') {
              for (let x = 0; x < listData.length; x++) {
                const findDepo = await depo.findOne({
                  where: {
                    kode_plant: listData[x]
                  },
                  attributes: {
                    exclude: ['nama_pic_4', 'nama_pic_3']
                  }
                })
                const listName = Object.values(findDepo.dataValues)
                for (let i = 0; i < arrCc.length; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      name: arrCc[i]
                    }
                  })
                  if (findLevel && findLevel.type === 'area') {
                    const findDataUser = await user.findAll({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    const findRoleUser = await role_user.findAll({
                      where: {
                        id_role: findLevel.nomor
                      },
                      include: [
                        {
                          model: user,
                          as: 'detail_user'
                        },
                        {
                          model: role,
                          as: 'detail_role'
                        }
                      ]
                    })
                    const dataRole = []
                    for (let i = 0; i < findRoleUser.length; i++) {
                      if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                        dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                      }
                    }
                    const findDraftUser = [
                      ...findDataUser,
                      ...dataRole
                    ]
                    if (findDraftUser) {
                      for (let i = 0; i < findDraftUser.length; i++) {
                        const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                        const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                        if (cekLevel === 9) {
                          const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                          const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                          if (cekBm || cekOm || cekAos) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                            if (cekTemp === undefined) {
                              temp.push(findDraftUser[i])
                            }
                          }
                        }
                      }
                    }
                  } else if (findLevel && findLevel.type !== 'area') {
                    const findDraftUser = await user.findOne({
                      where: {
                        user_level: findLevel.nomor,
                        [Op.or]: [
                          { status: { [Op.ne]: 'inactive' } },
                          { status: { [Op.is]: null } }
                        ]
                      },
                      include: [
                        {
                          model: role,
                          as: 'role'
                        }
                      ]
                    })
                    if (findDraftUser) {
                      const findName = findDraftUser.fullname === null ? '' : findDraftUser.fullname
                      const findEmail = findDraftUser.email === null ? '' : findDraftUser.email
                      const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                      if (cekTemp === undefined) {
                        temp.push(findDraftUser)
                      }
                    }
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                const tipeStat = cekLevel
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    const toMail = []
                    for (let x = 0; x < listData.length; x++) {
                      const findDepo = await depo.findOne({
                        where: {
                          kode_plant: listData[x]
                        },
                        attributes: {
                          exclude: ['nama_pic_4', 'nama_pic_3']
                        }
                      })
                      const listName = Object.values(findDepo.dataValues)
                      for (let i = 0; i < findUser.length; i++) {
                        const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                        const findEmail = findUser[i].email === null ? '' : findUser[i].email
                        const findKode = findUser[i].kode_plant === null ? '' : findUser[i].kode_plant
                        if (noLevel.nomor === 5) {
                          if (findDepo.kode_plant === findKode && (findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase())) {
                            toMail.push(findUser[i])
                          }
                        } else {
                          if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                            toMail.push(findUser[i])
                          }
                        }
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        const dataRes = {
                          ...findDraft.dataValues,
                          message: 'Transaksi berikut telah dibatalkan'
                        }
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: typeReject === 'pembatalan' ? dataRes : findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 12 king', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 reject 2', { temp }, 404, false)
              }
            } else {
              const temp = []
              for (let i = 0; i < 1; i++) {
                const findDraftUser = await user.findOne({
                  where: {
                    id: findTrans.id_applicant,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findDraftUser) {
                  temp.push(findDraftUser)
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                const tipeStat = jenis === 'user' ? 50 : cekLevel
                for (let i = 0; i < 1; i++) {
                  const findLevel = await role.findOne({
                    where: {
                      nomor: tipeStat
                    }
                  })
                  if (findLevel) {
                    noLevel = findLevel
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findUser.length > 0) {
                    let toMail = null
                    for (let i = 0; i < findUser.length; i++) {
                      const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                      const findEmail = findUser[i].email === null ? '' : findUser[i].email
                      const findKode = findUser[i].kode_plant === null ? '' : findUser[i].kode_plant
                      if (noLevel.nomor === 5) {
                        if (findDepo.kode_plant === findKode && (findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase())) {
                          toMail = findUser[i]
                        }
                      } else {
                        if (listName.find(e => e && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                          toMail = findUser[i]
                        }
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        const dataRes = {
                          ...findDraft.dataValues,
                          message: 'Transaksi berikut telah dibatalkan'
                        }
                        return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: typeReject === 'pembatalan' ? dataRes : findDraft })
                      } else {
                        return response(res, 'failed get email 2', { toMail }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get email 12 king', { toMail, findUser, listName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 0', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      [Op.and]: [
                        jenis === 'user' ? { id: findTrans.id } : { user_level: noLevel.nomor }
                      ],
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                  } else {
                    return response(res, 'failed get email5', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get email4 reject 3', { temp }, 404, false)
              }
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'revisi') {
          const findDraft = await tempmail.findOne({
            where: {
              [Op.and]: [
                { type: 'submit' },
                { menu: menu }
              ],
              [Op.or]: [
                { access: { [Op.like]: '%all' } },
                { access: { [Op.like]: `%${kode}` } }
              ]
            }
          })
          if (findDraft) {
            const temp = []
            for (let i = 0; i < 1; i++) {
              const findDraftUser = await user.findOne({
                where: {
                  id: findTrans.id_applicant,
                  [Op.or]: [
                    { status: { [Op.ne]: 'inactive' } },
                    { status: { [Op.is]: null } }
                  ]
                },
                include: [
                  {
                    model: role,
                    as: 'role'
                  }
                ]
              })
              if (findDraftUser) {
                temp.push(findDraftUser)
              }
            }
            if (temp.length > 0) {
              let noLevel = null
              const tipeStat = parseInt(findTrans.user_reject)
              for (let i = 0; i < 1; i++) {
                const findLevel = await role.findOne({
                  where: {
                    nomor: tipeStat
                  }
                })
                if (findLevel) {
                  noLevel = findLevel
                }
              }
              if (noLevel.type === 'area') {
                const findDataUser = await user.findAll({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                const findRoleUser = await role_user.findAll({
                  where: {
                    id_role: noLevel.nomor
                  },
                  include: [
                    {
                      model: user,
                      as: 'detail_user'
                    },
                    {
                      model: role,
                      as: 'detail_role'
                    }
                  ]
                })
                const dataRole = []
                for (let i = 0; i < findRoleUser.length; i++) {
                  if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                    dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                  }
                }
                const findUser = [
                  ...findDataUser,
                  ...dataRole
                ]
                if (findUser.length > 0) {
                  let toMail = null
                  for (let i = 0; i < findUser.length; i++) {
                    const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                    const findEmail = findUser[i].email === null ? '' : findUser[i].email
                    if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                      toMail = findUser[i]
                    }
                  }
                  if (toMail !== null) {
                    if (findDraft) {
                      return response(res, 'success get draft email', { from: name, to: toMail, cc: temp, result: findDraft })
                    } else {
                      return response(res, 'failed get email 2', { toMail }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get email 13 king', { toMail, findUser, listName }, 404, false)
                  }
                } else {
                  return response(res, 'failed get email 0', { findUser }, 404, false)
                }
              } else {
                const findUser = await user.findOne({
                  where: {
                    user_level: noLevel.nomor,
                    [Op.or]: [
                      { status: { [Op.ne]: 'inactive' } },
                      { status: { [Op.is]: null } }
                    ]
                  },
                  include: [
                    {
                      model: role,
                      as: 'role'
                    }
                  ]
                })
                if (findUser) {
                  return response(res, 'success get draft email', { from: name, to: findUser, cc: temp, result: findDraft })
                } else {
                  return response(res, 'failed get email5', { findUser }, 404, false)
                }
              }
            } else {
              return response(res, 'failed get email4 revisi', { temp }, 404, false)
            }
          } else {
            return response(res, 'failed get email3', { findDraft }, 404, false)
          }
        } else if (tipe === 'reminder') {
          const findApp = await ttd.findAll({
            where: {
              no_doc: no
            }
          })
          if (findApp.length > 0) {
            const findDraft = await tempmail.findOne({
              where: {
                [Op.and]: [
                  { type: 'submit' },
                  { menu: menu }
                ],
                [Op.or]: [
                  { access: { [Op.like]: '%all' } },
                  { access: { [Op.like]: `%${kode}` } }
                ]
              }
            })
            if (findDraft) {
              const temp = []
              const firstArrCc = findDraft.cc.split(',')
              const arrCc = firstArrCc.filter(item => cekLevel === 5 ? item !== roleHo : cekLevel === 9 && item !== roleAos)
              for (let i = 0; i < arrCc.length; i++) {
                const findLevel = await role.findOne({
                  where: {
                    name: arrCc[i]
                  }
                })
                if (findLevel && findLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: findLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findDraftUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  if (findDraftUser) {
                    for (let i = 0; i < findDraftUser.length; i++) {
                      const findName = findDraftUser[i].fullname === null ? '' : findDraftUser[i].fullname
                      const findEmail = findDraftUser[i].email === null ? '' : findDraftUser[i].email
                      if (cekLevel === 9) {
                        const cekBm = findDepo.nama_bm.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_bm.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekOm = findDepo.nama_om.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_om.toString().toLowerCase() === findEmail.toLowerCase()
                        const cekAos = findDepo.nama_aos.toString().toLowerCase() === findName.toLowerCase() || findDepo.nama_aos.toString().toLowerCase() === findEmail.toLowerCase()
                        if (cekBm || cekOm || cekAos) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      } else {
                        if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                          const cekTemp = temp.find(item => (item.fullname.toString().toLowerCase() === findName.toLowerCase() || item.email.toString().toLowerCase() === findEmail.toLowerCase()))
                          if (cekTemp === undefined) {
                            temp.push(findDraftUser[i])
                          }
                        }
                      }
                    }
                  }
                } else if (findLevel && findLevel.type !== 'area') {
                  const findDraftUser = await user.findOne({
                    where: {
                      user_level: findLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findDraftUser) {
                    temp.push(findDraftUser)
                  }
                }
              }
              if (temp.length > 0) {
                let noLevel = null
                let arr = null
                for (let i = 0; i < findApp.length; i++) {
                  if (findRole.name === findApp[i].jabatan) {
                    arr = i
                    const findLevel = await role.findOne({
                      where: {
                        name: findApp[arr].jabatan
                      }
                    })
                    if (findLevel) {
                      noLevel = findLevel
                    }
                  }
                }
                if (noLevel.type === 'area') {
                  const findDataUser = await user.findAll({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  const findRoleUser = await role_user.findAll({
                    where: {
                      id_role: noLevel.nomor
                    },
                    include: [
                      {
                        model: user,
                        as: 'detail_user'
                      },
                      {
                        model: role,
                        as: 'detail_role'
                      }
                    ]
                  })
                  const dataRole = []
                  for (let i = 0; i < findRoleUser.length; i++) {
                    if (findRoleUser[i].detail_user !== undefined && findRoleUser[i].detail_user !== null && findRoleUser[i].detail_user.dataValues !== undefined && findRoleUser[i].detail_user.dataValues !== null) {
                      dataRole.push({ ...findRoleUser[i].detail_user.dataValues, role: findRoleUser[i].detail_role })
                    }
                  }
                  const findUser = [
                    ...findDataUser,
                    ...dataRole
                  ]
                  const cekName = []
                  if (findUser.length > 0) {
                    let toMail = null
                    for (let i = 0; i < findUser.length; i++) {
                      const findName = findUser[i].fullname === null ? '' : findUser[i].fullname
                      const findEmail = findUser[i].email === null ? '' : findUser[i].email
                      cekName.push(findName)
                      if (listName.find(e => e !== null && (e.toString().toLowerCase() === findName.toLowerCase() || e.toString().toLowerCase() === findEmail.toLowerCase())) !== undefined) {
                        toMail = findUser[i]
                      }
                    }
                    if (toMail !== null) {
                      if (findDraft) {
                        return response(res, 'success get draft email area', { from: name, to: toMail, cc: temp, result: findDraft, findDepo })
                      } else {
                        return response(res, 'failed get emai7l', { toMail, findUser, listName, cekName }, 404, false)
                      }
                    } else {
                      return response(res, 'failed get emai6llll', { toMail, findUser, listName, cekName }, 404, false)
                    }
                  } else {
                    return response(res, 'failed get emai5l', { findUser }, 404, false)
                  }
                } else {
                  const findUser = await user.findOne({
                    where: {
                      user_level: noLevel.nomor,
                      [Op.or]: [
                        { status: { [Op.ne]: 'inactive' } },
                        { status: { [Op.is]: null } }
                      ]
                    },
                    include: [
                      {
                        model: role,
                        as: 'role'
                      }
                    ]
                  })
                  if (findUser) {
                    return response(res, 'success get draft email nasional', { from: name, to: findUser, cc: temp, result: findDraft, findDepo })
                  } else {
                    return response(res, 'failed get emai4l 2', { findUser }, 404, false)
                  }
                }
              } else {
                return response(res, 'failed get emai1l', { temp }, 404, false)
              }
            } else {
              return response(res, 'failed get emai2l', { findDraft }, 404, false)
            }
          } else {
            return response(res, 'failed get emai3l', { findApp }, 404, false)
          }
        }
      } else {
        return response(res, 'failed get email 1', { findRole, findTrans, noTrans }, 404, false)
      }
    } catch (error) {
      const stackLines = error.stack ? error.stack.split('\n') : ['', '']
      const errorLine = stackLines ? stackLines[1] : ''
      return response(res, error.message, { errorLine }, 500, false)
    }
  },
  sendEmail: async (req, res) => {
    try {
      const name = req.user.name
      const fullname = req.user.fullname
      const level = req.user.level
      const { nameTo, to, cc, message, no, tipe, subject, draft, listData, proses, typeEmail } = req.body
      if (typeEmail === 'reminder opname') {
        const findAllTo = await user.findAll({
          where: {
            [Op.and]: [
              {
                [Op.or]: [
                  { user_level: 5 },
                  { user_level: 9 }
                ]
              },
              {
                [Op.or]: [
                  { status: { [Op.ne]: 'inactive' } },
                  { status: { [Op.is]: null } }
                ]
              }
            ]
          }
        })

        const findAllCc = await user.findAll({
          where: {
            [Op.and]: [
              {
                [Op.or]: [
                  { user_level: 7 },
                  { user_level: 12 },
                  { user_level: 27 }
                ]
              },
              {
                [Op.or]: [
                  { status: { [Op.ne]: 'inactive' } },
                  { status: { [Op.is]: null } }
                ]
              }
            ]
          }
        })

        const findRoleCc = await role_user.findAll({
          where: {
            [Op.or]: [
              { id_role: 27 }
            ]
          }
        })

        let toEmail = ''
        let ccEmail = ''

        for (let i = 0; i < findAllTo.length; i++) {
          toEmail += i === (findAllTo.length - 1) ? findAllTo[i].email : `${findAllTo[i].email}, `
        }

        for (let i = 0; i < findAllCc.length; i++) {
          ccEmail += `${findAllCc[i].email}, `
        }

        for (let i = 0; i < findRoleCc.length; i++) {
          const findUser = await user.findOne({
            where: {
              username: findRoleCc[i].username,
              [Op.or]: [
                { status: { [Op.ne]: 'inactive' } },
                { status: { [Op.is]: null } }
              ]
            }
          })
          if (findUser) {
            ccEmail += `${findUser.email}, `
          }
        }

        const today = moment().format('DD-MM-YYYY')
        const monthSubmit = moment().format('MM-YYYY')

        const findClosing = await clossing.findAll({
          where: {
            type_clossing: 'periode'
          }
        })

        const findAllClosing = await clossing.findOne({
          where: {
            type_clossing: 'all'
          }
        })

        // ========== LOGIC BARU: Tentuin finalClosing (periode aktif sekarang) ==========
        let finalClosing = null

        for (let i = 0; i < findClosing.length; i++) {
          const monthClose = moment(findClosing[i].periode).format('MM-YYYY')
          if (monthSubmit === monthClose) {
            const date = `${findClosing[i].start}-${monthClose}`
            if (today >= date) {
              finalClosing = {
                ...findClosing[i].dataValues,
                periodeEmail: `${moment(findClosing[i].periode).format('MMMM YYYY')}`,
                deadlineEmail: `${moment(findClosing[i].periode).add(1, 'month').format('MMMM YYYY')}`
              }
            } else {
              finalClosing = {
                ...findClosing[i].dataValues,
                periode: `${moment().subtract(1, 'month').format('YYYY-MM')}-${findClosing[i].start}`,
                periodeEmail: `${moment().subtract(1, 'month').format('MMMM YYYY')}`,
                deadlineEmail: `${moment().format('MMMM YYYY')}`
              }
            }
          }
        }

        // Kalau ga ada closing spesifik, pake yang 'all'
        if (!finalClosing) {
          const monthClose = moment().format('MM-YYYY')
          if (monthSubmit === monthClose) {
            const date = `${findAllClosing.start}-${monthClose}`
            if (today >= date) {
              finalClosing = {
                ...findAllClosing.dataValues,
                periode: `${moment(date).format('YYYY-MM')}-${findAllClosing.start}`,
                periodeEmail: `${moment().format('MMMM YYYY')}`,
                deadlineEmail: `${moment().add(1, 'month').format('MMMM YYYY')}`
              }
            } else {
              finalClosing = {
                ...findAllClosing.dataValues,
                periode: `${moment().subtract(1, 'month').format('YYYY-MM')}-${findAllClosing.start}`,
                periodeEmail: `${moment().subtract(1, 'month').format('MMMM YYYY')}`,
                deadlineEmail: `${moment().format('MMMM YYYY')}`
              }
            }
          }
        }

        const periodeOpname = finalClosing.periodeEmail.toUpperCase()

        const deadlineOpname = `${finalClosing.end} ${finalClosing.deadlineEmail}`

        const mailOptions = {
          from: 'noreply_aset@pinusmerahabadi.co.id',
          replyTo: 'noreply_aset@pinusmerahabadi.co.id',
          to: `${toEmail}`,
          cc: `${ccEmail}, noreplyofr@gmail.com, yuda.firmansyah@pinusmerahabadi.co.id, neng_rina@pinusmerahabadi.co.id, pmaho_asset1@pinusmerahabadi.co.id, pmaho_asset2@pinusmerahabadi.co.id`,
          // to: 'neng_rina@pinusmerahabadi.co.id',
          // cc: 'pmaho_asset1@pinusmerahabadi.co.id, fahmi_aziz@pinusmerahabadi.co.id, noreplyofr@gmail.com',
          // to: 'noreplyofr@gmail.com',
          // cc: 'fahmi_aziz@pinusmerahabadi.co.id, fahmiazis797@gmail.com',
          subject: `REMINDER OPNAME ASSET ${periodeOpname}`,
          html: `
          <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Reminder Stock Opname Asset</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px 0;">
                  <tr>
                      <td align="center">
                          <!-- Main Container -->
                          <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff;">
                              
                              <!-- Header -->
                              <tr>
                                  <td style="background-color: #c0392b; padding: 40px 30px; text-align: center;">
                                      <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">
                                          🔔 Reminder Stock Opname Asset
                                      </h1>
                                      <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 14px;">
                                          Asset Management PMA
                                      </p>
                                  </td>
                              </tr>

                              <!-- Content -->
                              <tr>
                                  <td style="padding: 40px 30px;">
                                      
                                      <!-- Greeting -->
                                      <p style="margin: 0 0 20px 0; color: #333333; font-size: 16px; line-height: 1.6;">
                                          <strong>Dear All Aos & All PIC Asset HO</strong>
                                      </p>

                                      <p style="margin: 0 0 20px 0; color: #333333; font-size: 16px; line-height: 1.6;">
                                          <strong>cc : All OM, All BM, All Manager</strong>
                                      </p>

                                      <!-- Main Message -->
                                      <p style="margin: 0 0 20px 0; color: #555555; font-size: 15px; line-height: 1.8;">
                                          Dengan hormat, <br><br>
                                          Kami informasikan bahwa periode <strong>Stock Opname Asset</strong> telah tiba sesuai dengan jadwal yang telah ditentukan. 
                                          Kami mohon kerjasamanya untuk segera melakukan stock opname asset di area/depo yang Bapak/Ibu kelola.
                                      </p>

                                      <!-- Info Box -->
                                      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fff5f5; border-left: 4px solid #c0392b; margin: 25px 0;">
                                          <tr>
                                              <td style="padding: 20px;">
                                                  <h3 style="margin: 0 0 15px 0; color: #c0392b; font-size: 16px; font-weight: 600;">
                                                      📋 Detail Informasi
                                                  </h3>
                                                  <table width="100%" cellpadding="5" cellspacing="0">
                                                      <tr>
                                                          <td style="color: #666666; font-size: 14px; width: 40%;">Periode Stock Opname:</td>
                                                          <td style="color: #333333; font-size: 14px; font-weight: 600;">${periodeOpname}</td>
                                                      </tr>
                                                      <tr>
                                                          <td style="color: #666666; font-size: 14px;">Deadline Pengajuan:</td>
                                                          <td style="color: #c0392b; font-size: 14px; font-weight: 600;">${deadlineOpname}</td>
                                                      </tr>
                                                  </table>
                                              </td>
                                          </tr>
                                      </table>

                                      <!-- Instructions -->
                                      <div style="margin: 25px 0;">
                                          <h3 style="margin: 0 0 15px 0; color: #333333; font-size: 16px; font-weight: 600;">
                                              ✅ Langkah-langkah yang perlu dilakukan:
                                          </h3>
                                          <ol style="margin: 0; padding-left: 20px; color: #555555; font-size: 14px; line-height: 1.8;">
                                              <li style="margin-bottom: 10px;">Login ke sistem Asset Management</li>
                                              <li style="margin-bottom: 10px;">Pilih menu <strong>Stock Opname Asset</strong></li>
                                              <li style="margin-bottom: 10px;">Lakukan pengecekan fisik asset di area Anda</li>
                                              <li style="margin-bottom: 10px;">Input data hasil stock opname ke sistem</li>
                                              <li style="margin-bottom: 10px;">Submit pengajuan stock opname sebelum deadline</li>
                                          </ol>
                                      </div>

                                      <!-- Warning Box -->
                                      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fff9e6; border-left: 4px solid #ffc107; margin: 25px 0;">
                                          <tr>
                                              <td style="padding: 15px;">
                                                  <p style="margin: 0; color: #856404; font-size: 13px; line-height: 1.6;">
                                                      ⚠️ <strong>Perhatian:</strong> Pastikan semua asset tercatat dengan benar dan lengkap. 
                                                      Segera hubungi tim Asset Management jika ada kendala atau pertanyaan.
                                                  </p>
                                              </td>
                                          </tr>
                                      </table>

                                      <!-- CTA Button -->
                                      <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                                          <tr>
                                              <td align="center">
                                                  <!--[if mso]>
                                                  <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="https://aset.pinusmerahabadi.co.id" style="height:50px;v-text-anchor:middle;width:250px;" arcsize="50%" strokecolor="#c0392b" fillcolor="#c0392b">
                                                      <w:anchorlock/>
                                                      <center style="color:#ffffff;font-family:sans-serif;font-size:15px;font-weight:600;">🚀 Akses Web Sekarang</center>
                                                  </v:roundrect>
                                                  <![endif]-->
                                                  <!--[if !mso]><!-->
                                                  <a href="https://aset.pinusmerahabadi.co.id" style="display: inline-block; background-color: #c0392b; color: #ffffff; text-decoration: none; padding: 15px 40px; border-radius: 50px; font-weight: 600; font-size: 15px; mso-hide: all;">
                                                      🚀 Akses Web Sekarang
                                                  </a>
                                                  <!--<![endif]-->
                                              </td>
                                          </tr>
                                      </table>

                                      <!-- Closing -->
                                      <p style="margin: 30px 0 10px 0; color: #555555; font-size: 14px; line-height: 1.6;">
                                          Terima kasih atas perhatian dan kerjasamanya.
                                      </p>
                                      <p style="margin: 0; color: #555555; font-size: 14px; line-height: 1.6;">
                                          Hormat kami,<br>
                                          <strong style="color: #333333;">Tim Asset</strong><br>
                                          <span style="color: #999999; font-size: 13px;">PT. Pinus Merah Abadi</span>
                                      </p>

                                  </td>
                              </tr>

                              <!-- Footer -->
                              <tr>
                                  <td style="background-color: #f8f9fa; padding: 25px 30px; border-top: 1px solid #e0e0e0;">
                                      <table width="100%" cellpadding="0" cellspacing="0">
                                          <tr>
                                              <td style="text-align: center;">
                                                  <p style="margin: 0 0 10px 0; color: #999999; font-size: 12px;">
                                                      Email ini dikirim secara otomatis oleh sistem. Mohon tidak membalas email ini.
                                                  </p>
                                                  <p style="margin: 0; color: #999999; font-size: 12px;">
                                                      Untuk informasi lebih lanjut hubungi: <a href="mailto:pmaho_asset1@pinusmerahabadi.co.id" style="color: #c0392b; text-decoration: none;">pmaho_asset1@pinusmerahabadi.co.id</a>
                                                  </p>
                                                  <p style="margin: 15px 0 0 0; color: #cccccc; font-size: 11px;">
                                                      © 2026 Asset Management PMA
                                                  </p>
                                              </td>
                                          </tr>
                                      </table>
                                  </td>
                              </tr>

                          </table>
                      </td>
                  </tr>
              </table>
          </body>
          `
        }
        const sendEmail = await wrapMail.wrapedSendMail(mailOptions)
        if (sendEmail) {
          return response(res, 'success send email', { sendEmail, toEmail, ccEmail, findAllCc, findAllTo, finalClosing })
        } else {
          return response(res, 'gagal kirim email', { sendEmail, toEmail, ccEmail, findAllCc, findAllTo, finalClosing })
        }
      } else {
        const findRole = await role.findOne({
          where: {
            nomor: level
          }
        })
        const findAllRole = await role.findAll()
        if (findRole) {
          const transaksi = tipe === 'pengadaan' ? pengadaan : tipe === 'disposal' || tipe === 'persetujuan' ? disposal : tipe === 'mutasi' ? mutasi : tipe === 'user' ? user : stock
          // const title = tipe === 'ikk' ? 'IKK' : tipe === 'klaim' ? 'Klaim' : 'Operasional'
          const findData = await transaksi.findAll({
            where: {
              [Op.and]: [
                tipe === 'pengadaan'
                ? { no_pengadaan: no } : tipe === 'disposal'      // eslint-disable-line
                  ? { no_disposal: no } : tipe === 'persetujuan'  // eslint-disable-line
                    ? { no_persetujuan: no } : tipe === 'mutasi'  // eslint-disable-line
                      ? { no_mutasi: no }  : tipe === 'user'     // eslint-disable-line
                        ? { mpn_number: no } : { no_stock: no }   // eslint-disable-line
              ]
            }
          })
          if (findData.length > 0) {
            const cekResmail = []
            const dataDraft = draft.result
            const findResmail = await resmail.findOne({
              where: {
                from: name,
                no_transaksi: no,
                [Op.and]: [
                  { type: { [Op.like]: `%${dataDraft.type}` } },
                  { menu: { [Op.like]: `%${dataDraft.menu}` } }
                ]
              }
            })
            const tostr = JSON.stringify(draft.to)
            const ccstr = JSON.stringify(draft.cc)
            if (findResmail) {
              const dataUpdate = {
                from: name,
                to: tostr,
                cc: ccstr,
                no_transaksi: no,
                type: dataDraft.type,
                menu: dataDraft.menu,
                kode_plant: tipe === 'user' ? findData[0].request_kode : findData[0].kode_plant,
                type_trans: tipe,
                subject: subject,
                message: message,
                status: parseInt(findResmail.status) + 1,
                history: `${findResmail.history}, send email by ${name} at ${moment().format('DD/MM/YYYY h:mm:ss a')}`
              }
              const updateRes = await findResmail.update(dataUpdate)
              if (updateRes) {
                cekResmail.push(1)
              }
            } else {
              const dataCreate = {
                from: name,
                to: tostr,
                cc: ccstr,
                no_transaksi: no,
                type: dataDraft.type,
                menu: dataDraft.menu,
                kode_plant: tipe === 'user' ? findData[0].request_kode : findData[0].kode_plant,
                type_trans: tipe,
                subject: subject,
                message: message,
                status: 1,
                history: `send email by ${name} at ${moment().format('DD/MM/YYYY h:mm:ss a')}`
              }
              const createRes = await resmail.create(dataCreate)
              if (createRes) {
                cekResmail.push(1)
              }
            }
            if (cekResmail.length > 0) {
              const cekList = [proses, tipe, listData]
              const cekNon = [proses, tipe, listData]
              let tableTd = ''
              const dataTo = nameTo === undefined ? '' : nameTo
              const subjectFinal = `(${dataTo}) ${subject}`
              let dataTemp = []
              const cekStat = parseInt(findData[0].status_form)
              if (tipe === 'pengadaan' && (cekStat === 8 || cekStat === 9)) {
                dataTemp = await assettemp.findAll({
                  where: {
                    no_pengadaan: no
                  }
                })
              }
              const dataLoop = tipe === 'stock' && proses === 'reminder'
                ? listData.length
                : tipe === 'stock' && proses !== 'reminder'
                  ? 1
                  : tipe === 'pengadaan' && dataTemp.length > 0
                    ? dataTemp.length
                    : findData.length
              for (let i = 0; i < dataLoop; i++) {
                const data = dataTemp.length > 0 ? dataTemp[i] : findData[i]
                let dataDepo = {}
                if (dataTemp.length > 0) {
                  dataDepo = await depo.findOne({
                    where: {
                      kode_plant: dataTemp[i].kode_plant
                    }
                  })
                }
                const dateData = tipe === 'pengadaan' ? data.tglIo : tipe === 'disposal' ? data.tanggalDis : tipe === 'mutasi' ? data.tanggalMut : tipe === 'user' ? data.updatedAt : data.tanggalStock
                const element = dataTemp.length > 0
                  ? `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${findData[0].no_pengadaan}</td>
                      <td>${findData[0].nama}</td>
                      <td>${dataTemp[i].no_asset}</td>
                      <td>${dataDepo.cost_center}</td>
                      <td>${dataTemp[i].no_io}</td>
                      <td>${findData[0].kategori}</td>
                      <td>${findData[0].tipe === 'gudang' ? 'Sewa Gudang' : 'Barang'}</td>
                      <td>${findData[0].price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</td>
                      <td>${findData[0].qty}</td>
                      <td>${findData[0].isAsset === 'false' ? 'Non Aset' : findData[0].isAsset === 'true' ? 'Aset' : 'Belum Teridentifikasi'}</td>
                      <td>${moment(dateData || moment()).format('DD MMMM YYYY')}</td>
                    </tr>`
                  : tipe === 'pengadaan'
                    ? `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${findData[i].no_pengadaan}</td>
                      <td>${findData[i].nama}</td>
                      <td>${findData[i].kategori}</td>
                      <td>${findData[i].tipe === 'gudang' ? 'Sewa Gudang' : 'Barang'}</td>
                      <td>${findData[i].price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</td>
                      <td>${findData[i].qty}</td>
                      <td>${findData[i].isAsset === 'false' ? 'Non Aset' : findData[i].isAsset === 'true' ? 'Aset' : 'Belum Teridentifikasi'}</td>
                      <td>${moment(dateData || moment()).format('DD MMMM YYYY')}</td>
                    </tr>`
                    : tipe === 'stock' && proses !== 'reminder'
                      ? `
                        <tr>
                          <td>1</td>
                          <td>${findData[0].no_stock}</td>
                          <td>${findData[0].kode_plant}</td>
                          <td>${findData[0].area}</td>
                          <td>${moment(findData[0].tanggalStock).format('DD MMMM YYYY')}</td>
                        </tr>`
                      : tipe === 'stock' && proses === 'reminder'
                        ? `
                          <tr>
                            <td>${listData[i].no_asset}</td>
                            <td>${level === 5 || level === 9 ? listData[i].nama_asset : listData[i].deskripsi}</td>
                            <td>${listData[i].merk}</td>
                            <td>${listData[i].satuan}</td>
                            <td>${listData[i].unit}</td>
                            <td>${listData[i].lokasi}</td>
                            <td>${listData[i].status_fisik}</td>
                            <td>${listData[i].kondisi}</td>
                            <td>${listData[i].grouping}</td>
                            <td>${listData[i].keterangan}</td>
                          </tr>`
                        : tipe === 'mutasi'
                          ? `
                            <tr>
                              <td>${findData[i].no_mutasi}</td>
                              <td>${findData[i].no_asset}</td>
                              <td>${findData[i].nama_asset}</td>
                              <td>${findData[i].area}</td>
                              <td>${findData[i].cost_center}</td>
                              <td>${findData[i].area_rec}</td>
                              <td>${findData[i].cost_center_rec}</td>
                              <td>${moment(findData[i].tanggalMut).format('DD MMMM YYYY')}</td>
                            </tr>`
                          : tipe === 'disposal' || tipe === 'persetujuan'
                            ? `
                              <tr>
                                <td>${findData[i].no_disposal}</td>
                                <td>${findData[i].nilai_jual === 0 || findData[i].nilai_jual === '0' ? 'Pemusnahan' : 'Penjualan'}</td>
                                <td>${findData[i].no_asset}</td>
                                <td>${findData[i].nama_asset}</td>
                                <td>${findData[i].cost_center}</td>
                                <td>${findData[i].area}</td>
                                <td>${moment(tipe === 'persetujuan' ? findData[i].date_persetujuan : findData[i].tanggalDis).format('DD MMMM YYYY')}</td>
                              </tr>`
                            : tipe === 'user'
                              ? `
                                  <tr>
                                    <td>${findData[i].username}</td>
                                    <td>${findData[i].fullname}</td>
                                    <td>${findData[i].nik}</td>
                                    <td>${findData[i].mpn_number}</td>
                                    <td>${findData[i].email}</td>
                                    <td>${
                                      findAllRole.find(item => item.nomor == findData[i].request_level) === undefined // eslint-disable-line
                                        ? findData[i].request_level // eslint-disable-line
                                        : findAllRole.find(item => item.nomor == findData[i].request_level).name// eslint-disable-line
} 
                                    </td>
                                    <td>${findData[i].request_kode}</td>
                                    <td>${moment().format('DD MMMM YYYY')}</td>
                                  </tr>`
                              : `
                                <tr>
                                  <th>${findData[i].no_transaksi}</th>
                                  <th>${findData[i].cost_center}</th>
                                  <th>${findData[i].area}</th>
                                  <th>${findData[i].no_coa}</th>
                                  <th>${findData[i].sub_coa}</th>
                                  <th>${findData[i].keterangan || findData[i].uraian}</th>
                                  <th>${moment(dateData || moment()).format('DD MMMM YYYY')}</th>
                                </tr>`
                tableTd = tableTd + element
                cekNon.push(data)
              // }
              }
              const tabletr = dataTemp.length > 0
                ? `
                <tr>
                  <th>No</th>
                  <th>NO.AJUAN</th>
                  <th>NAMA ASSET</th>
                  <th>NO ASSET</th>
                  <th>COST CENTER</th>
                  <th>NO IO</th>
                  <th>KATEGORI</th>
                  <th>TIPE</th>
                  <th>PRICE</th>
                  <th>KUANTITAS</th>
                  <th>STATUS ASET</th>
                  <th>TANGGAL AJUAN</th>
              </tr>`
                : tipe === 'pengadaan'
                  ? `
                <tr>
                  <th>No</th>
                  <th>NO.AJUAN</th>
                  <th>NAMA ASSET</th>
                  <th>KATEGORI</th>
                  <th>TIPE</th>
                  <th>PRICE</th>
                  <th>KUANTITAS</th>
                  <th>STATUS ASET</th>
                  <th>TANGGAL AJUAN</th>
              </tr>`
                  : tipe === 'stock' && proses !== 'reminder'
                    ? `
                <tr>
                  <th>No</th>
                  <th>No Stock Opname</th>
                  <th>Kode Area</th>
                  <th>Area</th>
                  <th>Tanggal Stock Opname</th>
                </tr>`
                    : tipe === 'stock' && proses === 'reminder'
                      ? `
                <tr>
                  <th>NO. ASET</th>
                  <th>DESKRIPSI</th>
                  <th>MERK</th>
                  <th>SATUAN</th>
                  <th>UNIT</th>
                  <th>LOKASI</th>
                  <th>STATUS FISIK</th>
                  <th>KONDISI</th>
                  <th>STATUS ASET</th>
                  <th>KETERANGAN</th>
                </tr>`
                      : tipe === 'mutasi'
                        ? `
                  <tr>
                    <th>No Mutasi</th>
                    <th>No Asset</th>
                    <th>Asset description</th>
                    <th>Cabang / Depo</th>
                    <th>Cost Ctr</th>
                    <th>Cabang / Depo Penerima</th>
                    <th>Cost Ctr Penerima</th>
                    <th>TANGGAL AJUAN</th>
                  </tr>`
                        : tipe === 'disposal' || tipe === 'persetujuan'
                          ? `
                    <tr>
                      <th>No Disposal</th>
                      <th>Tipe</th>
                      <th>No Asset</th>
                      <th>Asset description</th>
                      <th>Cost Ctr</th>
                      <th>Cabang / Depo</th>
                      <th>Tgl ${tipe === 'persetujuan' ? 'Persetujuan' : 'Ajuan'}</th>
                    </tr>`
                          : tipe === 'user'
                            ? `
                        <tr>
                          <th>USER NAME</th>
                          <th>FULL NAME</th>
                          <th>NIK</th>
                          <th>MPN NUMBER</th>
                          <th>EMAIL</th>
                          <th>LEVEL</th>
                          <th>KODE</th>
                          <th>TGL REQUEST</th>
                        </tr>`
                            : `
                        <tr>
                          <th>NO.AJUAN</th>
                          <th>COST CENTRE</th>
                          <th>AREA</th>
                          <th>NO.COA</th>
                          <th>JENIS TRANSAKSI</th>
                          <th>KETERANGAN TAMBAHAN</th>
                          <th>TANGGAL AJUAN</th>
                        </tr>`
              const mailOptions = {
                from: 'noreply_aset@pinusmerahabadi.co.id',
                replyTo: 'noreply_aset@pinusmerahabadi.co.id',
                // to: `${to}`,
                // cc: `${cc.split(',')}, noreplyofr@gmail.com, yuda.firmansyah@pinusmerahabadi.co.id, neng_rina@pinusmerahabadi.co.id, pmaho_asset1@pinusmerahabadi.co.id, pmaho_asset2@pinusmerahabadi.co.id`,
                // to: 'neng_rina@pinusmerahabadi.co.id',
                // cc: 'pmaho_asset1@pinusmerahabadi.co.id, fahmi_aziz@pinusmerahabadi.co.id, noreplyofr@gmail.com',
                to: 'noreplyofr@gmail.com',
                cc: 'fahmi_aziz@pinusmerahabadi.co.id, fahmiazis797@gmail.com',
                subject: `${subjectFinal}`,
                html: `
                  <head>
                  <style type="text/css">
                  body {
                      display: flexbox;
                      flex-direction: column;
                  }
                  .tittle {
                      font-size: 15px;
                  }
                  .mar {
                      margin-bottom: 20px;
                  }
                  .mar1 {
                      margin-bottom: 10px;
                  }
                  .foot {
                      margin-top: 20px !important;
                      margin-bottom: 10px !important;
                  }
                  .foot1 {
                      margin-bottom: 50px !important;
                  }
                  .position {
                      display: flexbox;
                      flex-direction: row;
                      justify-content: left;
                      margin-top: 10px !important;
                  }
                  table {
                      font-family: "Lucida Sans Unicode", "Lucida Grande", "Segoe Ui";
                      font-size: 12px;
                  }
                  .demo-table {
                      border-collapse: collapse;
                      font-size: 13px;
                  }
                  .demo-table th, 
                  .demo-table td {
                      border-bottom: 1px solid #e1edff;
                      border-left: 1px solid #e1edff;
                      padding: 7px 17px;
                  }
                  .demo-table th, 
                  .demo-table td:last-child {
                      border-right: 1px solid #e1edff;
                  }
                  .demo-table td:first-child {
                      border-top: 1px solid #e1edff;
                  }
                  .demo-table td:last-child{
                      border-bottom: 0;
                  }
                  caption {
                      caption-side: top;
                      margin-bottom: 10px;
                  }
                  
                  /* Table Header */
                  .demo-table thead th {
                      background-color: #508abb;
                      color: #FFFFFF;
                      border-color: #6ea1cc !important;
                      text-transform: uppercase;
                  }
                  
                  /* Table Body */
                  .demo-table tbody td {
                      color: #353535;
                  }
                  
                  .demo-table tbody tr:nth-child(odd) td {
                      background-color: #f4fbff;
                  }
                  .demo-table tbody tr:hover th,
                  .demo-table tbody tr:hover td {
                      background-color: #ffffa2;
                      border-color: #ffff0f;
                      transition: all .2s;
                  }
              </style>
                  </head>
                  <body>
                      <div class="tittle mar">
                          Dear Bapak/Ibu ${dataTo},
                      </div>
                      <div class="tittle mar1">
                          <div>${message}</div>
                      </div>
                      <br />
                      <br />
                      <div class="position">
                          <table class="demo-table">
                              <thead>
                                  ${tabletr}
                              </thead>
                              <tbody>
                                ${tableTd}
                              </tbody>
                          </table>
                      </div>
                      <a href="https://aset.pinusmerahabadi.co.id/">Klik link berikut untuk akses web asset</a>
                      <br />
                      <br />
                      <div class="tittle foot">
                          Terima kasih,
                      </div>
                      <div class="tittle foot1">
                          Regards,
                      </div>
                      <br />
                      <br />
                      <div class="tittle">
                          ${fullname}
                      </div>
                  </body>
                  `
              }
              const sendEmail = await wrapMail.wrapedSendMail(mailOptions)
              if (sendEmail) {
                return response(res, 'success send email', { sendEmail, cekList, cekNon, subjectFinal })
              } else {
                return response(res, 'gagal kirim email', { sendEmail, cekList, cekNon, subjectFinal })
              }
            } else {
              return response(res, 'failed send email1', { findData }, 404, false)
            }
          } else {
            return response(res, 'failed send email2', { findData }, 404, false)
          }
        } else {
          return response(res, 'failed get email3', { findRole }, 404, false)
        }
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getDetailEmail: async (req, res) => {
    try {
      const id = req.params.id
      const findEmail = await tempmail.findByPk(id)
      if (findEmail) {
        return response(res, 'succes get detail email', { result: findEmail })
      } else {
        return response(res, 'failed get email', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  deleteEmail: async (req, res) => {
    try {
      const id = req.params.id
      const findEmail = await tempmail.findByPk(id)
      if (findEmail) {
        const delEmail = await findEmail.destroy()
        if (delEmail) {
          return response(res, 'succes delete email', { result: findEmail })
        } else {
          return response(res, 'failed destroy email', {}, 404, false)
        }
      } else {
        return response(res, 'failed get email', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  deleteAll: async (req, res) => {
    try {
      const findEmail = await tempmail.findAll()
      if (findEmail) {
        const temp = []
        for (let i = 0; i < findEmail.length; i++) {
          const findDel = await tempmail.findByPk(findEmail[i].id)
          if (findDel) {
            await findDel.destroy()
            temp.push(1)
          }
        }
        if (temp.length > 0) {
          return response(res, 'success delete all', {}, 404, false)
        } else {
          return response(res, 'failed delete all', {}, 404, false)
        }
      } else {
        return response(res, 'failed delete all', {}, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  tesEmail: async (req, res) => {
    try {
      const mailOptions = {
        from: 'noreply_ofr@pinusmerahabadi.co.id',
        replyTo: 'noreply_ofr@pinusmerahabadi.co.id',
        to: 'fahmiazis797@gmail.com',
        cc: 'fahmi_aziz@pinusmerahabadi.co.id, noreplyofr@gmail.com',
        subject: 'TES EMAIL WEB OFR',
        html: `
            <head>
            <style type="text/css">
            body {
                display: flexbox;
                flex-direction: column;
            }
            .tittle {
                font-size: 15px;
            }
            .mar {
                margin-bottom: 20px;
            }
            .mar1 {
                margin-bottom: 10px;
            }
            .foot {
                margin-top: 20px;
                margin-bottom: 10px;
            }
            .foot1 {
                margin-bottom: 50px;
            }
            .position {
                display: flexbox;
                flex-direction: row;
                justify-content: left;
                margin-top: 10px;
            }
            table {
                font-family: "Lucida Sans Unicode", "Lucida Grande", "Segoe Ui";
                font-size: 12px;
            }
            .demo-table {
                border-collapse: collapse;
                font-size: 13px;
            }
            .demo-table th, 
            .demo-table td {
                border-bottom: 1px solid #e1edff;
                border-left: 1px solid #e1edff;
                padding: 7px 17px;
            }
            .demo-table th, 
            .demo-table td:last-child {
                border-right: 1px solid #e1edff;
            }
            .demo-table td:first-child {
                border-top: 1px solid #e1edff;
            }
            .demo-table td:last-child{
                border-bottom: 0;
            }
            caption {
                caption-side: top;
                margin-bottom: 10px;
            }
            
            /* Table Header */
            .demo-table thead th {
                background-color: #508abb;
                color: #FFFFFF;
                border-color: #6ea1cc !important;
                text-transform: uppercase;
            }
            
            /* Table Body */
            .demo-table tbody td {
                color: #353535;
            }
            
            .demo-table tbody tr:nth-child(odd) td {
                background-color: #f4fbff;
            }
            .demo-table tbody tr:hover th,
            .demo-table tbody tr:hover td {
                background-color: #ffffa2;
                border-color: #ffff0f;
                transition: all .2s;
            }
        </style>
            </head>
            <body>
                <div class="tittle mar">
                    TES EMAIL,
                </div>
                <div class="tittle mar1">
                    <div>TES EMAIL WEB OFR</div>
                </div>
                <div class="position">
                    <table class="demo-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>NO.AJUAN</th>
                                <th>COST CENTRE</th>
                                <th>AREA</th>
                                <th>NO.COA</th>
                                <th>JENIS TRANSAKSI</th>
                                <th>KETERANGAN TAMBAHAN</th>
                                <th>TANGGAL AJUAN</th>
                            </tr>
                        </thead>
                        <tbody>
                        </tbody>
                    </table>
                </div>
                <a href="https://aset.pinusmerahabadi.co.id/">Klik link berikut untuk akses web asset</a>
                <div class="tittle foot">
                    Terima kasih,
                </div>
                <div class="tittle foot1">
                    Regards,
                </div>
                <div class="tittle">
                    Admin
                </div>
            </body>
            `
      }
      const sendEmail = await wrapMail.wrapedSendMail(mailOptions)
      if (sendEmail) {
        return response(res, 'success send email', { sendEmail })
      } else {
        return response(res, 'gagal kirim email', { sendEmail }, 404, false)
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  },
  getResmail: async (req, res) => {
    try {
      const name = req.user.name
      const {
        no,
        draft
      } = req.body
      const dataDraft = draft.result
      const findResmail = await resmail.findOne({
        where: {
          from: name,
          no_transaksi: no,
          [Op.and]: [
            { type: { [Op.like]: `%${dataDraft.type}` } },
            { menu: { [Op.like]: `%${dataDraft.menu}` } }
          ]
        }
      })
      if (findResmail) {
        return response(res, 'success get resmail', { result: findResmail })
      } else {
        return response(res, 'failed get resmail', { result: findResmail })
      }
    } catch (error) {
      return response(res, error.message, {}, 500, false)
    }
  }
}
