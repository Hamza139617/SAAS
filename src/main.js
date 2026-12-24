import { createIcons, ArrowUpRight, ArrowRight, ArrowUp, CirclePlay, Menu, RotateCcw, UserRound, UsersRound, Check, ChevronDown, ChevronRight, X, Clock3, Building2, FileText, FolderOpen, Network, CircleCheck, History, Files, LayoutList, FileCheck2, CalendarDays, PenLine, CircleDashed, Mountain, Box } from 'lucide'
import { sampleProjects, agency, owner, summary, actionTitle, updateRequest } from './projects.js'
import { setupArt } from './art.js'

const icons = { ArrowUpRight, ArrowRight, ArrowUp, CirclePlay, Menu, RotateCcw, UserRound, UsersRound, Check, ChevronDown, ChevronRight, X, Clock3, Building2, FileText, FolderOpen, Network, CircleCheck, History, Files, LayoutList, FileCheck2, CalendarDays, PenLine, CircleDashed, Mountain, Box }
const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const icon = name => `<i data-lucide="${name}"></i>`
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const refreshIcons = () => createIcons({ icons, attrs: { 'aria-hidden': 'true' } })
const modal = $('dialog')
let projects = sampleProjects()
let active = 0
let client = false
let currentRequest
let origin
let activity = false

function requestRow(p, r, next) {
  const done = r.state === 'done'
  const text = { done: r.type === 'approval' ? 'Approved' : 'Received', open: 'Pending', review: 'In review', changes: 'Changes requested' }[r.state]
  const glyph = { brief: 'file-text', files: 'folder-open', approval: 'network' }[r.type]
  return `<button class="request" data-request="${r.type}">
    <span class="file-icon ${r.type}">${icon(glyph)}</span>
    <span class="item-title">${r.title}${next === r ? '<small>Next action</small>' : ''}</span>
    <span class="owner">${owner(p,r)}<small>Due ${r.due}</small></span>
    <span class="state ${done ? 'complete' : ''}">${icon(done ? 'circle-check' : 'clock-3')}${text}</span>
    ${icon('chevron-right')}
  </button>`
}

function board(p, full, celebrate) {
  const { next, count, total, ready } = summary(p, client)
  const who = next && owner(p,next)
  const label = actionTitle(p, next, client)
  const log = full && activity
  const clientTurn = next && who === p.client
  return `<div class="toolbar">
    <button class="project-btn" data-project aria-label="Switch project, ${p.name}, ${p.title}">
      <span class="project-logo ${active ? 'forma' : ''}">${icon(active ? 'box' : 'mountain')}</span>
      <span class="project-name">${p.name}</span>${icon('chevron-down')}
      <span class="project-title">${p.title}</span>
    </button>
    <div class="switch" role="group" aria-label="Workspace view">
      <button data-view="agency" aria-pressed="${!client}">${icon('building-2')} Agency view</button>
      <button data-view="client" aria-pressed="${client}">${icon('user-round')} Client view</button>
    </div>
  </div>
  <div class="summary ${ready ? 'ready' : ''} ${celebrate ? 'celebrate' : ''}">
    <div>
      <div class="overline">${client ? 'Your next action' : 'Next action'}</div>
      ${ready ? `<h3>${icon('circle-check')}Ready for kickoff</h3><p>All required items are complete.</p>` :
        `<button class="next" data-request="${next.type}"><span>${label}</span>${icon('arrow-right')}</button>
        <p><span class="avatar">${who.split(' ').map(w=>w[0]).join('')}</span>${who}${client === clientTurn ? ' (you)' : ''}<span class="dot">·</span>${icon('calendar-days')}Due ${next.due}</p>`}
    </div>
    <div class="progress">
      <div class="flex items-center justify-between gap-2">
        <b>${count} of ${total} complete</b>
        <span class="badge">${ready ? icon('check') : '<span class="signal"></span>'}${ready ? 'Ready for kickoff' : 'In progress'}</span>
      </div>
      <div class="meter" aria-hidden="true">${Array.from({length:total},(_,i)=>`<span class="${i<count?'filled':''}"></span>`).join('')}</div>
    </div>
  </div>
  ${full ? `<div class="tabs">
    <button data-tab="list" aria-pressed="${!activity}">${icon('layout-list')} Requests</button>
    <button data-tab="history" aria-pressed="${activity}">${icon('history')} Activity history</button>
  </div>` : ''}
  ${log ? `<ol class="log">${p.history.map(entry=>`<li>${icon('history')}${escape(entry)}</li>`).join('')}</ol>` :
    `<div class="requests">${p.requests.map(r=>requestRow(p,r,next)).join('')}</div>`}`
}

