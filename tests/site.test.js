// Abre site/ no Chrome já instalado e confere o que não pode quebrar para quem quer agendar.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'

const root = join(import.meta.dirname, '..', 'site')
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' }
const bookButton = '.abertura a[href^="https://wa.me/"]'
let server, browser, url

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(new URL(req.url, 'http://x').pathname)
    const file = join(root, path.endsWith('/') || path.endsWith('\\') ? 'index.html' : path)
    try {
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch {
      // Como o CloudFront: a página 404.html, com status 404
      res.writeHead(404, { 'content-type': 'text/html' }).end(await readFile(join(root, '404.html')))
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
    // No meio da página, o Agendar do topo continua à mão
    await page.locator('#marcar').scrollIntoViewIfNeeded()
    const top = await page.locator('.agendar--topo').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top, right: r.right, free: el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) }
    })
    assert.ok(top.top >= 0 && top.right <= width && top.free, 'o Agendar do topo sumiu ou está coberto')
    await page.close()
  })
}

test('menu do celular pelo teclado', async () => {
  const page = await open(320, 740)
  const focused = () => page.evaluate(() => {
    const el = document.activeElement
    if (el.closest('#menu')) return 'menu'
    if (el.matches('.abre-menu')) return 'botão'
    if (el.matches('.agendar--topo')) return 'agendar'
    return el.closest('main') ? 'conteúdo' : `${el.tagName}.${el.className}`
  })
  const press = async (key) => { await page.keyboard.press(key); return focused() }

  await page.focus('.abre-menu')
  assert.equal(await press('Tab'), 'agendar', 'fechado: o Tab pula os links do menu')
  assert.equal(await press('Tab'), 'conteúdo')

  await page.focus('.abre-menu')
  await page.keyboard.press('Enter')
  for (let i = 1; i <= 7; i++) assert.equal(await press('Tab'), 'menu', `aberto: Tab ${i}`)
  assert.equal(await press('Tab'), 'agendar')
  assert.notEqual(await press('Tab'), 'conteúdo', 'aberto: o Tab não chega ao que está atrás')

  // Para trás: do botão, o foco não vai para o logo nem para o "Pular para o conteúdo"
  await page.focus('.abre-menu')
  const back = await press('Shift+Tab')
  assert.ok(!/marca|pular/.test(back), `aberto: o Shift+Tab foi para ${back}`)

  await page.focus('#menu a')
  assert.equal(await press('Escape'), 'botão', 'o Esc fecha e devolve o foco ao botão')
  assert.equal(await press('Tab'), 'agendar', 'logo depois do Esc, o Tab não entra no menu fechado')

  await page.focus('.abre-menu')
  await page.keyboard.press('Enter')
  await page.click('#menu a[href="#enderecos"]')
  assert.equal(await page.locator('#menu').isVisible(), false, 'escolher um link fecha o menu')
  assert.equal(await page.locator('[inert]').count(), 0, 'e libera o conteúdo')
  await page.close()
})

test('girar ou ampliar a tela com o menu aberto não trava a página', async () => {
  for (const [from, to] of [[[768, 1024], [1024, 768]], [[390, 844], [1440, 900]]]) {
    const page = await open(...from)
    await page.click('.abre-menu')
    assert.equal(await page.locator('main[inert]').count(), 1)
    await page.setViewportSize({ width: to[0], height: to[1] })
    await page.waitForFunction(() => !document.querySelector('[inert]'), null, { timeout: 2000 })
    assert.equal(await page.locator('#menu:popover-open').count(), 0)
    const [logo, link] = [await page.locator('.marca').boundingBox(), await page.locator('#menu a').first().boundingBox()]
    assert.ok(link.x >= logo.x + logo.width, 'os links ficaram sobre o logo')
    await page.close()
  }
})

test('sem o main.js o menu leva ao destino, por toque e teclado, e a flor aparece pronta', async () => {
  const page = await open(320, 740, { blockScript: true })
  assert.equal(await page.locator('#menu').isVisible(), false)
  const reached = (id) => page.waitForFunction((id) => {
    const r = document.getElementById(`t-${id}`).getBoundingClientRect()
    return document.elementFromPoint(r.left + 5, r.top + r.height / 2)?.id === `t-${id}`
  }, id, { timeout: 3000 })
  for (const id of ['tratamentos', 'enderecos']) {
    await page.click('.abre-menu')
    await page.click(`#menu a[href="#${id}"]`)
    await reached(id)
    assert.equal(await page.locator('#menu').isVisible(), false)

    await page.focus('.abre-menu')
    await page.keyboard.press('Enter')
    await page.locator('#menu').waitFor()
    do await page.keyboard.press('Tab')
    while (await page.evaluate((id) => document.activeElement.closest('#menu') && document.activeElement.hash !== `#${id}`, id))
    assert.equal(await page.evaluate(() => document.activeElement.hash), `#${id}`)
    await page.keyboard.press('Enter')
    await reached(id)
  }
  assert.equal(await page.locator('.flor .base').first().evaluate((el) => getComputedStyle(el).opacity), '1')
  await page.close()
})

test('o logo volta ao topo e fecha o menu sem script', async () => {
  for (const width of [390, 1440]) for (const blockScript of [false, true]) {
    const page = await open(width, 844, { blockScript })
    await page.evaluate(() => scrollTo({ top: 2000, behavior: 'instant' }))
    if (blockScript && width < 1024) await page.click('.abre-menu')
    assert.ok(await page.evaluate(() => scrollY) > 1000)
    await page.click('.marca')
    await page.waitForFunction(() => scrollY === 0, null, { timeout: 3000 })
    if (width < 1024) assert.equal(await page.locator('#menu').isVisible(), false)
    await page.close()
  }
})

test('endereço que não existe mostra a página 404 completa e leva ao início', async () => {
  for (const [width, height] of [[320, 740], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
    const missing = []
    page.on('response', (r) => { if (r.status() !== 200) missing.push(new URL(r.url()).pathname) })
    // Numa subpasta, um caminho relativo quebraria o visual
    await page.goto(`${url}pasta/nao-existe`, { waitUntil: 'load' })
    assert.deepEqual(missing, ['/pasta/nao-existe'], 'só o endereço pedido responde 404')
    assert.equal(await page.locator('h1').textContent(), 'Página não encontrada')
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(51, 44, 81)')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.ok((await page.locator('main a').boundingBox()).height >= 44)
    await page.click('main a')
    await page.waitForURL(url)
    await page.close()
  }
})

test('todas as imagens da página, do sitemap e da lista offline existem', async () => {
  const [html, sitemap, sw] = await Promise.all(['index.html', 'sitemap.xml', 'sw.js'].map((f) => readFile(join(root, f), 'utf8')))
  const files = new Set([...(html + sitemap).matchAll(/\bimg\/[\w-]+\.\w+/g), ...sw.matchAll(/'\/([\w/.-]+\.\w+)'/g)].map((m) => m[1] ?? m[0]).filter((f) => f !== 'sw.js'))
  assert.ok(files.size > 10)
  for (const file of files) await readFile(join(root, file))
})

test('dados para buscadores são JSON válido, com os dois endereços', async () => {
  const page = await open(1440, 900)
  const clinics = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
  await page.close()
  assert.equal(clinics.length, 2)
  for (const clinic of clinics) assert.ok(clinic.address.streetAddress)
})
