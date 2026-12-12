// Edit this file to update the site. Local images are relative to public/images.
// Use an empty string for an unavailable channel. Only add confirmed event dates.
export const links = {
  whatsapp: 'https://chat.whatsapp.com/CnsEfSmbiph84qZEXAXTya',
  discord: 'https://discord.gg/v2k9bhMsX',
  luma: 'https://luma.com/codex-community?utm_source=oaidevs',
  linkedin: '', // Community page, when available
  github: '',   // Community organisation, when available
  contact: 'mailto:johnbernardcosgrove@gmail.com?cc=peterdchan2017@gmail.com&subject=Codex%20Community%20Brisbane',
  conduct: 'https://docs.google.com/document/d/1vkjIoNmL7nlxjKnMwWLDG4bi6YjKhPWWlkgm2m_BivY/edit?tab=t.woiul2ik1t53',
  workshopRepo: 'https://github.com/ZhiweiChen-coder/codex-recipe-finder-starter',
  november: 'https://codex-brisbane-november-2026.peterdchan2017.chatgpt.site/',
  devday: 'https://codex-brisbane-devday-2026.peterdchan2017.chatgpt.site/',
  gameLab: 'https://codex-meetup-1409.vercel.app/',
  brisbaneGo: 'https://brisbane-go-0108.vercel.app/',
  brisbane2032: 'https://build-brisbane-2032.peterdchan2017.chatgpt.site/',
}

export const upcoming = [
  // { title: 'Event title', date: 'Day, date and time AEST', place: 'Venue', url: 'Registration URL' },
]

export const meetups = [
  {
    month: 'July', title: 'Build Week Brisbane',
    description: 'Our first Brisbane get-together brought people around the same table to try Codex, talk through ideas and start building with AI.',
    photo: 'build-week.webp', luma: 'https://luma.com/cr6ldqu4',
  },
  {
    month: 'September', title: 'Community meetup',
    description: 'After lightning talks, we put one game brief to three models. The challenge was to rebuild Brisbane Go, then play the results and see what had changed.',
    photo: 'september.webp', url: links.gameLab, label: 'See the experiment', luma: 'https://luma.com/waqcl0zy',
  },
  {
    month: 'October', title: 'DevDay Exchange',
    description: 'We unpacked the DevDay announcements and made short animations with Codex and Remotion. Our ten-second brief featured a kangaroo cycling through South Bank.',
    photo: 'october.webp', url: links.devday, label: 'Open the workshop', luma: 'https://luma.com/mojp4yl6',
  },
  {
    month: 'November', title: 'Project showcase & sprint',
    description: 'After a project showcase with JK, we imagined Brisbane in 2032. Each builder chose a venue, designed for a visitor and pitched their idea to the room.',
    photo: 'november.webp', url: links.november, label: 'View the meetup slides', luma: 'https://luma.com/0uyxiwqo',
  },
]

export const artefacts = [
  {
    title: 'Build Brisbane 2032', tag: 'Collaborative workshop', image: 'stadium.webp',
    alt: 'A student concept for Brisbane Stadium in the 3D venue workshop.',
    description: 'What would a visitor notice first? Choose one of six venues, sketch an arrival moment and turn that idea into a 3D design with Codex.',
    url: links.brisbane2032, label: 'Open the workshop',
  },
  {
    title: 'Brisbane Go', tag: 'Game experiment', image: 'brisbane-go.webp',
    alt: 'An ibis beside the riverwalk in the original Brisbane Go game.',
    description: 'Follow the river and find local wildlife in a playable Brisbane. This was the starting point for our September experiment with three different builds of the same game.',
    url: links.brisbaneGo, label: 'Play the original',
  },
  {
    title: 'The Odyssey', tag: 'Creative coding', image: 'odyssey.webp',
    alt: 'An illustrated ship at sunset on the cover of The Odyssey, A Journey Home.',
    description: 'Peter Chen used Codex and Remotion to tell a three-minute story with animated maps, illustrations and sound. The DevDay workshop walks through how he made it.',
    url: links.devday, label: 'See the workshop slides',
  },
]

export const organisers = [
  {
    name: 'John ‘JC’ Cosgrove', image: 'john.webp', position: '50% 50%',
    role: 'Codex Ambassador, Brisbane', bio: 'Chief Strategy & Innovation Officer at Cloudwerx',
    linkedin: 'https://www.linkedin.com/in/johnnycosgrove/',
  },
  {
    name: 'Peter Chen', image: 'peter.webp', position: '50% 40%',
    role: 'Codex Brisbane Community Lead', bio: 'AI researcher and builder',
    linkedin: 'https://www.linkedin.com/in/peter-chen-984177266/',
  },
  {
    name: 'Jernej Kavka (JK)', image: 'jernej.webp', position: '50% 0%',
    role: 'Brisbane AI event organiser', bio: 'AI Architect at Avanade and Microsoft AI MVP',
    linkedin: 'https://www.linkedin.com/in/jernejkavka/',
  },
]

export const photos = [
  { image:'group.webp', caption:'DevDay Exchange · October 2026', alt:'The DevDay group together in front of the wood-panelled stage.' },
  { image:'workshop.webp', caption:'At the tables · DevDay Exchange', alt:'Attendees listening and laughing together at the workshop tables.' },
  { image:'build-week.webp', caption:'Our first meetup · July 2026', alt:'The early Brisbane community gathered behind a table of laptops and event materials.' },
  { image:'september.webp', caption:'Community meetup · September 2026', alt:'Members of the September meetup posing together between rows of desks.' },
  { image:'demo.webp', caption:'JC on stage · DevDay Exchange', alt:'John Cosgrove speaking into a microphone in front of the audience.' },
  { image:'devday.webp', caption:'Opening the evening · DevDay Exchange', alt:'Peter Chen speaking on stage with the DevDay presentation behind him.' },
]
