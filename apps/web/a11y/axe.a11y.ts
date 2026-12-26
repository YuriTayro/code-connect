import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { open, screens } from './pages'

const wcagAA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const screen of screens) {
  for (const [index, [state, reach]] of Object.entries(screen.states).entries()) {
    test(`axe: ${screen.name} (${state})`, async ({ page }, testInfo) => {
      await open(page, screen)
      // O primeiro estado já foi alcançado ao abrir.
      if (index > 0) await reach(page)
      // Os símbolos decorativos ficam atrás do cartão opaco, mas fazem o axe
      // desistir de medir o contraste de todo o texto (bgOverlap).
      await page.addStyleTag({ content: 'main > div:has(> img[src="/symbol.webp"]) { display: none }' })

      const results = await new AxeBuilder({ page }).withTags(wcagAA).analyze()

      await testInfo.attach('axe.json', {
        body: JSON.stringify(results, null, 2),
        contentType: 'application/json',
      })
      // O que o axe não conseguiu decidir precisa de conferência manual.
      for (const { id, help, nodes } of results.incomplete) {
        testInfo.annotations.push({
          type: 'revisar manualmente',
          description: `${id}: ${help} [${nodes.map((node) => node.target.join(' ')).join(', ')}]`,
        })
      }

      const violations = results.violations.map(({ id, impact, help, nodes }) => ({
        rule: id,
        impact,
        help,
        elements: nodes.map((node) => node.target.join(' ')),
      }))
      // Sem isto o teste passaria sem o contraste ter sido medido. Campos vazios
      // ficam de fora: são cobertos pelo teste de contraste em wcag.a11y.ts.
      const unmeasured = results.incomplete
        .filter(({ id }) => id === 'color-contrast')
        .flatMap(({ nodes }) => nodes)
        .filter((node) => node.any[0]?.data?.messageKey !== 'emptyValue')
        .map((node) => node.target.join(' '))

      expect.soft(unmeasured, 'contraste não avaliado pelo axe').toEqual([])
      expect(violations).toEqual([])
    })
  }
}
