const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const icon = name => `<span data-icon="${name}"></span>`
const label = (number,text) => `<p class="section-label mono"><span aria-hidden="true">${number}</span>${text}</p>`
const img = (file, alt, cls='') => `<img class="${cls}" src="/images/${esc(file)}" alt="${esc(alt)}" loading="lazy" decoding="async">`
const outside = (href, title, cls='text-link') => {
  if (!href) return ''
  const isMail = href.startsWith('mailto:')
  return `<a href="${esc(href)}" class="${cls}"${isMail ? '' : ' target="_blank" rel="noopener noreferrer"'}>${esc(title)}${icon('up-right')}</a>`
}

export function renderSite(html, {links,upcoming,meetups,artefacts,organisers,photos,faqs=[]}) {
  const frames = photos.map(({image,alt,caption},i)=>`
    <figure>
      <button data-photo="${i}" type="button" aria-label="Enlarge photo ${i+1} of ${photos.length}, ${esc(caption)}" aria-haspopup="dialog">
        ${img(image,alt)}<span class="circle">${icon('expand')}</span>
      </button>
      <figcaption>${esc(caption)}</figcaption>
    </figure>`)
  const split = Math.ceil(frames.length / 2)
  const section = `
    <section class="wrap chapter" id="community" aria-labelledby="about-title">
      ${label('01','Our community')}
      <div class="intro">
        <h2 id="about-title">Built by the community,<br><em>for the community.</em></h2>
        <div class="prose">
          <p>We’re a volunteer-led group of developers, researchers, designers, entrepreneurs and AI enthusiasts in Brisbane.</p>
          <p>At our meetups, someone opens a laptop and shows how they made something with Codex. Then we try it together. Bring a half-finished project or just a question.</p>
        </div>
      </div>
      <div class="gallery-meta">
        <h3>Community moments</h3>
        <div class="switcher" hidden>
          <button class="circle" data-step="-1" aria-label="Previous photos">${icon('left')}</button>
          <button class="circle" data-step="1" aria-label="Next photos">${icon('right')}</button>
        </div>
      </div>
      <div class="moments" role="group" aria-label="Community moments">
        <div class="film">${frames.slice(0,split).join('')}</div>
        <div class="film">${frames.slice(split).join('')}</div>
      </div>
    </section>
    <section class="wrap chapter" id="events" aria-labelledby="event-title">
      ${label('02','Events')}
      <div class="next">
        <h2 id="event-title">Upcoming events</h2>
        ${!upcoming.length ? `<div class="prose"><p>Our next Brisbane date hasn’t been announced yet. Join the conversation or follow the calendar for new events.</p>
          <div class="actions">${outside(links.luma,'Luma calendar','pill primary')}<a class="text-link" href="#join">Stay connected ${icon('down')}</a></div></div>` : ''}
      </div>
      ${upcoming.map(event=>`<article class="upcoming"><div><h3>${esc(event.title)}</h3><p>${esc(event.date)} · ${esc(event.place)}</p></div>${outside(event.url,'Register','pill primary')}</article>`).join('')}
      <div class="section-head">
        <h3>Our 2026 journey</h3>
      </div>
      <div class="archive">
        ${meetups.map((event,i)=>`
          <details id="meetup-${i+1}">
            <summary>
              <span class="mono">${esc(event.month)}</span>
              ${img(event.photo,'')}
              <span>${esc(event.title)}</span><span class="circle">${icon('plus')}</span>
            </summary>
            <div class="detail">
              <p>${esc(event.description)}</p>
              <div class="detail-links">
                ${outside(event.luma,'View event on Luma')}
                ${outside(event.url,event.label)}
              </div>
            </div>
          </details>`).join('')}
      </div>
    </section>
    <section class="wrap chapter builds" id="artefacts" aria-labelledby="artefacts-title">
      ${label('03','Artefacts')}
      <div class="section-head">
        <h2 id="artefacts-title">Community artefacts</h2>
        <div class="switcher" hidden>
          <span class="mono" id="index"></span>
          <button class="circle" data-step="-1" aria-label="Previous artefact">${icon('left')}</button>
          <button class="circle" data-step="1" aria-label="Next artefact">${icon('right')}</button>
        </div>
      </div>
      <div id="work" aria-live="polite">
        ${artefacts.map(item=>`
          <article class="project">
            ${img(item.image,item.alt)}
            <div>
              <p class="mono">${esc(item.tag)}</p>
              <h3>${esc(item.title)}</h3>
              <p>${esc(item.description)}</p>
              ${outside(item.url,item.label,'pill light')}
            </div>
          </article>`).join('')}
      </div>
    </section>
    <section class="wrap chapter" id="organisers" aria-labelledby="organisers-title">
      ${label('04','Organisers')}
      <h2 id="organisers-title">Meet the organisers</h2>
      <div class="people">
        ${organisers.map(person=>`
          <article>
            <div class="portrait" style="--focus:${esc(person.position)}">${img(person.image,person.name)}</div>
            <h3>${esc(person.name)}</h3><p>${esc(person.role)}</p><p>${esc(person.bio)}</p>
            ${outside(person.linkedin,'LinkedIn','text-link person-linkedin')}
          </article>`).join('')}
      </div>
    </section>
    <section class="wrap chapter" id="join" aria-labelledby="join-title">
      ${label('05','2027 and beyond')}
      <div class="join-layout">
        <div>
          <h2 id="join-title">Join the community</h2>
          <p>What should we build together in 2027? We’d love to hear your ideas for a workshop, a hackathon or a collaboration with another Brisbane group.</p>
          <div class="join-conduct">${outside(links.conduct,'Code of Conduct')}</div>
        </div>
        <div class="networks">
          ${outside(links.whatsapp,'WhatsApp')}${outside(links.discord,'Discord')}${outside(links.luma,'Luma calendar')}
          ${outside(links.contact,'Contact us')}
          ${outside(links.linkedin,'LinkedIn')}${outside(links.github,'GitHub')}
        </div>
      </div>
    </section>
    ${faqs.length ? `<section class="wrap chapter" id="faq" aria-labelledby="faq-title">
      ${label('06','FAQ')}
      <div class="faq-layout">
        <h2 id="faq-title">Frequently asked <em>questions</em></h2>
        <div class="questions">
          ${faqs.map(({question,answer,section,channel,label})=>`
            <details>
              <summary><span>${esc(question)}</span><span class="circle">${icon('plus')}</span></summary>
              <div class="answer">
                <p>${esc(answer)}</p>
                ${section ? `<a class="text-link" href="#${esc(section)}">${esc(label)}${icon('up')}</a>` : outside(links[channel],label)}
              </div>
            </details>`).join('')}
        </div>
      </div>
    </section>` : ''}`
  const footer = `
    <div class="footer-top">
      <a class="wordmark" href="#top">Codex Community Brisbane</a>
      <div>
        ${outside(links.contact,'Contact us')}
        <a href="/admin" class="text-link">Admin${icon('up-right')}</a>
      </div>
      <a class="circle" href="#top" aria-label="Back to top">${icon('up')}</a>
    </div>`
  return html.replace('<!-- community -->',()=>section).replace('<!-- footer -->',()=>footer)
}
