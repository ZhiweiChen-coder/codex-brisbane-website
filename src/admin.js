const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const loginView = $('#login-view')
const dashboardView = $('#dashboard-view')
const loginForm = $('#login-form')
const loginError = $('#login-error')
const devNote = $('#dev-note')
const logoutBtn = $('#logout-btn')
const storagePill = $('#storage-pill')
const deckForm = $('#deck-form')
const formMsg = $('#form-msg')
const deckListEl = $('#admin-deck-list')
const deckCountEl = $('#deck-count')
const editDialog = $('#edit-dialog')
const editForm = $('#edit-form')
const editError = $('#edit-error')
const previewDialog = $('#preview-dialog')

let decks = []
let currentFilter = 'all'

function getSourceBadge(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'github.com') return 'GITHUB'
    if (host.endsWith('.github.io')) return 'GITHUB PAGES'
    if (host.includes('vercel.app')) return 'WEB DECK'
    if (host.includes('chatgpt.site')) return 'HTML DECK'
    if (host.includes('docs.google.com')) return 'SLIDES'
    return host.split('.').slice(0, -1).join('.').slice(0, 14).toUpperCase() || 'HTML'
  } catch {
    return 'LINK'
  }
}

function isEmbedLikelyBlocked(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, '').toLowerCase()
    return host === 'github.com' || host === 'gist.github.com'
  } catch {
    return false
  }
}

