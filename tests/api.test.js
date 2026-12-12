import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import decksHandler from '../api/decks/index.js'
import deckByIdHandler from '../api/decks/[id].js'
import loginHandler from '../api/admin/login.js'
import logoutHandler from '../api/admin/logout.js'
import sessionHandler from '../api/admin/session.js'

let tmpDir

before(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codex-brisbane-test-'))
  process.env.LOCAL_DATA_DIR = tmpDir
  delete process.env.BLOB_READ_WRITE_TOKEN
  process.env.ADMIN_PASSWORD = 'test-secret-password'
})

after(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true })
  delete process.env.LOCAL_DATA_DIR
  delete process.env.ADMIN_PASSWORD
})

async function invoke(handler, { method = 'GET', url = '/', body, headers = {}, query = {} } = {}) {
  const resHeaders = {}
  let payload = ''
  const req = { method, url, headers, query, body }
  const res = {
    statusCode: 200,
    setHeader(k, v) { resHeaders[k.toLowerCase()] = v },
    end(chunk) { payload += chunk || '' },
  }
  await handler(req, res)
  return {
    status: res.statusCode,
    headers: resHeaders,
    json: payload ? JSON.parse(payload) : null,
  }
}

test('admin auth, deck URL CRUD, visibility filtering, and validation', async () => {
  // Unauthenticated session & rejected POST
  const s0 = await invoke(sessionHandler)
  assert.equal(s0.status, 200)
  assert.equal(s0.json.authenticated, false)

  const unauthPost = await invoke(decksHandler, {
    method: 'POST',
    body: { title: 'Test', speaker: 'Alice', url: 'https://example.com' },
  })
  assert.equal(unauthPost.status, 401)

  // Wrong password rejected
  const badLogin = await invoke(loginHandler, {
    method: 'POST',
    body: { password: 'wrong' },
  })
  assert.equal(badLogin.status, 401)

  // Valid admin login returns HttpOnly session cookie
  const okLogin = await invoke(loginHandler, {
    method: 'POST',
    body: { password: 'test-secret-password' },
  })
  assert.equal(okLogin.status, 200)
  assert.equal(okLogin.json.authenticated, true)
  const cookie = okLogin.headers['set-cookie'].split(';')[0]
  assert(cookie.startsWith('codex_admin_session='))

  // Session reports authenticated
  const s1 = await invoke(sessionHandler, { headers: { cookie } })
  assert.equal(s1.json.authenticated, true)

  // Rejects javascript: URL
  const badUrl = await invoke(decksHandler, {
    method: 'POST',
    headers: { cookie },
    body: { title: 'Bad', speaker: 'Bob', url: 'javascript:alert(1)' },
  })
  assert.equal(badUrl.status, 400)

  // Creates a published HTML deck and a draft GitHub repo deck
  const createdPub = await invoke(decksHandler, {
    method: 'POST',
    headers: { cookie },
    body: {
      title: 'DevDay Remotion Workshop',
      speaker: 'Peter Chen',
      meetup: 'DevDay Exchange',
      sessionDate: 'Oct 2026',
      url: 'https://codex-brisbane-devday-2026.peterdchan2017.chatgpt.site/',
      description: 'Creative coding with Codex and Remotion.',
      status: 'published',
    },
  })
  assert.equal(createdPub.status, 201)
  const pubId = createdPub.json.deck.id

  const createdDraft = await invoke(decksHandler, {
    method: 'POST',
    headers: { cookie },
    body: {
      title: 'Starter Repo',
      speaker: 'JC',
      url: 'https://github.com/ZhiweiChen-coder/codex-recipe-finder-starter',
      status: 'draft',
    },
  })
  assert.equal(createdDraft.status, 201)
  const draftId = createdDraft.json.deck.id

  // Public GET only sees published decks
  const pubList = await invoke(decksHandler, { method: 'GET' })
  assert.equal(pubList.json.decks.length, 1)
  assert.equal(pubList.json.decks[0].id, pubId)

  // Admin GET ?all=1 sees both
  const allList = await invoke(decksHandler, {
    method: 'GET',
    headers: { cookie },
    query: { all: '1' },
  })
  assert.equal(allList.json.decks.length, 2)

  // Admin publishes the draft & updates title
  const patched = await invoke(deckByIdHandler, {
    method: 'PATCH',
    headers: { cookie },
    query: { id: draftId },
    body: { title: 'Recipe Finder Starter Repo', status: 'published' },
  })
  assert.equal(patched.status, 200)
  assert.equal(patched.json.deck.status, 'published')
  assert.equal(patched.json.deck.title, 'Recipe Finder Starter Repo')

  const pubList2 = await invoke(decksHandler, { method: 'GET' })
  assert.equal(pubList2.json.decks.length, 2)

  // Admin deletes a deck
  const deleted = await invoke(deckByIdHandler, {
    method: 'DELETE',
    headers: { cookie },
    query: { id: pubId },
  })
  assert.equal(deleted.status, 200)

  const pubList3 = await invoke(decksHandler, { method: 'GET' })
  assert.equal(pubList3.json.decks.length, 1)

  // Logout clears cookie
  const out = await invoke(logoutHandler, { method: 'POST' })
  assert.equal(out.status, 200)
  assert(out.headers['set-cookie'].includes('Max-Age=0'))
})
