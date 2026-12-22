import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'node_modules/.vite-ui-tests',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())

const load = path => server.ssrLoadModule('/src/' + path)
const render = (component, props) => renderToStaticMarkup(createElement(component, props))

test('the public tour, about section and account links remain reachable', async () => {
  const { default: LandingPage } = await load('pages/LandingPage.jsx')
  const html = render(MemoryRouter, { children: createElement(LandingPage) })
  for (const id of ['features', 'product', 'how-it-works', 'about']) {
    assert.ok(html.includes(`href="#${id}"`))
    assert.ok(html.includes(`id="${id}"`))
  }
  for (const route of ['/login', '/register']) assert.ok(html.includes(`href="${route}"`))
  assert.match(html, /alt="KIET University"/)
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 1)
})

test('every workspace route has a named link in both sidebar modes', async () => {
  const { default: Sidebar } = await load('layout/Sidebar.jsx')
  const { default: AuthContext } = await load('auth/authContext.js')
  const { navigationItems } = await load('layout/navigation.js')
  for (const collapsed of [false, true]) {
    const children = createElement(AuthContext.Provider, { value: {} }, createElement(Sidebar, { collapsed }))
    const html = render(MemoryRouter, { initialEntries: ['/skills'], children })
    for (const { path, label } of navigationItems) {
      assert.ok(html.includes(`href="${path}"`))
      assert.ok(html.includes(`aria-label="${label.replaceAll('&', '&amp;')}"`))
    }
    assert.equal(html.match(/aria-current="page"/g)?.length, 1)
  }
})

test('field errors have an accessible description even without a supplied ID', async () => {
  const { default: Field } = await load('components/ui/Field.jsx')
  const html = render(Field, { label: 'Marks', error: 'Enter a number' })
  const id = html.match(/aria-describedby="([^"]+)"/)?.[1]
  assert.ok(id && html.includes(`id="${id}"`))
  assert.match(html, /aria-invalid="true"/)
})

test('readiness distinguishes absent records from a measured zero', async () => {
  const { ReadinessRing } = await load('features/dashboard/DashboardWidgets.jsx')
  assert.match(render(ReadinessRing, { score: null }), /Readiness score not available/)
  assert.match(render(ReadinessRing, { score: 0 }), /Readiness score 0 percent/)
})
