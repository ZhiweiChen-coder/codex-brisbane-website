import { photos } from './community.js'

const paths = {
  appearance: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 2a10 10 0 0 0 0 20Z',
  'up-right': 'M5 19 19 5M5 5h14v14',
  'down-right': 'M5 5l14 14M5 19h14V5',
  up: 'M12 21V3m-8 8 8-8 8 8',
  down: 'M12 3v18m-8-8 8 8 8-8',
  left: 'M21 12H3m8-8-8 8 8 8',
  right: 'M3 12h18m-8-8 8 8-8 8',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M5 19 19 5',
  plus: 'M4 12h16M12 4v16',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  pause: 'M7 5h3v14H7zm7 0h3v14h-3z',
  play: 'M6 4v16l13-8z',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
}
const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${paths[name]}" ${['pause','play'].includes(name) ? 'fill="currentColor" stroke="none"' : ''}/></svg>`
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const format = n => String(n).padStart(2,'0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
all('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon))
document.documentElement.classList.add('enhanced')

const clock = new Intl.DateTimeFormat('en-AU', {timeZone:'Australia/Brisbane', hour:'2-digit', minute:'2-digit', hourCycle:'h23'})
function tick() { $('#clock').textContent = clock.format(new Date()) + ' AEST' }
tick()
setInterval(tick, 10000)

const menu = $('#menu')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'Close menu':'Open menu')
  menu.innerHTML = icon(open?'close':'menu')
  $('#nav').classList.toggle('open',open)
}
menu.onclick = () => {
  const open=!$('#nav').classList.contains('open')
  toggleMenu(open)
  if(open)$('#nav a').focus({preventScroll:true})
}
document.addEventListener('click', e => { if($('#nav').classList.contains('open') && !e.composedPath().includes(menu))toggleMenu(false) })
document.addEventListener('focusin', e => { if($('#nav').classList.contains('open') && !e.target.closest('.mast'))toggleMenu(false) })
document.addEventListener('keydown', e => {
  if(e.key==='Escape' && $('#nav').classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})

// Follow the chapter just below the sticky header, including hash navigation.
const chapters = all('.chapter')
const navLinks = all('.mast a[href]:not(.wordmark)')
let currentChapter
function markChapter() {
  const active = chapters.findLast(el => el.getBoundingClientRect().top <= innerHeight * .32)
  if (active === currentChapter) return
  currentChapter = active
  for (const link of navLinks) {
    if (active && link.hash === '#' + active.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', markChapter, {passive:true})
window.addEventListener('resize', markChapter)
markChapter()

const stops = all('.archive details')
function revealStop() {
  const stop = stops.find(el => '#' + el.id === location.hash)
  if (stop) stop.open = true
}
window.addEventListener('hashchange', revealStop)
revealStop()

function controls(parent, onStep) {
  parent.hidden=false
  parent.querySelectorAll('[data-step]').forEach(button=>{
    button.onclick=()=>onStep(Number(button.dataset.step))
  })
}
function swipe(el, onStep){
  let start
  el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
  el.addEventListener('touchend',e=>{
    if(!start)return
    const end=e.changedTouches[0], dx=start.clientX-end.clientX
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.5)onStep(Math.sign(dx))
    start=null
  },{passive:true})
}

let artefacts = all('.project')
let artefact = 0
let artefactControlsWired = false
function showArtefact(step) {
  artefacts = all('.project')
  if (!artefacts.length) return
  artefact = (artefact + step + artefacts.length) % artefacts.length
  artefacts.forEach((el, i) => {
    const isActive = i === artefact
    el.hidden = !isActive
    // Lazy-hydrate live iframe preview only when the slide becomes visible
    if (isActive) {
      const frame = el.querySelector('iframe[data-src]')
      if (frame && !frame.src) {
        frame.src = frame.dataset.src
      }
    }
  })
  const indexEl = $('#index')
  if (indexEl) indexEl.textContent = format(artefact + 1) + ' / ' + format(artefacts.length)
}
function initArtefactCarousel() {
  artefacts = all('.project')
  if (artefacts.length > 1 && !artefactControlsWired) {
    artefactControlsWired = true
    controls($('.builds .switcher'), showArtefact)
    swipe($('#work'), showArtefact)
  }
  showArtefact(0)
}
initArtefactCarousel()

const strip=$('.moments')
const tiles=all('.moments figure')
if(tiles.length>1){
  const [prev,next] = all('.gallery-meta button')
  function updateButtons(){
    $('.gallery-meta .switcher').hidden=strip.scrollWidth<=strip.clientWidth+2
    prev.disabled=strip.scrollLeft<2
    next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2
  }
  new ResizeObserver(updateButtons).observe(strip)
  strip.addEventListener('scroll',updateButtons,{passive:true})
  controls($('.gallery-meta .switcher'),step=>{
    const offsets=tiles.map(tile=>tile.offsetLeft-tiles[0].offsetLeft).sort((a,b)=>a-b)
    const dest=step>0 ? offsets.find(x=>x>strip.scrollLeft+3) : offsets.reverse().find(x=>x<strip.scrollLeft-3)
    strip.scrollTo({left:dest??(step>0?strip.scrollWidth:0),behavior:reduced.matches?'instant':'smooth'})
  })
}

const gallery=$('#gallery')
const switcher = `<div class="switcher">
  <button class="circle" data-step="-1" aria-label="Previous">${icon('left')}</button>
  <button class="circle" data-step="1" aria-label="Next">${icon('right')}</button>
</div>`

function viewer(dialog, items, markup, render){
  dialog.innerHTML=`<button class="circle dismiss" aria-label="Close" autofocus>${icon('close')}</button>${markup}`
  let current=0
  function change(step){
    current=(current+step+items.length)%items.length
    render(items[current],current)
    dialog.querySelector('.count').textContent=format(current+1)+' / '+format(items.length)
  }
  dialog.querySelector('.dismiss').onclick=()=>dialog.close()
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      change(e.key==='ArrowRight'?1:-1)
    }
  })
  controls(dialog.querySelector('.switcher'),change)
  swipe(dialog,change)
  return i=>{
    current=i
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    change(0)
  }
}