function render(celebrate = false) {
  const p = projects[active]
  $('.preview').innerHTML = board(p,false,celebrate)
  $('.full').innerHTML = board(p,true,celebrate)
  const { next } = summary(p,client)
  const verb = actionTitle(p,next,client)
  $('#hint').textContent = !next ? 'All set. Check the activity history or reopen a request in Agency view.' :
    owner(p,next) === (client ? p.client : agency) ? 'Open “' + verb + '” to continue.' :
    'Switch to ' + (client ? 'Agency' : 'Client') + ' view and select “' + actionTitle(p,next,!client) + '”.'
  refreshIcons()
}

function openDialog(title, content) {
  modal.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>
    <button data-close aria-label="Close">${icon('x')}</button></div>${content}`
  refreshIcons()
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}

function chooseProject() {
  openDialog('Onboarding board',projects.map((p,i)=>{
    const { next,count,total } = summary(p,false)
    return `<button class="project-option" data-select="${i}" aria-pressed="${i===active}">
      <strong>${p.name} · ${p.title}</strong><span>${actionTitle(p,next,false)} · ${count} of ${total} complete</span>
      ${next ? `<span>${owner(p,next)} · Due ${next.due} · In progress</span>` : ''}
    </button>`
  }).join(''))
}

const act = (key,text,secondary=false) => `<button class="btn ${secondary?'secondary':'primary'}" name="action" value="${key}" type="submit">${text}</button>`
const field = (label,value,disabled) => `<label>${label}<textarea name="answer" maxlength="300" ${disabled?'readonly':'required'}>${escape(value)}</textarea></label>`

function showRequest(type, mode = '') {
  const p = projects[active]
  const r = currentRequest = p.requests.find(item => item.type === type)
  const done = r.state === 'done'
  const editable = !done && client === (owner(p,r) === p.client)
  let content = ''
  let actions = ''
  if (type === 'approval') {
    const title = (r.subject === 'sitemap' ? 'Website sitemap' : 'Project scope') + ' · v' + p.version
    if (mode === 'note') {
      content = field('What should the agency change?', '', false)
      actions = '<button type="button" class="btn secondary" data-back>Back</button>' + act('changes','Send request')
    } else if (r.state === 'changes' && editable) {
      content = `<p class="note">${p.client} requested changes<br>“${escape(r.note)}”</p>
        ${field('Edit the ' + r.subject + ' (one item per line)',p.proposal.join('\n'),false)}`
      actions = act('revise','Send revision')
    } else {
      content = `<div class="proposal"><b>${icon('network')}${title}</b>${p.proposal.map(s=>`<div>${escape(s)}</div>`).join('')}</div>`
      if (r.state === 'changes') content += `<p class="note">Changes requested · ${escape(r.note)}</p>`
      if (editable) actions = '<button type="button" class="btn secondary" data-note>Request changes</button>' + act('approve','Approve')
    }
  }
  if (type === 'brief') {
    content = ['Business goals','Target audience','Project contact','Reference links'].map((s,i)=>field(s,p.brief[i],!editable)).join('')
    if (editable) actions = act('submit','Submit brief')
  }
  if (type === 'files') {
    content = `<p>${r.state === 'open' ? 'Requested sample files' : 'Submitted files'}</p>` +
      p.files.map(f=>`<div class="file-line">${icon('files')}${f}</div>`).join('')
    if (editable) actions = client ? act('send','Submit sample files') : act('return','Request new files',true) + act('accept','Accept files')
  }
  if (done && !client) actions = act('reopen','Reopen request',true)
  if (!done && !editable) actions = `<button type="button" data-swap class="btn primary">Switch to ${client?'Agency':'Client'} view</button>`
  const byline = done ? (type==='approval'?'Approved':'Received') : owner(p,r) + ' · Due ' + r.due
  openDialog(r.title,`<form><p class="byline">${p.name} · ${byline}</p>${content}<div class="actions">${actions}</div></form>`)
  if (mode === 'note') modal.querySelector('textarea').focus()
}

modal.addEventListener('input',e=>e.target.setCustomValidity(''))
modal.addEventListener('submit',e=>{
  e.preventDefault()
  const form = e.target
  const key = e.submitter.value
  const fields = [...form.querySelectorAll('textarea[required]')]
  for (const f of fields) {
    if (!f.value.trim()) {
      f.setCustomValidity('Please enter a response.')
      f.reportValidity()
      return
    }
  }
  const values = fields.map(f=>f.value.trim())
  let value = values[0]
  if (key === 'submit') value = values
  if (key === 'revise') value = value.split('\n').map(s=>s.trim()).filter(Boolean)
  const p = projects[active]
  const entry = updateRequest(p,currentRequest,key,value)
  const { ready } = summary(p,client)
  activity = false
  modal.close()
  render(ready)
  $('#announcement').textContent = entry + (ready ? '. Ready for kickoff.' : '. In progress.')
  const target = origin.querySelector('.summary')
  target.tabIndex = -1
  target.focus({ preventScroll: true })
  target.scrollIntoView({block:'nearest'})
})

document.addEventListener('click',event=>{
  const el = event.target.closest('button,a')
  const menu = $('.menu-btn')
  const expand = el === menu && menu.getAttribute('aria-expanded') === 'false'
  menu.setAttribute('aria-expanded',expand)
  $('#navigation').classList.toggle('expanded',expand)
  if (!el) {
    if (event.target === modal) {
      const b = modal.getBoundingClientRect()
      if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) modal.close()
    }
    return
  }
  const d = el.dataset
  origin = el.closest('.board') || origin
  if ('close' in d) modal.close()
  if ('project' in d) chooseProject()
  if ('select' in d) {
    active = Number(d.select)
    activity = false
    modal.close()
    render()
    origin.querySelector('[data-project]').focus({preventScroll:true})
  }
  if (d.view || d.tab) {
    if (d.view) client = d.view === 'client'
    if (d.tab) activity = d.tab === 'history'
    render()
    origin.querySelector(d.view ? `[data-view="${d.view}"]` : `[data-tab="${d.tab}"]`).focus({preventScroll:true})
  }
  if (d.request) showRequest(d.request)
  if (d.step) {
    event.preventDefault()
    origin = $('.full')
    client = true
    activity = false
    render()
    $('#demo').scrollIntoView({behavior:'instant'})
    showRequest(d.step)
  }
  if ('note' in d) showRequest('approval','note')
  if ('back' in d) showRequest('approval')
  if ('swap' in d) {
    client = !client
    render()
    showRequest(currentRequest.type)
  }
  if (el.matches('.reset')) {
    projects = sampleProjects()
    active = 0
    client = activity = false
    render()
    $('#announcement').textContent = 'Demo reset to Northline Studio. 2 of 3 complete.'
  }
  if (el.closest('.billing')) {
    const yearly = el === $('.billing button:last-child')
    all('.billing button').forEach(b=>b.setAttribute('aria-pressed',b===el))
    all('.price').forEach(price=>{
      const rate = price.querySelector('b')
      const annual = Number(rate.dataset.month) * 12 * .8
      rate.textContent = '$' + (yearly ? Math.round(annual) : rate.dataset.month)
      price.lastChild.textContent = yearly ? ' / year' : ' / month'
    })
  }
})

document.addEventListener('keydown', e=>{
  if (e.key === 'Escape' && $('#navigation').classList.contains('expanded')) $('.menu-btn').click()
})

render()
setupArt()
