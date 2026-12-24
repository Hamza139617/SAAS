import { test, expect } from '@playwright/test'

test.beforeEach(async ({page})=>{
  await page.goto('/')
  await expect(page.locator('.preview .next')).toHaveText('Waiting for sitemap approval')
})

test('approval, history, reopening and reset from the guided demo',async ({page})=>{
  const board = page.locator('.full')
  await page.locator('.hero .primary').click()
  await expect(page).toHaveURL(/#demo$/)
  await board.getByText('Client view').click()
  await board.getByText('Review sitemap').click()
  await expect(page.getByRole('dialog')).toContainText('Selected work')
  await page.getByRole('button',{name:'Approve',exact:true}).click()
  await expect(board.locator('.badge')).toHaveText('Ready for kickoff')
  await expect(page.locator('.preview .progress')).toContainText('3 of 3 complete')
  await board.getByText('Activity history').click()
  await expect(board.locator('li').first()).toContainText('Maya Chen approved')
  await board.getByText('Agency view').click()
  await board.getByRole('button',{name:'Requests',exact:true}).click()
  await board.getByText('Sitemap approval').click()
  await page.getByText('Reopen request').click()
  await expect(board.locator('.badge')).toHaveText('In progress')
  await expect(board.locator('.next')).toContainText('Waiting for sitemap approval')
  await page.getByText('Reset demo').click()
  await expect(board.locator('.progress')).toContainText('2 of 3 complete')
  await board.getByText('Activity history').click()
  await expect(board).not.toContainText('reopened')
})

test('change note, project switching, revision and approval on mobile',async ({page})=>{
  await page.setViewportSize({width:375,height:812})
  const board = page.locator('.preview')
  await board.getByText('Client view').click()
  await board.locator('.next').click()
  await page.getByText('Request changes',{exact:true}).click()
  await page.locator('dialog textarea').fill('  ')
  await page.getByText('Send request').click()
  await expect(page.locator('dialog')).toBeVisible()
  await page.locator('dialog textarea').fill('Please include <blog> & events')
  await page.getByText('Send request').click()
  await board.getByText('Agency view').click()
  await expect(board.locator('.summary')).toContainText('Alex Morgan')
  for (const name of ['Forma Goods','Northline Studio']) {
    await board.locator('.project-btn').click()
    await page.locator('dialog').getByText(name,{exact:false}).click()
  }
  await board.getByText('Revise sitemap').click()
  await expect(page.locator('.note')).toContainText('<blog> & events')
  await page.locator('dialog textarea').fill('Home\nBlog\nEvents')
  await page.getByText('Send revision').click()
  await board.getByText('Client view').click()
  await board.locator('.next').click()
  await expect(page.locator('.proposal')).toContainText('Blog')
  await page.getByText('Approve',{exact:true}).click()
  await expect(page.locator('.full .badge')).toHaveText('Ready for kickoff')
})

test('second project brief, file review and final approval',async ({page})=>{
  const board = page.locator('.full')
  await board.locator('.project-btn').click()
  await page.locator('dialog').getByText(/Forma Goods/).click()
  await board.locator('.next').click()
  await page.getByText('Request new files').click()
  await board.getByText('Client view').click()
  await board.locator('.next').click()
  for (const input of await page.locator('textarea').all()) await input.fill('Sample answer')
  await page.getByText('Submit brief').click()
  await board.locator('.next').click()
  await page.getByText('Submit sample files').click()
  await board.locator('.next').click()
  await page.getByText('Approve',{exact:true}).click()
  await expect(board.locator('.progress')).toContainText('2 of 3 complete')
  await board.getByText('Agency view').click()
  await board.locator('.next').click()
  await page.getByText('Accept files').click()
  await expect(board.locator('.badge')).toHaveText('Ready for kickoff')
})

test('navigation, pricing, FAQ and responsive widths',async ({page})=>{
  for (const width of [320,375,560,760,768,910,1024,1280,1920]) {
    await page.setViewportSize({width,height:800})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
  }
  await page.setViewportSize({width:390,height:850})
  await page.getByLabel('Toggle navigation').click()
  await page.locator('nav').getByText('Pricing').click()
  await page.getByText(/Yearly/).click()
  await expect(page.locator('.price').first()).toContainText('$144 / year')
  await page.getByText('Monthly').click()
  await expect(page.locator('.price').first()).toContainText('$15 / month')
  await page.getByText('Who is Relayboard for?').click()
  await expect(page.locator('details[open] p')).toBeVisible()
})

test('static walkthrough is reversible with WebGL disabled',async ({page})=>{
  await page.addInitScript(()=>{
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(id,...rest) {
      return id.startsWith('webgl') ? null : getContext.call(this,id,...rest)
    }
  })
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.reload()
  await page.evaluate(()=>document.fonts.ready)
  const hashes = []
  for (const i of [0,1,2,3,2,1,0]) {
    await page.locator('.steps article').nth(i).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await page.waitForTimeout(250)
    const data = await page.locator('.walk-art .art-slot canvas').evaluate(el=>el.toDataURL().length)
    hashes.push(data)
  }
  expect(new Set(hashes.slice(0,4)).size).toBe(4)
  expect(hashes).toEqual([...hashes].reverse())
})
