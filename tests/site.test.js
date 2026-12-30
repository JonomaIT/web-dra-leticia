// Abre site/ no Chrome já instalado e confere o que não pode quebrar para quem quer agendar.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'

const root = join(import.meta.dirname, '..', 'site')
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' }
const bookButton = '.hero a[href^="https://wa.me/"]'
let server, browser, url

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(new URL(req.url, 'http://x').pathname)
    const file = join(root, path.endsWith('/') || path.endsWith('\\') ? 'index.html' : path)
    try {
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready))
  url = `http://127.0.0.1:${server.address().port}/`
  browser = await chromium.launch({ channel: 'chrome' })
})

after(async () => {
  await browser?.close()
  server?.close()
})

async function open(width, height, { blockScript = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
  // Mapas e outros domínios ficam de fora: o teste não depende da internet
  await page.route((u) => !u.href.startsWith(url), (route) => route.abort())
  if (blockScript) await page.route('**/main.js', (route) => route.abort())
  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  return page
}

for (const [width, height] of [[320, 740], [360, 640], [375, 667], [390, 844], [768, 1024], [1440, 900]]) {
  test(`${width}x${height}: sem rolagem lateral e botão de agendar inteiro e livre`, async () => {
    const page = await open(width, height)
    await page.waitForFunction(() => document.querySelector('.whatsapp-float.is-hidden'))
    const m = await page.evaluate((selector) => {
      const button = document.querySelector(selector).getBoundingClientRect()
      return {
        pageWidth: document.documentElement.scrollWidth,
        bottom: button.bottom,
        // O elemento no topo, em cada canto do botão, tem de ser o próprio botão
        covered: [button.left + 12, button.right - 12].some((x) => !document.elementFromPoint(x, button.bottom - 12)?.closest(selector)),
      }
    }, bookButton)
    assert.equal(m.pageWidth, width)
    assert.ok(m.bottom <= height, `o botão termina em ${m.bottom} px`)
    assert.ok(!m.covered, 'algo cobre o botão')
    await page.locator('#services').scrollIntoViewIfNeeded()
    await page.waitForFunction(() => !document.querySelector('.whatsapp-float.is-hidden'))
    await page.close()
  })
}

test('menu do celular pelo teclado', async () => {
  const page = await open(320, 740)
  const focused = () => page.evaluate(() => {
    const el = document.activeElement
    return { menu: Boolean(el.closest('#menu')), toggle: el.matches('.menu-toggle'), main: Boolean(el.closest('main')) }
  })

  await page.focus('.menu-toggle')
  await page.keyboard.press('Tab')
  assert.ok((await focused()).main, 'fechado: o Tab vai do botão direto para o conteúdo')

  await page.focus('.menu-toggle')
  await page.keyboard.press('Enter')
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    assert.ok((await focused()).menu, `aberto: o Tab ${i + 1} fica no menu`)
  }
  await page.keyboard.press('Tab')
  assert.ok(!(await focused()).main, 'aberto: o Tab não chega ao conteúdo de trás')

  await page.keyboard.press('Escape')
  assert.ok((await focused()).toggle, 'o Esc fecha e devolve o foco ao botão')

  await page.keyboard.press('Enter')
  await page.click('#menu a[href="#contact"]')
  assert.equal(await page.locator('main').evaluate((el) => el.inert), false, 'escolher um link libera o conteúdo')
  await page.close()
})

test('o conteúdo aparece sem o main.js e, com ele, ao rolar', async () => {
  const hidden = (page) => page.$$eval('.reveal', (els) => els.filter((el) => getComputedStyle(el).opacity !== '1').length)

  const withoutScript = await open(1440, 900, { blockScript: true })
  assert.equal(await hidden(withoutScript), 0)
  await withoutScript.close()

  const page = await open(1440, 900)
  assert.ok(await page.locator('.is-waiting').count() > 0, 'a entrada ao rolar continua ligada')
  for (const block of await page.locator('.reveal').all()) await block.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => !document.querySelector('.is-waiting'))
  await page.close()
})

test('dados para buscadores são JSON válido, com os dois endereços', async () => {
  const page = await open(1440, 900)
  const clinics = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
  await page.close()
  assert.equal(clinics.length, 2)
  for (const clinic of clinics) assert.ok(clinic.address.streetAddress)
})
