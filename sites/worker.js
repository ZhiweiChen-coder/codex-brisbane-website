import { validateDeckInput, isValidDeckId } from '../lib/sites-validation.js'

const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })
const authorized = (request, env) => {
  const id = request.headers.get('oai-authenticated-user-id')
  const email = request.headers.get('oai-authenticated-user-email')
  return Boolean(id && email && env.ADMIN_EMAIL && email.toLowerCase() === env.ADMIN_EMAIL.trim().toLowerCase())
}

export async function handleApi(request, env) {
  const url = new URL(request.url)
  const admin = authorized(request, env)
  if (url.pathname === '/api/admin/session' && request.method === 'GET') {
    return json({ authenticated: admin, storageMode: 'sites-d1', authMode: 'chatgpt', configured: Boolean(env.ADMIN_EMAIL) })
  }
  if (!url.pathname.startsWith('/api/decks')) return json({ error: 'Not found.' }, 404)
  if (!env.DB) return json({ error: 'Database is not configured.' }, 503)
  const id = url.pathname.startsWith('/api/decks/') ? decodeURIComponent(url.pathname.slice('/api/decks/'.length)) : null
  if (id && !isValidDeckId(id)) return json({ error: 'Invalid deck ID.' }, 400)
  if (!id && request.method === 'GET') {
    const result = await env.DB.prepare('SELECT data FROM decks ORDER BY created_at DESC').all()
    const decks = result.results.map(row => JSON.parse(row.data)).filter(deck => admin && url.searchParams.get('all') === '1' || deck.status === 'published')
    return json({ decks, storageMode: 'sites-d1' })
  }
  if (!admin) return json({ error: 'An authorised organiser must sign in.' }, 401)
  // Same-origin check prevents third-party sites from issuing authenticated writes.
  if (request.headers.get('origin') !== url.origin) return json({ error: 'Invalid request origin.' }, 403)
  if (id && request.method === 'DELETE') {
    const result = await env.DB.prepare('DELETE FROM decks WHERE id = ?').bind(id).run()
    return result.meta.changes ? json({ deleted: true, id }) : json({ error: 'Deck not found.' }, 404)
  }
  if ((!id && request.method === 'POST') || (id && request.method === 'PATCH')) {
    if (Number(request.headers.get('content-length') || 0) > 262144) return json({ error: 'Request too large.' }, 413)
    let input
    try { const text = await request.text(); if (text.length > 262144) return json({ error: 'Request too large.' }, 413); input = JSON.parse(text) } catch { return json({ error: 'Invalid JSON.' }, 400) }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return json({ error: 'Invalid data.' }, 400)
    const { data, errors } = validateDeckInput(input, { partial: Boolean(id) })
    if (errors.length) return json({ error: errors.join(' ') }, 400)
    const now = new Date().toISOString()
    let deck
    if (id) {
      const row = await env.DB.prepare('SELECT data FROM decks WHERE id = ?').bind(id).first()
      if (!row) return json({ error: 'Deck not found.' }, 404)
      deck = { ...JSON.parse(row.data), ...data, updatedAt: now }
      await env.DB.prepare('UPDATE decks SET data = ? WHERE id = ?').bind(JSON.stringify(deck), id).run()
    } else {
      deck = { ...data, status: data.status || 'published', id: `deck_${crypto.randomUUID()}`, createdAt: now, updatedAt: now }
      await env.DB.prepare('INSERT INTO decks (id, created_at, data) VALUES (?, ?, ?)').bind(deck.id, now, JSON.stringify(deck)).run()
    }
    return json({ deck }, id ? 200 : 201)
  }
  return json({ error: 'Method not allowed.' }, 405)
}
