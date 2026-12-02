import request from 'supertest'
import { describe, it, expect, beforeAll } from 'vitest'
import { createApp } from './app.js'

const app = createApp()

// PNG 1×1 transparente: suficiente para validar los magic bytes del backend.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

describe('Media flow (foto de perfil y logo)', () => {
  const unique = Date.now().toString()
  const password = 'EmpleoNow123!'
  let candidateToken = ''
  let companyToken = ''

  beforeAll(async () => {
    const candidate = await request(app).post('/api/auth/register').send({
      nombres: 'Foto',
      apellidos: 'Test',
      correo: `foto_${unique}@mail.com`,
      contrasena: password,
    })
    expect(candidate.status).toBe(201)
    candidateToken = candidate.body.accessToken

    const company = await request(app).post('/api/auth/register-company').send({
      nombreEmpresa: `Media Test ${unique}`,
      nit: `NIT-MEDIA-${unique}`,
      correo: `media_${unique}@mail.com`,
      contrasena: password,
    })
    expect(company.status).toBe(201)
    companyToken = company.body.accessToken
  })

  it('sube, lee y elimina la foto de perfil del candidato', async () => {
    const upload = await request(app)
      .post('/api/profile/photo')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('photo', PNG, 'avatar.png')
    expect(upload.status).toBe(201)
    expect(upload.body.foto).toMatch(/^\/uploads\//)

    const profile = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${candidateToken}`)
    expect(profile.status).toBe(200)
    expect(profile.body.profile.foto).toBe(upload.body.foto)

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${candidateToken}`)
    expect(me.status).toBe(200)
    expect(me.body.user.foto).toBe(upload.body.foto)

    const removed = await request(app)
      .delete('/api/profile/photo')
      .set('Authorization', `Bearer ${candidateToken}`)
    expect(removed.status).toBe(200)
    expect(removed.body.foto).toBeNull()
  })

  it('rechaza archivos que no son imágenes', async () => {
    const res = await request(app)
      .post('/api/profile/photo')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('photo', Buffer.from('no soy una imagen'), 'archivo.txt')
    expect(res.status).toBe(400)
  })

  it('sube, lee y elimina el logo de la empresa', async () => {
    const upload = await request(app)
      .post('/api/company/profile/logo')
      .set('Authorization', `Bearer ${companyToken}`)
      .attach('logo', PNG, 'logo.png')
    expect(upload.status).toBe(201)
    expect(upload.body.company.logo).toMatch(/^\/uploads\//)

    const profile = await request(app)
      .get('/api/company/profile')
      .set('Authorization', `Bearer ${companyToken}`)
    expect(profile.status).toBe(200)
    expect(profile.body.company.logo).toBe(upload.body.company.logo)

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${companyToken}`)
    expect(me.status).toBe(200)
    expect(me.body.user.logo).toBe(upload.body.company.logo)

    const removed = await request(app)
      .delete('/api/company/profile/logo')
      .set('Authorization', `Bearer ${companyToken}`)
    expect(removed.status).toBe(200)
    expect(removed.body.company.logo).toBeNull()
  })
})
