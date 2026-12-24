export function sampleProjects() {
  return [
    {
      name: 'Northline Studio', title: 'Website Redesign', client: 'Maya Chen',
      brief: ['Increase inquiries for residential design work.', 'Homeowners planning a renovation in the Pacific Northwest.', 'Maya Chen, creative director', 'https://example.com/inspiration'],
      files: ['Northline-logo.svg', 'Brand-guidelines.pdf', 'Project-photos.zip'],
      proposal: ['Home', 'Studio', 'Selected work', 'Project detail', 'Contact'],
      version: 1,
      requests: [
        { type: 'brief', title: 'Project brief', due: 'Monday', state: 'done' },
        { type: 'files', title: 'Brand assets', due: 'Tuesday', state: 'done' },
        { type: 'approval', title: 'Sitemap approval', subject: 'sitemap', due: 'Thursday', state: 'open' },
      ],
      history: ['Alex Morgan requested sitemap approval', 'Alex Morgan accepted the brand assets', 'Maya Chen submitted 3 brand files', 'Maya Chen submitted the project brief'],
    },
    {
      name: 'Forma Goods', title: 'Brand Identity', client: 'Leo Park',
      brief: ['', '', 'Leo Park, founder', ''],
      files: ['Packaging.jpg', 'Collection.jpg'],
      proposal: ['Brand strategy', 'Logo suite', 'Color and type system', 'Packaging concept', 'Brand guidelines'],
      version: 1,
      requests: [
        { type: 'brief', title: 'Project brief', due: 'Wednesday', state: 'open' },
        { type: 'files', title: 'Product photos', due: 'Thursday', state: 'review' },
        { type: 'approval', title: 'Scope approval', subject: 'scope', due: 'Friday', state: 'open' },
      ],
      history: ['Leo Park submitted 2 product photos', 'Alex Morgan shared the project scope', 'Alex Morgan requested a project brief'],
    },
  ]
}

export const agency = 'Alex Morgan'
export const owner = (p, r) => ['changes', 'review'].includes(r.state) ? agency : p.client

export function summary(p, clientView) {
  const pending = p.requests.filter(r => r.state !== 'done')
  const next = pending.find(r => owner(p, r) === (clientView ? p.client : agency)) || pending[0]
  const count = p.requests.length - pending.length
  return { next, count, total: p.requests.length, ready: !next }
}

export function actionTitle(p, r, clientView) {
  if (!r) return 'Ready for kickoff'
  if (r.state === 'changes') return clientView ? 'Waiting for revised ' + r.subject : 'Revise ' + r.subject
  if (r.state === 'review') return clientView ? 'Waiting for agency review' : 'Review ' + r.title.toLowerCase()
  if (!clientView) return 'Waiting for ' + r.title.toLowerCase()
  if (r.type === 'brief') return 'Complete project brief'
  if (r.type === 'files') return 'Submit ' + r.title.toLowerCase()
  return 'Review ' + r.subject
}

// Each transition records its actor before ownership changes.
export function updateRequest(p, r, action, value) {
  const previous = r.state
  const valid = {
    done: ['reopen'], review: ['accept', 'return'], changes: ['revise'],
    open: { approval: ['approve', 'changes'], brief: ['submit'], files: ['send'] }[r.type],
  }
  if (!valid[previous].includes(action)) throw new Error('Invalid request transition')
  const name = r.title.toLowerCase()
  let entry
  switch (action) {
    case 'reopen':
      r.state = 'open'
      entry = agency + ' reopened ' + name
      break
    case 'approve':
      r.state = 'done'
      entry = p.client + ' approved the ' + r.subject + ' (v' + p.version + ')'
      break
    case 'changes':
      r.state = 'changes'
      r.note = value
      entry = p.client + ' requested changes to the ' + r.subject + ' — “' + value + '”'
      break
    case 'revise':
      r.state = 'open'
      p.version++
      p.proposal = value
      entry = agency + ' shared a revised ' + r.subject + ' (v' + p.version + ')'
      break
    case 'submit':
      r.state = 'done'
      p.brief = value
      entry = p.client + ' submitted the project brief'
      break
    case 'send':
      r.state = 'review'
      entry = p.client + ' submitted ' + name + ' for review'
      break
    case 'accept':
      r.state = 'done'
      entry = agency + ' accepted the ' + name
      break
    case 'return':
      r.state = 'open'
      entry = agency + ' requested new ' + name
      break
  }
  p.history.unshift(entry)
  return entry
}