const openPhoto=viewer(gallery,photos,`
  <img class="full-photo" alt="">
  <div class="photo-caption">
    <span class="count mono"></span>
    <span aria-live="polite"></span>
    ${switcher}
  </div>`,(photo,i)=>{
  const image=$('.full-photo')
  image.alt=photo.alt
  image.src=tiles[i].querySelector('img').src
  $('.photo-caption [aria-live]').textContent=photo.caption
})
all('[data-photo]').forEach(btn=>btn.onclick=()=>openPhoto(Number(btn.dataset.photo)))
gallery.addEventListener('click',e=>{if(e.target===gallery)gallery.close()})

// Mount the hero WebGL2 3D river scene
function mountRiverScene(artEl, motionBtn) {
  if (!artEl) return Promise.resolve(null)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) return Promise.resolve(null)

  function setMotion(scene, on) {
    scene.animate(on)
    if (!motionBtn) return
    motionBtn.title = on ? 'Pause animation' : 'Play animation'
    motionBtn.setAttribute('aria-label', motionBtn.title)
    motionBtn.innerHTML = icon(on ? 'pause' : 'play')
  }
  function still() {
    artEl.classList.remove('live')
    if (motionBtn) motionBtn.hidden = true
  }

  return import('./river.js').then(({ mount }) => {
    const ferry = $('#ferry')
    const scene = mount(artEl, context, ferry, stops.length, i => {
      const stop = stops[i]
      ferry.href = '#' + stop.id
      const title = [...stop.querySelectorAll('summary > span:not(.circle)')].map(el=>el.textContent).join(' · ')
      ferry.firstElementChild.textContent = title
      ferry.setAttribute('aria-label', 'Visit the ' + title + ' meetup')
      ferry.onclick = () => { stop.open = true }
      ferry.hidden = false
    })
    if (motionBtn) {
      motionBtn.hidden = false
      motionBtn.onclick = () => setMotion(scene, !scene.playing)
    }
    setMotion(scene, !reduced.matches)
    reduced.addEventListener('change', () => setMotion(scene, !reduced.matches))
    canvas.addEventListener('webglcontextlost', still)
    canvas.addEventListener('webglcontextrestored', () => {
      if (motionBtn) motionBtn.hidden = false
    })
    return scene
  }).catch(() => {
    still()
    return null
  })
}

mountRiverScene($('#stage .artwork'), $('#hero-motion'))

// Load published session deck URLs dynamically into the Artefacts section
const deckPreviewDialog = $('#deck-preview')
let loadedDecks = []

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
    return 'DECK'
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

function openDeckPreview(deck) {
  if (!deckPreviewDialog || !deck) return
  const badge = getSourceBadge(deck.url)
  const blocked = isEmbedLikelyBlocked(deck.url)
  deckPreviewDialog.innerHTML = `
    <div class="preview-shell">
      <div class="preview-bar">
        <div class="preview-meta">
          <span class="mono deck-badge">${esc(badge)}</span>
          <div>
            <strong>${esc(deck.title)}</strong>
            <span>${esc(deck.speaker)}${deck.meetup ? ' · ' + esc(deck.meetup) : ''}</span>
          </div>
        </div>
        <div class="preview-bar-actions">
          <a href="${esc(deck.url)}" class="pill light preview-open-btn" target="_blank" rel="noopener noreferrer">Open in new tab ${icon('up-right')}</a>
          <button type="button" class="circle preview-close" aria-label="Close preview" autofocus>${icon('close')}</button>
        </div>
      </div>
      ${blocked
        ? `<div class="preview-blocked">
            <p class="mono">External repository</p>
            <h3>GitHub prevents inline iframe previews</h3>
            <p>Open this repository directly in a new tab to browse the slides, code and README.</p>
            <a href="${esc(deck.url)}" class="pill primary" target="_blank" rel="noopener noreferrer">Open on GitHub ${icon('up-right')}</a>
          </div>`
        : `<div class="preview-frame-wrap">
            <div class="preview-loading" id="preview-loading">Loading HTML preview…</div>
            <iframe class="preview-frame" src="${esc(deck.url)}" title="${esc(deck.title)}" loading="eager" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"></iframe>
            <p class="preview-footnote">If the site blocks embedded previews, use <strong>Open in new tab</strong> above.</p>
          </div>`}
    </div>`
  deckPreviewDialog.querySelector('.preview-close').onclick = () => deckPreviewDialog.close()
  const iframe = deckPreviewDialog.querySelector('.preview-frame')
  const loadingEl = deckPreviewDialog.querySelector('#preview-loading')
  if (iframe && loadingEl) {
    iframe.addEventListener('load', () => { loadingEl.hidden = true })
  }
  if (!deckPreviewDialog.open) deckPreviewDialog.showModal()
}

