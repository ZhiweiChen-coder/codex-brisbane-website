import {
  verifyAdminPassword,
  createSessionToken,
  buildSessionCookie,
  getAdminPassword,
} from '../../lib/auth.js'
import { sendJson, readJsonBody } from '../../lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }
  try {
    if (!getAdminPassword()) {
      return sendJson(res, 503, {
        error: 'ADMIN_PASSWORD is not configured in environment variables.',
      })
    }
    const body = await readJsonBody(req, 64 * 1024)
    if (!verifyAdminPassword(body.password)) {
      return sendJson(res, 401, { error: 'Incorrect admin password.' })
    }
    const token = createSessionToken()
    return sendJson(res, 200, { authenticated: true }, {
      'Set-Cookie': buildSessionCookie(token),
    })
  } catch (err) {
    return sendJson(res, err.status || 500, { error: err.message || 'Login failed.' })
  }
}
