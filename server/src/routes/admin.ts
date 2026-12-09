import { Router } from 'express'
import { z } from 'zod'
import fs from 'node:fs'
import path from 'node:path'
import { prisma } from '../lib/prisma.js'
import { asyncHandler, AppError } from '../lib/errors.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { resolveUploadPath } from '../lib/upload.js'
import { formatDate, formatRelative } from '../lib/serialize.js'
import { sendMailInBackground } from '../lib/mailer.js'

const router = Router()
router.use(requireAuth, requireRole('admin'))

const statusSchema = z.object({
  status: z.enum(['activo', 'inactivo', 'pendiente', 'rechazado', 'suspendido']),
}).strict()

function normalizeCompanyStatus(estado: string) {
  if (estado === 'activo') return 'Activa'
  if (estado === 'pendiente') return 'Pendiente'
  if (estado === 'rechazado') return 'Rechazada'
  if (estado === 'suspendido' || estado === 'inactivo') return 'Suspendida'
  return estado
}
function normalizeUserStatus(estado: string) {
  if (estado === 'activo') return 'Activo'
  if (estado === 'pendiente') return 'Pendiente'
  if (estado === 'rechazado') return 'Rechazado'
  if (estado === 'suspendido' || estado === 'inactivo') return 'Inactivo'
  return estado
}
function docName(archivo: string) {
  try {
    const clean = (archivo.split('?')[0] || archivo)
    const base = path.basename(clean)
    return base.length > 70 ? base.slice(-70) : base
  } catch { return 'documento' }
}

async function buildUsers(role: string, status: string, q: string) {
  const needle = q.trim().toLowerCase()
  const rows: Array<{ id:number; type:'postulante'|'empresa'|'admin'; name:string; email:string; role:string; status:string; statusRaw:string; createdAt:string; editable:boolean }> = []
  if (role === 'all' || role === 'admin') {
    const admins = await prisma.admin.findMany({ orderBy: { id: 'asc' } })
    for (const a of admins) rows.push({ id:a.id,type:'admin',name:'Administrador',email:a.correo,role:'Administrador',status:normalizeUserStatus(a.estado),statusRaw:a.estado,createdAt:'',editable:false })
  }
  if (role === 'all' || role === 'postulante' || role === 'candidate') {
    const postulantes = await prisma.postulante.findMany({ orderBy: { fechaCreacion: 'desc' } })
    for (const p of postulantes) rows.push({ id:p.id,type:'postulante',name:`${p.nombres} ${p.apellidos}`.trim(),email:p.correo,role:'Candidato',status:normalizeUserStatus(p.estado),statusRaw:p.estado,createdAt:p.fechaCreacion.toISOString(),editable:true })
  }
  if (role === 'all' || role === 'empresa' || role === 'company') {
    const empresas = await prisma.empresa.findMany({ orderBy: { id: 'desc' } })
    for (const e of empresas) rows.push({ id:e.id,type:'empresa',name:e.nombreEmpresa,email:e.correo,role:'Empresa',status:normalizeUserStatus(e.estado),statusRaw:e.estado,createdAt:'',editable:true })
  }
  return rows.filter((r) => {
    if (status && status !== 'all' && r.statusRaw !== status) return false
    if (needle) {
      const hay = `${r.name} ${r.email} ${r.role} ${r.id}`.toLowerCase()
      if (!hay.includes(needle)) return false
    }
    return true
  })
}