function openHtmlPreview({ title, url, speaker }) {
  let validUrl
  try {
    const parsed = new URL(String(url || '').trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error()
    validUrl = parsed.toString()
  } catch {
    showFormMsg('Enter a valid https:// URL to preview.', true)
    return
  }

  const blocked = isEmbedLikelyBlocked(validUrl)
  previewDialog.innerHTML = `
    <div class="preview-shell">
      <div class="preview-bar">
        <div class="preview-bar-title">
          <strong>${esc(title || 'HTML Deck Preview')}${speaker ? ' · ' + esc(speaker) : ''}</strong>
          <span>${esc(validUrl)}</span>
        </div>
        <div class="preview-bar-actions">
          <a href="${esc(validUrl)}" class="btn ghost sm" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a>
          <button type="button" class="btn ghost sm" id="preview-close">Close</button>
        </div>
      </div>
      ${blocked
        ? `<div class="preview-blocked">
            <p class="mono">External repository</p>
            <h3>GitHub prevents inline iframe previews</h3>
            <p>GitHub sets X-Frame-Options headers on repo pages. Open it in a new tab instead, or link a GitHub Pages / Vercel / HTML deck URL for inline preview.</p>
            <a href="${esc(validUrl)}" class="btn primary" target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>
          </div>`
        : `<div class="preview-frame-wrap">
            <div class="preview-loading" id="admin-preview-loading">Loading HTML preview…</div>
            <iframe class="preview-frame" src="${esc(validUrl)}" title="${esc(title || 'Deck preview')}" loading="eager" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"></iframe>
            <p class="preview-footnote">If the destination site blocks embedding, click <strong>Open in new tab</strong> above.</p>
          </div>`}
    </div>`
  previewDialog.querySelector('#preview-close').onclick = () => previewDialog.close()
  const iframe = previewDialog.querySelector('.preview-frame')
  const loadingEl = previewDialog.querySelector('#admin-preview-loading')
  if (iframe && loadingEl) {
    iframe.addEventListener('load', () => { loadingEl.hidden = true })
  }
  if (!previewDialog.open) previewDialog.showModal()
}

previewDialog.addEventListener('click', e => {
  if (e.target === previewDialog) previewDialog.close()
})
previewDialog.addEventListener('close', () => {
  previewDialog.innerHTML = ''
})

function showFormMsg(text, isError = false) {
  if (!text) {
    formMsg.hidden = true
    return
  }
  formMsg.textContent = text
  formMsg.className = `msg ${isError ? 'error' : 'ok'}`
  formMsg.hidden = false
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

function renderDecks() {
  const visible = decks.filter(d => currentFilter === 'all' || d.status === currentFilter)
  deckCountEl.textContent = String(decks.length)

  if (!visible.length) {
    deckListEl.innerHTML = `<p class="empty-state">${
      decks.length
        ? 'No decks match this filter.'
        : 'No session decks added yet. Use the form to add an HTML deck or GitHub URL.'
    }</p>`
    return
  }

  deckListEl.innerHTML = visible.map(deck => {
    const badge = getSourceBadge(deck.url)
    const meta = [deck.speaker, deck.meetup, deck.sessionDate].filter(Boolean).join(' · ')
    const isPublished = deck.status === 'published'
    return `
      <article class="deck-item" data-id="${esc(deck.id)}">
        <div class="deck-item-top">
          <div class="deck-badges">
            <span class="mono status-pill ${isPublished ? 'published' : 'draft'}">${isPublished ? 'Published' : 'Draft'}</span>
            <span class="mono source-pill">${esc(badge)}</span>
          </div>
          <span class="deck-meta">${esc(meta)}</span>
        </div>
        <h3>${esc(deck.title)}</h3>
        <a class="deck-url-link" href="${esc(deck.url)}" target="_blank" rel="noopener noreferrer">${esc(deck.url)}</a>
        ${deck.description ? `<p class="deck-item-desc">${esc(deck.description)}</p>` : ''}
        <div class="deck-item-actions">
          <button type="button" class="btn ghost sm" data-action="preview" data-id="${esc(deck.id)}">Preview HTML</button>
          <a href="${esc(deck.url)}" class="btn ghost sm" target="_blank" rel="noopener noreferrer">Open ↗</a>
          <button type="button" class="btn ghost sm" data-action="toggle" data-id="${esc(deck.id)}">${isPublished ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn ghost sm" data-action="edit" data-id="${esc(deck.id)}">Edit</button>
          <button type="button" class="btn danger sm" data-action="delete" data-id="${esc(deck.id)}">Delete</button>
        </div>
      </article>`
  }).join('')
}

async function refreshDecks() {
  const data = await api('/api/decks?all=1', { method: 'GET' })
  decks = Array.isArray(data.decks) ? data.decks : []
  renderDecks()
}

function setSignedIn(authenticated, meta = {}) {
  loginView.hidden = authenticated
  dashboardView.hidden = !authenticated
  logoutBtn.hidden = !authenticated
  if (meta.storageMode) {
    storagePill.textContent = meta.storageMode === 'sites-d1' ? 'Storage: ChatGPT Sites' : meta.storageMode === 'vercel-blob' ? 'Storage: Vercel Blob' : 'Storage: Local Dev'
    storagePill.hidden = false
  }
  devNote.hidden = !meta.devDefaults
}

async function init() {
  try {
    const session = await api('/api/admin/session', { method: 'GET' })
    if (session.authMode === 'chatgpt') {
      loginForm.hidden = true
      $('#sites-signin').hidden = false
      logoutBtn.dataset.sites = 'true'
      if (!session.configured) { loginError.textContent = 'Admin access has not been configured.'; loginError.hidden = false }
    }
    setSignedIn(Boolean(session.authenticated), session)
    if (session.authenticated) await refreshDecks()
  } catch (err) {
    loginError.textContent = err.message
    loginError.hidden = false
  }
}

loginForm.addEventListener('submit', async e => {
  e.preventDefault()
  loginError.hidden = true
  const submitBtn = $('#login-submit')
  submitBtn.disabled = true
  try {
    await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: $('#admin-password').value }),
    })
    $('#admin-password').value = ''
    const session = await api('/api/admin/session', { method: 'GET' })
    setSignedIn(true, session)
    await refreshDecks()
  } catch (err) {
    loginError.textContent = err.message
    loginError.hidden = false
  } finally {
    submitBtn.disabled = false
  }
})

logoutBtn.addEventListener('click', async () => {
  if (logoutBtn.dataset.sites) { window.location.href = '/signout-with-chatgpt?return_to=%2Fadmin'; return }
  await api('/api/admin/logout', { method: 'POST', body: '{}' }).catch(() => {})
  const session = await api('/api/admin/session', { method: 'GET' }).catch(() => ({}))
  setSignedIn(false, session)
})