if (deckPreviewDialog) {
  deckPreviewDialog.addEventListener('click', e => {
    if (e.target === deckPreviewDialog) deckPreviewDialog.close()
  })
  deckPreviewDialog.addEventListener('close', () => {
    deckPreviewDialog.innerHTML = ''
  })
}

function getGithubRepoPath(rawUrl) {
  try {
    const parsed = new URL(rawUrl)
    const parts = parsed.pathname.split('/').filter(Boolean)
    return parts.length >= 2 ? `${parts[0]} / ${parts[1]}` : parsed.hostname
  } catch {
    return 'GitHub Repository'
  }
}

async function loadPublishedDecks() {
  const work = $('#work')
  if (!work) return
  try {
    const res = await fetch('/api/decks', { headers: { Accept: 'application/json' } })
    if (!res.ok) return
    const data = await res.json()
    loadedDecks = Array.isArray(data.decks) ? data.decks : []
    if (!loadedDecks.length) return

    // Remove any previously injected dynamic deck slides before rendering
    work.querySelectorAll('.project[data-dynamic-deck]').forEach(el => el.remove())

    loadedDecks.forEach((deck, idx) => {
      const badge = getSourceBadge(deck.url)
      const isGithub = isEmbedLikelyBlocked(deck.url)
      const tag = deck.tag || [deck.meetup, deck.sessionDate].filter(Boolean).join(' · ') || 'Session deck'
      const ctaLabel = deck.label || (isGithub ? 'Open on GitHub' : 'Open the deck')
      const descText = deck.description
        ? (deck.speaker && !deck.description.toLowerCase().includes(deck.speaker.toLowerCase())
          ? `${deck.description} Presented by ${deck.speaker}.`
          : deck.description)
        : (deck.speaker ? `Session deck presented by ${deck.speaker}.` : 'Community session deck.')

      let mediaMarkup
      if (deck.imageUrl) {
        mediaMarkup = `<img src="${esc(deck.imageUrl)}" alt="${esc(deck.title)}" loading="lazy" decoding="async">`
      } else if (isGithub) {
        mediaMarkup = `
          <div class="artefact-github">
            <span class="mono">${esc(badge)}</span>
            <strong>${esc(getGithubRepoPath(deck.url))}</strong>
            <p>${esc(deck.speaker || 'Codex Community Brisbane')}</p>
          </div>`
      } else {
        mediaMarkup = `
          <div class="artefact-preview">
            <div class="artefact-preview-loading">Loading HTML preview…</div>
            <iframe data-src="${esc(deck.url)}" title="${esc(deck.title)}" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"></iframe>
            <button type="button" class="circle artefact-expand" data-preview-deck="${idx}" aria-label="Expand HTML preview for ${esc(deck.title)}" title="Expand HTML preview">${icon('expand')}</button>
          </div>`
      }

      const article = document.createElement('article')
      article.className = 'project'
      article.dataset.dynamicDeck = deck.id
      article.hidden = true
      article.innerHTML = `
        ${mediaMarkup}
        <div>
          <p class="mono">${esc(tag)}</p>
          <h3>${esc(deck.title)}</h3>
          <p>${esc(descText)}</p>
          <div class="project-actions">
            <a href="${esc(deck.url)}" class="pill light" target="_blank" rel="noopener noreferrer">${esc(ctaLabel)}${icon('up-right')}</a>
            ${!isGithub ? `<button type="button" class="text-link artefact-preview-link" data-preview-deck="${idx}">Preview HTML${icon('expand')}</button>` : ''}
          </div>
        </div>`

      const iframe = article.querySelector('iframe')
      const loader = article.querySelector('.artefact-preview-loading')
      if (iframe && loader) {
        iframe.addEventListener('load', () => { loader.hidden = true })
      }
      article.querySelectorAll('[data-preview-deck]').forEach(btn => {
        btn.onclick = () => openDeckPreview(loadedDecks[Number(btn.dataset.previewDeck)])
      })

      work.append(article)
    })

    initArtefactCarousel()
  } catch {
    // Offline or static-only preview without API server: built-in artefacts remain intact
  }
}

if (location.protocol === 'file:') {
  // The optional single-file preview has no local API or admin portal.
  $('footer a[href="/admin"]').hidden = true
} else {
  loadPublishedDecks()
}