router.get('/dashboard', asyncHandler(async (_req, res) => {
  const [postulantes, empresas, admins, activeVacancies, applications, pendingCompanies] = await Promise.all([
    prisma.postulante.count(),
    prisma.empresa.findMany({ include: { _count: { select: { vacantes: true } }, documentos: { orderBy: { fechadecarga: 'desc' } } }, orderBy: { id: 'desc' } }),
    prisma.admin.count(),
    prisma.vacante.count({ where: { estado: 'activo' } }),
    prisma.postulacion.count(),
    prisma.empresa.findMany({ where: { estado: 'pendiente' }, include: { documentos: { orderBy: { fechadecarga: 'desc' } } }, orderBy: { id: 'desc' } }),
  ])
  const activeCompanies = empresas.filter((e) => e.estado === 'activo').length
  const suspendedCompanies = empresas.filter((e) => ['suspendido','inactivo','rechazado'].includes(e.estado)).length
  const pending = empresas.filter((e) => e.estado === 'pendiente').length
  const recentUsers = await prisma.postulante.findMany({ orderBy: { fechaCreacion: 'desc' }, take: 5 })
  const recent = [
    ...recentUsers.map((p) => ({ id: `p-${p.id}`, text: `Nuevo candidato registrado: ${p.nombres} ${p.apellidos}`.trim(), time: formatRelative(p.fechaCreacion), tone: 'primary' })),
    ...empresas.slice(0, 4).map((e) => ({ id: `e-${e.id}`, text: `Empresa ${e.nombreEmpresa} (${e.estado})`, time: '', tone: e.estado === 'pendiente' ? 'warning' : e.estado === 'activo' ? 'success' : 'muted' })),
  ].slice(0, 8)
  res.json({
    stats: { totalUsers: postulantes + empresas.length + admins, candidates: postulantes, companies: empresas.length, admins, activeCompanies, pendingCompanies: pending, suspendedCompanies, activeVacancies, totalApplications: applications, pendingReviews: pending },
    recent,
    pendingCompanies: pendingCompanies.map((e) => ({
      id: e.id, name: e.nombreEmpresa, nit: e.nit, sector: e.sector ?? '', email: e.correo, requestedLabel: 'Pendiente de revisión',
      documents: e.documentos.map((d) => ({ id: d.id, name: docName(d.archivo), fileName: docName(d.archivo), uploadedAt: formatDate(d.fechadecarga), downloadUrl: `/api/admin/companies/${e.id}/documents/${d.id}/download` })),
    })),
  })
}))

router.get('/users', asyncHandler(async (req, res) => {
  const users = await buildUsers(String(req.query.role ?? 'all'), String(req.query.status ?? 'all'), String(req.query.q ?? ''))
  res.json({ users })
}))

router.patch('/users/:type/:id/status', validate(statusSchema), asyncHandler(async (req, res) => {
  const type = String(req.params.type)
  const id = Number(req.params.id)
  const { status } = req.body as { status: string }
  if (!Number.isInteger(id)) throw new AppError(400, 'VALIDATION', 'Id inválido')
  if (type === 'postulante') {
    if (!['activo', 'inactivo'].includes(status)) throw new AppError(400, 'VALIDATION', 'Estado inválido para candidato')
    const user = await prisma.postulante.update({ where: { id }, data: { estado: status } })
    return res.json({ user: { id: user.id, type, status: user.estado } })
  }
  if (type === 'empresa') {
    if (!['activo', 'inactivo', 'pendiente', 'rechazado', 'suspendido'].includes(status)) throw new AppError(400, 'VALIDATION', 'Estado inválido para empresa')
    const company = await prisma.empresa.update({ where: { id }, data: { estado: status } })
    return res.json({ user: { id: company.id, type, status: company.estado } })
  }
  throw new AppError(400, 'VALIDATION', 'Tipo de usuario no editable')
}))

