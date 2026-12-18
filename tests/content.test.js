import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { renderSite } from '../src/render.js'
import * as content from '../src/community.js'

const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const html = renderSite(template, content)

test('the static page includes the journey, artefacts, organisers, conduct link and independence statement', () => {
  assert.deepEqual(content.meetups.map(m => m.month), ['July', 'September', 'October', 'November'])
  for (const { month, luma } of content.meetups) {
    assert(html.includes(month))
    assert(html.includes(luma))
  }
  for (const { name } of content.organisers) assert(html.includes(name))
  for (const { title } of content.artefacts) assert(html.includes(title))

  // Full-screen river dialog and Brisbane River 2026 box are removed
  assert(!html.includes('id="river-journey"'))
  assert(!html.includes('id="river"'))
  assert(!html.includes('Explore the river'))
  assert(!html.includes('The Brisbane River · 2026'))

  // Projects renamed to Artefacts (no separate Session decks subsection)
  assert(html.includes('id="artefacts"'))
  assert(html.includes('>Artefacts<'))
  assert(!html.includes('id="projects"'))
  assert(!html.includes('Slides &amp; repos from our sessions'))
  assert(!html.includes('Manage decks'))

  // Statistics block and November recap figures removed
  assert(!html.includes('Brisbane meetups in 2026'))
  assert(!html.includes('sign-ups across our events'))
  assert(!html.includes('reported frequent ChatGPT use'))
  assert(!html.includes('Participation figures from our'))

  // People renamed to Organisers; Safety contacts block removed
  assert(html.includes('id="organisers"'))
  assert(html.includes('>Organisers<'))
  assert(!html.includes('id="people"'))
  assert(!html.includes('Primary Safety Contact'))
  assert(!html.includes('Alternative Safety Contact'))

  // Removed Peter LinkedIn CTA, Contact Peter & partnership enquiry; added Contact us & organiser LinkedIn links
  assert(!html.includes('Talk to Peter on LinkedIn'))
  assert(!html.includes('Contact Peter'))
  assert(!html.includes('Partnership enquiries'))
  assert(!html.includes('/logo.svg'))
  assert(!html.includes('/river.svg'))
  assert(html.includes('Contact us'))
  assert(html.includes('https://www.linkedin.com/in/peter-chen-984177266/'))
  assert(html.includes('https://www.linkedin.com/in/johnnycosgrove/'))
  assert(html.includes('https://www.linkedin.com/in/jernejkavka/'))

  // Code of Conduct points to the Codex Community Google Doc (under Join the community; removed duplicate from footer)
  assert.equal(html.match(/Code of Conduct/g).length, 1)
  assert(!html.includes('Workshop on GitHub'))
  assert(html.includes('https://docs.google.com/document/d/1vkjIoNmL7nlxjKnMwWLDG4bi6YjKhPWWlkgm2m_BivY/edit?tab=t.woiul2ik1t53'))

  // Independence notice and heading sanity
  assert(html.includes('Codex Community Brisbane is an independent, volunteer-led community. This website is independently operated and is not an official OpenAI website. Product names and trademarks belong to their respective owners.'))
  assert.equal(html.match(/<h1\b/g).length, 1)
  assert(!html.includes('undefined'))
})

test('each ferry stop has a readable event and the photo wall preserves the configured order', () => {
  const stops = [...html.matchAll(/<details id="meetup-(\d+)">([\s\S]*?)<\/details>/g)]
  assert.equal(stops.length, content.meetups.length)
  stops.forEach(([, number, body], i) => {
    assert.equal(Number(number), i + 1)
    assert(body.includes(content.meetups[i].month))
    assert(body.includes(content.meetups[i].luma))
  })
  const frames = [...html.matchAll(/data-photo="(\d+)"[^>]*>\s*<img[^>]+src="\/images\/([^"]+)"/g)]
  assert.deepEqual(frames.map(([, i, file]) => [Number(i),file]), content.photos.map(({image},i) => [i,image]))
  assert(html.includes('src="/images/riverfront.webp"'))
})

test('public assets exist, internal anchors resolve and links have destinations', () => {
  for (const [, url] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    assert(url)
    if (url.startsWith('#')) {
      assert(html.includes('id="' + url.slice(1) + '"'), url)
    } else if (url === '/admin') {
      assert(existsSync(new URL('../admin.html', import.meta.url)), url)
    } else if (url.startsWith('/')) {
      const path = url.startsWith('/src/') ? '..' + url : '../public' + url
      assert(existsSync(new URL(path, import.meta.url)), url)
    } else {
      assert.match(url, /^(https:|mailto:)/)
    }
  }
  for (const { url } of content.upcoming) assert.equal(new URL(url).protocol, 'https:')
})

test('events switch between a calendar invitation and external registration', () => {
  const empty = renderSite(template, { ...content, upcoming: [] })
  assert(empty.includes('hasn’t been announced'))
  const scheduled = renderSite(template, {
    ...content,
    upcoming: [
      { title: 'Test <event>', date: 'Example', place: 'Example', url: 'https://example.org/signup' },
    ],
  })
  assert(scheduled.includes('Test &lt;event&gt;'))
  assert(scheduled.includes('href="https://example.org/signup"'))
  assert(!scheduled.includes('hasn’t been announced'))
})

test('optional channels stay hidden when unset', () => {
  const example = renderSite(template, { ...content, links: { ...content.links, github: '', linkedin: '' } })
  assert(!example.includes('href=""'))
})
