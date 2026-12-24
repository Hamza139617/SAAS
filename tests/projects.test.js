import test from 'node:test'
import assert from 'node:assert/strict'
import { sampleProjects, summary, updateRequest, actionTitle, owner, agency } from '../src/projects.js'

test('approval, reopen and reset affect only the intended project', () => {
  const [north, forma] = sampleProjects()
  const { next,count } = summary(north,true)
  assert.equal(count,2)
  assert.equal(actionTitle(north,next,true),'Review sitemap')
  updateRequest(north,next,'approve')
  assert.equal(summary(north,false).ready,true)
  assert.match(north.history[0],/Maya Chen approved/)
  updateRequest(north,north.requests[0],'reopen')
  assert.equal(summary(north,true).next.type,'brief')
  assert.equal(summary(north,false).ready,false)
  assert.deepEqual(forma,sampleProjects()[1])
  assert.equal(summary(sampleProjects()[0],true).next.type,'approval')
})

test('change request transfers responsibility until revision', () => {
  const [p] = sampleProjects()
  const r = summary(p,true).next
  updateRequest(p,r,'changes','Add case studies')
  assert.equal(summary(p,true).ready,false)
  assert.equal(owner(p,r),agency)
  assert.throws(()=>updateRequest(p,r,'approve'))
  updateRequest(p,r,'revise',[...p.proposal,'Case studies'])
  assert.equal(owner(p,r),p.client)
  assert.equal(p.version,2)
  updateRequest(p,r,'approve')
  assert.equal(summary(p,true).count,3)
  assert.match(p.history[2],/case studies/)
})

test('a file submission requires acceptance even after all client tasks are complete', () => {
  const p = sampleProjects()[1]
  const [brief,files,approval] = p.requests
  assert.equal(summary(p,true).next,brief)
  assert.equal(summary(p,false).next,files)
  updateRequest(p,files,'return')
  updateRequest(p,brief,'submit',['Grow','Designers','Leo','example.org'])
  updateRequest(p,files,'send')
  updateRequest(p,approval,'approve')
  assert.equal(summary(p,true).count,2)
  assert.equal(summary(p,false).ready,false)
  assert.throws(()=>updateRequest(p,files,'send'))
  updateRequest(p,files,'accept')
  assert.equal(summary(p,false).ready,true)
})