router.get('/companies', asyncHandler(async (req, res) => {
  const status = String(req.query.status ?? 'all')
  const q = String(req.query.q ?? '').trim().toLowerCase()
  const companies = await prisma.empresa.findMany({ include: { _count: { select: { vacantes: true } }, documentos: { orderBy: { fechadecarga: 'desc' } } }, orderBy: { id: 'desc' } })
  const filtered = companies.filter((c) => {
    if (status !== 'all' && c.estado !== status) return false
    if (q) { const hay = `${c.nombreEmpresa} ${c.correo} ${c.nit} ${c.sector ?? ''}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  })
  res.json({ companies: filtered.map((c) => ({ id:c.id,name:c.nombreEmpresa,nit:c.nit,sector:c.sector ?? '',contact:c.correo,telefono:c.telefono ?? '',direccion:c.direccion ?? '',vacancies:c._count.vacantes,status:normalizeCompanyStatus(c.estado),statusRaw:c.estado, documents: c.documentos.map((d) => ({ id:d.id,name:docName(d.archivo),fileName:docName(d.archivo),uploadedAt:formatDate(d.fechadecarga),downloadUrl:`/api/admin/companies/${c.id}/documents/${d.id}/download` })) })) })
}))

router.get('/companies/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) throw new AppError(400, 'VALIDATION', 'Id inválido')
  const c = await prisma.empresa.findUnique({ where: { id }, include: { _count: { select: { vacantes: true } }, documentos: { orderBy: { fechadecarga: 'desc' } } } })
  if (!c) throw new AppError(404, 'NOT_FOUND', 'Empresa no encontrada')
  res.json({ company: { id:c.id,name:c.nombreEmpresa,nit:c.nit,sector:c.sector ?? '',contact:c.correo,telefono:c.telefono ?? '',direccion:c.direccion ?? '',vacancies:c._count.vacantes,status:normalizeCompanyStatus(c.estado),statusRaw:c.estado, documents: c.documentos.map((d) => ({ id:d.id,name:docName(d.archivo),fileName:docName(d.archivo),uploadedAt:formatDate(d.fechadecarga),downloadUrl:`/api/admin/companies/${c.id}/documents/${d.id}/download` })) } })
}))

router.patch('/companies/:id/status', validate(statusSchema), asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  const { status } = req.body as { status: string }
  if (!Number.isInteger(id)) throw new AppError(400, 'VALIDATION', 'Id inválido')
  if (!['activo','rechazado','suspendido','inactivo','pendiente'].includes(status)) throw new AppError(400, 'VALIDATION', 'Estado inválido')
  const company = await prisma.empresa.update({ where: { id }, data: { estado: status } })
  const statusMsg = status === 'activo' ? 'aprobada' : status === 'rechazado' ? 'rechazada' : status === 'suspendido' ? 'suspendida' : status
  sendMailInBackground({ to: company.correo, subject: `Estado de tu empresa en EmpleoNow: ${statusMsg}`, text: `Hola ${company.nombreEmpresa}, el estado de tu cuenta ahora es: ${statusMsg}.${status === 'activo' ? ' Ya puedes iniciar sesión y publicar vacantes.' : ''}` })
  res.json({ company: { id: company.id, status: company.estado } })
}))

router.get('/companies/:id/documents/:docId/download', asyncHandler(async (req, res) => {
  const companyId = Number(req.params.id)
  const docId = Number(req.params.docId)
  if (!Number.isInteger(companyId) || !Number.isInteger(docId)) throw new AppError(400, 'VALIDATION', 'Id inválido')
  const doc = await prisma.documentoVerificacion.findFirst({ where: { id: docId, empresaId: companyId } })
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Documento no encontrado')
  if (/^https?:\/\//i.test(doc.archivo)) { res.redirect(doc.archivo); return }
  const local = resolveUploadPath(doc.archivo)
  if (!local || !fs.existsSync(local)) throw new AppError(404, 'NOT_FOUND', 'Archivo no disponible')
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(local)}"`)
  res.sendFile(local)
}))

router.get('/profile', asyncHandler(async (req, res) => {
  const admin = await prisma.admin.findUnique({ where: { id: req.auth!.id } })
  if (!admin) throw new AppError(404, 'NOT_FOUND', 'Admin no encontrado')
  res.json({ profile: { id: admin.id, correo: admin.correo, estado: admin.estado, role: 'admin', nombre: 'Administrador' } })
}))

export default router
