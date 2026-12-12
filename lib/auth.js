import crypto from 'node:crypto'

export const SESSION_COOKIE = 'codex_admin_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

export function isProdRuntime() {
  return process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV)
}

export function getAdminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD
  if (!isProdRuntime()) return 'codex-admin-dev'
  return ''
}

export function usingDevDefaults() {
  return !isProdRuntime() && !process.env.ADMIN_PASSWORD
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET
  const base = getAdminPassword() || 'codex-brisbane-unconfigured'
  return crypto.createHash('sha256').update(`codex-brisbane-session::${base}`).digest('hex')
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false
  const ha = crypto.createHash('sha256').update(a).digest()
  const hb = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export function verifyAdminPassword(candidate) {
  const expected = getAdminPassword()
  if (!expected) return false
  return safeEqual(String(candidate || ''), expected)
}

export function parseCookies(cookieHeader = '') {
  const out = {}
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(val)
  }
  return out
}

export function createSessionToken() {
  const payload = Buffer.from(JSON.stringify({
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
  })).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return false
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return false
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url')
  if (!safeEqual(sig, expected)) return false
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now()
  } catch {
    return false
  }
}

export function isAdminRequest(req) {
  const cookies = parseCookies(req.headers?.cookie || '')
  return verifySessionToken(cookies[SESSION_COOKIE])
}

export function buildSessionCookie(token, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ]
  if (isProdRuntime()) parts.push('Secure')
  return parts.join('; ')
}

export function buildClearSessionCookie() {
  return buildSessionCookie('', 0)
}
