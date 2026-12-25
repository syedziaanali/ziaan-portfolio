// Everything the site says. Facts come from the two resumes; edit here, not in the components.
export const me = {
  name: 'Syed Ziaan Ali', initials: 'SZ',
  roles: ['Multi-disciplinary developer', 'AI/ML enthusiast', 'Digital marketer', 'Creative content creator'],
  email: 'ziaanali.work@gmail.com',
  // Add a real URL and the button appears in the contact section and the menu.
  socials: { LinkedIn: 'https://www.linkedin.com/in/syed-ziaan-ali-01a148343/', Instagram: 'https://www.instagram.com/ziaanali_22/', GitHub: '' }
}
export const about = {
  title: 'A little about me.',
  body: [
    'I’m a third-year B.Tech Computer Science (Data Science) student in Nagpur who builds websites and full-stack Flask apps, wires up AI with the Gemini API, and automates the repetitive parts in n8n.',
    'The other half of me plans, shoots and edits. I’ve been making automotive and aviation content since 2022, and I lead marketing for GDG JDCOEM. So I can build the product and tell people why it matters.'
  ],
  facts: [['4+', 'Years creating content'], ['5', 'Projects built'], ['3rd', 'Year, B.Tech CSE (Data Science)'], ['Lead', 'Marketing, GDG JDCOEM']]
}
export const crafts = [
  { name: 'Web Development', color: '#6b43e6', text: 'Responsive sites and full-stack apps, from first layout to a live page.', tags: ['Front-end development', 'Responsive web design', 'Portfolio & business websites', 'Flask web apps', 'Full-stack development'] },
  { name: 'AI / ML & Automation', color: '#e9b93c', text: 'Practical AI features, and workflows that quietly do the boring work.', tags: ['Generative AI', 'Google Gemini API', 'Machine learning', 'Predictive analytics', 'n8n workflow automation', 'API integration & webhooks'] },
  { name: 'Digital Marketing', color: '#f0416c', text: 'Content people stop for, planned and posted with a reason.', tags: ['Social media marketing', 'Content marketing', 'Content planning', 'Short-form video (Reels)', 'Brand storytelling', 'Audience engagement', 'Event promotion'] },
  { name: 'Creative & Visual Production', color: '#a9e034', text: 'Shot, cut, graded and designed by the same pair of hands.', tags: ['Video editing', 'Cinematic editing', 'Color grading', 'Graphic design', 'Thumbnail design', 'Photography', 'Videography'] }
]
// To show a real screenshot, import it at the top of this file and add `image: thatImport` to a project.
export const projects = [
  { name: 'UrbanPulse AI', kind: 'Smart city intelligence & urban management', text: 'An AI-powered full-stack web application for smart city intelligence, predictive analytics and urban management.', tags: ['Data Science', 'Artificial Intelligence', 'Machine Learning', 'Predictive Analytics', 'Intelligent Automation'] },
  { name: 'Go Green', kind: 'Smart waste management system, academic project', text: 'A web platform where people file garbage complaints with photo uploads, follow the waste collection schedule, view a dashboard and earn reward points.', tags: ['HTML', 'CSS', 'JavaScript', 'Tailwind CSS', 'Chart.js', 'Python', 'Flask', 'SQLite'] },
  { name: 'Health GuardAI', kind: 'AI-powered health analysis system, 2nd-year academic project', text: 'Takes a user’s symptoms and returns AI-generated analysis through the Google Gemini API, with a Flask backend handling responses.', tags: ['Python', 'Flask', 'Google Gemini API', 'HTML', 'CSS', 'JavaScript'] },
  { name: 'Interstruct Website', kind: 'Startup website', text: 'The complete website for my startup, Interstruct. I designed and developed it, and took it from concept to a live site.', tags: ['Website design', 'Website development'] },
  { name: 'Personal Portfolio', kind: 'Website development', text: 'My own portfolio, designed and built to show my work and my website development skills.', tags: ['Website design', 'Website development'] }
]
// [title, caption, image?]  Import a photo or a reel cover and pass it as the third item.
export const gallery = [
  ['Automotive content', 'Cars, shot and cut for Instagram.'], ['Aviation content', 'Aircraft, planned, shot and edited for Instagram.'],
  ['Instagram Reels', 'Planned, shot, edited and published end to end.'], ['Cinematic video editing', 'Sound sync, pacing and story.'],
  ['Color grading', 'A consistent look from clip to clip.'], ['Photography', 'Event photography for GDG and the college SRC.'],
  ['Videography', 'Behind the camera for GDG and college events.'], ['Social media creatives', 'Made for GDG and the Student Representative Council.'],
  ['Event promo videos', 'Highlights and promos for student events.'], ['Graphic design', 'Posters, pamphlets, banners and thumbnails.']
]
export const path = [
  { role: 'AI/ML Intern', org: 'Pixonix Software Technology', when: 'May 2026 – July 2026', color: '#5cc3d6', points: ['Built automated workflows in n8n using triggers, APIs, webhooks and data processing.', 'Automated repetitive tasks and connected services through API integrations.'] },
  { role: 'Marketing Lead', org: 'Google Developer Groups (GDG) JDCOEM', when: '2026 – Present', color: '#6b43e6', points: ['Lead marketing, working with the core team on event promotion, content planning and community outreach.', 'Before that, Marketing Team Member (2025 – June 2026): videography, photography, video editing and social media creatives.'] },
  { role: 'Founder & Website Developer', org: 'Interstruct', when: 'Startup', color: '#f0416c', points: ['Started and ran the startup, handling its brand and online presence.', 'Designed and developed the Interstruct website.'] },
  { role: 'Digital Content Creator & Social Media Manager', org: 'Self-employed / Instagram portfolio', when: '2022 – Present', color: '#a9e034', points: ['Plan, shoot, edit and publish automotive and aviation Reels.', 'Manage scheduling, publishing, audience engagement, thumbnails and visual branding.'] },
  { role: 'Member, Visual & Arts Club (VAC)', org: 'Student Representative Council (SRC)', when: '2025 – June 2026', color: '#e9b93c', points: ['Designed posters, pamphlets, banners, thumbnails and promotional creatives.', 'Produced event videos and photography, and edited content for the college’s social media.'] }
]
export const education = [
  { name: 'Class X (SSC)', place: 'Asiatic Central School, Nagpur', note: '', key: 'X' },
  { name: 'Class XII', place: 'SFS College, Nagpur', note: '', key: 'XII' },
  { name: 'B.Tech, Computer Science Engineering (Data Science)', place: 'JD College of Engineering and Management, Nagpur', note: 'Currently pursuing, 3rd year', key: 'B.TECH' }
]
export const tools = [
  { group: 'Development', color: '#6b43e6', items: ['HTML', 'CSS', 'JavaScript', 'Tailwind CSS', 'Python', 'Flask', 'Java', 'SQLite', 'Chart.js'] },
  { group: 'AI & automation', color: '#d8d1c5', items: ['Google Gemini API', 'ChatGPT', 'OpenAI', 'n8n'] },
  { group: 'Creative', color: '#a9e034', items: ['Adobe Premiere Pro', 'Adobe Photoshop', 'CapCut', 'Instagram'] }
]
// The film strip: each section's length in screens, and how many steps it plays through.
export const sections = [
  { id: 'hero', label: 'Hero', len: 2.6 }, { id: 'about', label: 'About', len: 2 }, { id: 'build', label: 'Build', len: 4, steps: 4 },
  { id: 'work', label: 'Work', len: 4.8, steps: 5 }, { id: 'creative', label: 'Creative', len: 4.8, steps: 10 }, { id: 'path', label: 'Path', len: 4.8, steps: 5 },
  { id: 'education', label: 'Learning', len: 2.8, steps: 3 }, { id: 'tools', label: 'Tools', len: 2.2 }, { id: 'contact', label: 'Contact', len: 1.3 }
]
let at = 0
for (const s of sections) { s.start = at; at += s.len }
export const total = at
export const byId = Object.fromEntries(sections.map((s) => [s.id, s]))
// Where a section is in its steps: { i: current step, f: smooth position between steps }
export function stepAt(sec, s) {
  const x = Math.min(Math.max(((s - sec.start) / sec.len - .09) / .84, 0), .9999) * sec.steps, i = Math.floor(x), t = Math.min((x - i) / .34, 1)
  return { i, f: i ? i - 1 + t * t * (3 - 2 * t) : 0, frac: x - i }
}
export const stepStart = (sec, i) => sec.start + sec.len * (.09 + .84 * (i + .5) / sec.steps)
