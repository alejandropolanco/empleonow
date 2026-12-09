import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import multer from 'multer'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { env } from './env.js'
import { AppError } from './errors.js'

const uploadDir = path.resolve(process.cwd(), env.UPLOAD_DIR)
fs.mkdirSync(uploadDir, { recursive: true })

const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

const MAX_BYTES = 5 * 1024 * 1024

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp'])
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const ALLOWED_DOC_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
])
const MAX_DOCS = 5

/**
 * El archivo se mantiene en memoria hasta validar sus magic bytes. Así no
 * escribimos en disco contenido que solo dice ser PDF/Word por su MIME.
 */
export const uploadCv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Formato de archivo no permitido (usa PDF o Word)'))
      return
    }
    cb(null, true)
  },
})

/** Foto de perfil y logo de empresa (PNG, JPEG o WebP). */
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(new Error('Formato de imagen no permitido (usa PNG, JPG o WebP)'))
      return
    }
    cb(null, true)
  },
})

/** Documentos legales de empresa (PDF/Word/imagen). */
export const uploadCompanyDocs = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_DOCS },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOC_MIME.has(file.mimetype)) {
      cb(new Error('Formato no permitido. Usa PDF, Word, JPG, PNG o WebP'))
      return
    }
    cb(null, true)
  },
})

type Detected = 'pdf' | 'doc' | 'docx'

function detectType(buffer: Buffer): Detected | null {
  if (buffer.length < 8) return null
  if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf'
  if (buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) {
    return 'doc'
  }
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    return 'docx'
  }
  return null
}

const EXTENSIONS: Record<Detected, string> = { pdf: '.pdf', doc: '.doc', docx: '.docx' }

const CONTENT_TYPES: Record<Detected, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

type ImageType = 'png' | 'jpeg' | 'webp'

function detectImageType(buffer: Buffer): ImageType | null {
  if (buffer.length < 12) return null
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'png'
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg'
  if (
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'webp'
  }
  return null
}

const IMAGE_EXTENSIONS: Record<ImageType, string> = { png: '.png', jpeg: '.jpg', webp: '.webp' }

const IMAGE_CONTENT_TYPES: Record<ImageType, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

const s3 =
  env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
    ? new S3Client({
        region: env.S3_REGION ?? 'us-east-1',
        endpoint: env.S3_ENDPOINT,
        forcePathStyle: Boolean(env.S3_ENDPOINT),
        credentials: {
          accessKeyId: env.S3_ACCESS_KEY_ID,
          secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        },
      })
    : null

/**
 * Valida el contenido real y guarda el CV.
 * Usa S3 si está configurado; si no, disco local como fallback.
 */
export async function saveCv(file: Express.Multer.File): Promise<{ archivo: string; nombre: string }> {
  if (!file.buffer || file.size === 0) {
    throw new AppError(400, 'UPLOAD', 'El archivo está vacío')
  }
  if (file.size > MAX_BYTES) {
    throw new AppError(400, 'UPLOAD', 'El archivo supera el tamaño máximo de 5 MB')
  }

  const type = detectType(file.buffer)
  if (!type) {
    throw new AppError(400, 'UPLOAD', 'El contenido del archivo no es un PDF o Word válido')
  }

  const filename = `${randomUUID()}${EXTENSIONS[type]}`
  const nombre = file.originalname.slice(0, 180)

  if (s3 && env.S3_BUCKET) {
    const key = `cvs/${filename}`
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: CONTENT_TYPES[type],
        ServerSideEncryption: 'AES256',
      }),
    )
    const base =
      env.S3_PUBLIC_URL?.replace(/\/$/, '') ??
      `https://${env.S3_BUCKET}.s3.${env.S3_REGION ?? 'us-east-1'}.amazonaws.com`
    return { archivo: `${base}/${key}`, nombre }
  }

  await fs.promises.writeFile(path.join(uploadDir, filename), file.buffer, { flag: 'wx' })
  return { archivo: `/uploads/${filename}`, nombre }
}

/**
 * Valida los magic bytes y guarda una imagen (foto de perfil o logo).
 * Igual que los CV: S3 si está configurado, disco local como fallback.
 */
export async function saveImage(
  file: Express.Multer.File,
  folder: 'avatars' | 'logos',
): Promise<{ url: string }> {
  if (!file.buffer || file.size === 0) {
    throw new AppError(400, 'UPLOAD', 'La imagen está vacía')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new AppError(400, 'UPLOAD', 'La imagen supera el tamaño máximo de 2 MB')
  }

  const type = detectImageType(file.buffer)
  if (!type) {
    throw new AppError(400, 'UPLOAD', 'El contenido del archivo no es una imagen PNG, JPG o WebP válida')
  }

  const filename = `${randomUUID()}${IMAGE_EXTENSIONS[type]}`

  if (s3 && env.S3_BUCKET) {
    const key = `${folder}/${filename}`
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: IMAGE_CONTENT_TYPES[type],
        ServerSideEncryption: 'AES256',
      }),
    )
    const base =
      env.S3_PUBLIC_URL?.replace(/\/$/, '') ??
      `https://${env.S3_BUCKET}.s3.${env.S3_REGION ?? 'us-east-1'}.amazonaws.com`
    return { url: `${base}/${key}` }
  }

  await fs.promises.writeFile(path.join(uploadDir, filename), file.buffer, { flag: 'wx' })
  return { url: `/uploads/${filename}` }
}


/**
 * Valida y guarda un documento legal de empresa (PDF/Word/imagen).
 */
export async function saveCompanyDocument(
  file: Express.Multer.File,
): Promise<{ archivo: string; nombre: string; contentType: string }> {
  if (!file.buffer || file.size === 0) {
    throw new AppError(400, 'UPLOAD', 'El documento está vacío')
  }
  if (file.size > MAX_BYTES) {
    throw new AppError(400, 'UPLOAD', 'El documento supera el tamaño máximo de 5 MB')
  }

  const docType = detectType(file.buffer)
  const imgType = docType ? null : detectImageType(file.buffer)
  if (!docType && !imgType) {
    throw new AppError(400, 'UPLOAD', 'El documento debe ser PDF, Word, JPG, PNG o WebP válido')
  }

  const ext = docType ? EXTENSIONS[docType] : IMAGE_EXTENSIONS[imgType!]
  const contentType = docType ? CONTENT_TYPES[docType] : IMAGE_CONTENT_TYPES[imgType!]
  const filename = `${randomUUID()}${ext}`
  const nombre = file.originalname.slice(0, 180)

  if (s3 && env.S3_BUCKET) {
    const key = `company-docs/${filename}`
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: contentType,
        ServerSideEncryption: 'AES256',
      }),
    )
    const base =
      env.S3_PUBLIC_URL?.replace(/\/$/, '') ??
      `https://${env.S3_BUCKET}.s3.${env.S3_REGION ?? 'us-east-1'}.amazonaws.com`
    return { archivo: `${base}/${key}`, nombre, contentType }
  }

  await fs.promises.writeFile(path.join(uploadDir, filename), file.buffer, { flag: 'wx' })
  return { archivo: `/uploads/${filename}`, nombre, contentType }
}

/** Resuelve la ruta local de un archivo guardado en /uploads. */
export function resolveUploadPath(storedPath: string): string | null {
  if (!storedPath.startsWith('/uploads/')) return null
  const name = path.basename(storedPath)
  return path.join(uploadDir, name)
}

export { uploadDir }