$('#live-preview-btn').addEventListener('click', () => {
  const fd = new FormData(deckForm)
  openHtmlPreview({
    title: fd.get('title') || 'HTML Deck Preview',
    speaker: fd.get('speaker') || '',
    url: fd.get('url') || '',
  })
})

deckForm.addEventListener('submit', async e => {
  e.preventDefault()
  showFormMsg('')
  const submitBtn = $('#deck-submit')
  submitBtn.disabled = true
  try {
    const fd = new FormData(deckForm)
    const payload = {
      title: fd.get('title'),
      speaker: fd.get('speaker'),
      tag: fd.get('tag'),
      meetup: fd.get('meetup'),
      label: fd.get('label'),
      url: fd.get('url'),
      imageUrl: fd.get('imageUrl'),
      description: fd.get('description'),
      status: fd.get('publishNow') ? 'published' : 'draft',
    }
    const { deck } = await api('/api/decks', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    deckForm.reset()
    showFormMsg(
      deck.status === 'published'
        ? `Published “${deck.title}” — it is now live in Artefacts.`
        : `Saved “${deck.title}” as a draft.`
    )
    await refreshDecks()
  } catch (err) {
    showFormMsg(err.message, true)
  } finally {
    submitBtn.disabled = false
  }
})

all('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter
    all('.filter-btn').forEach(b => b.classList.toggle('active', b === btn))
    renderDecks()
  })
})

deckListEl.addEventListener('click', async e => {
  const btn = e.target.closest('button[data-action]')
  if (!btn) return
  const id = btn.dataset.id
  const deck = decks.find(d => d.id === id)
  if (!deck) return

  const action = btn.dataset.action
  if (action === 'preview') {
    openHtmlPreview(deck)
    return
  }
  if (action === 'toggle') {
    btn.disabled = true
    try {
      const nextStatus = deck.status === 'published' ? 'draft' : 'published'
      await api(`/api/decks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      })
      await refreshDecks()
    } catch (err) {
      showFormMsg(err.message, true)
    } finally {
      btn.disabled = false
    }
    return
  }
  if (action === 'edit') {
    editError.hidden = true
    editForm.elements.id.value = deck.id
    editForm.elements.title.value = deck.title || ''
    editForm.elements.speaker.value = deck.speaker || ''
    editForm.elements.tag.value = deck.tag || ''
    editForm.elements.meetup.value = deck.meetup || ''
    editForm.elements.label.value = deck.label || ''
    editForm.elements.url.value = deck.url || ''
    editForm.elements.imageUrl.value = deck.imageUrl || ''
    editForm.elements.description.value = deck.description || ''
    editForm.elements.status.value = deck.status || 'published'
    editDialog.showModal()
    return
  }
  if (action === 'delete') {
    if (!confirm(`Delete “${deck.title}”? This cannot be undone.`)) return
    btn.disabled = true
    try {
      await api(`/api/decks/${encodeURIComponent(id)}`, { method: 'DELETE' })
      await refreshDecks()
    } catch (err) {
      showFormMsg(err.message, true)
    } finally {
      btn.disabled = false
    }
  }
})

$('#edit-close').onclick = () => editDialog.close()
$('#edit-cancel').onclick = () => editDialog.close()

editForm.addEventListener('submit', async e => {
  e.preventDefault()
  editError.hidden = true
  const fd = new FormData(editForm)
  const id = fd.get('id')
  try {
    await api(`/api/decks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: fd.get('title'),
        speaker: fd.get('speaker'),
        tag: fd.get('tag'),
        meetup: fd.get('meetup'),
        label: fd.get('label'),
        url: fd.get('url'),
        imageUrl: fd.get('imageUrl'),
        description: fd.get('description'),
        status: fd.get('status'),
      }),
    })
    editDialog.close()
    await refreshDecks()
  } catch (err) {
    editError.textContent = err.message
    editError.hidden = false
  }
})

init()
