import { expect, test, type Page } from '@playwright/test'
import { open, screens } from './pages'

// Critérios de nível A/AA que o axe não verifica.

/** Elementos com texto ou interativos que saem da tela ou são cortados. */
function findClipped(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth
    const describe = (element: Element) =>
      `${element.tagName.toLowerCase()} "${(element.textContent || element.getAttribute('name') || '').trim().slice(0, 40)}"`

    const found = [...document.querySelectorAll('h1, h2, p, label, a, button, input, span')]
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        const outside = rect.right > width + 1 || rect.left < -1
        const cut =
          style.overflow !== 'visible' &&
          // O corte em linhas é proposital; o texto inteiro está na página do post.
          style.webkitLineClamp === 'none' &&
          (element.scrollWidth > element.clientWidth + 1 ||
            element.scrollHeight > element.clientHeight + 1)
        // Texto só para leitores de tela é recortado de propósito.
        if (element.closest('.sr-only')) return false
        return rect.width > 0 && (outside || (cut && element.tagName !== 'INPUT'))
      })
      .map(describe)

    if (document.documentElement.scrollWidth > width) found.unshift('página com rolagem horizontal')
    return found
  })
}

test('2.4.2 cada rota tem um título próprio', async ({ page }) => {
  const titles = new Map<string, string>()
  for (const screen of screens) {
    await open(page, screen)
    titles.set(new URL(page.url()).pathname, await page.title())
  }

  const found = [...titles.values()]
  expect(new Set(found).size, `títulos encontrados: ${found.join(' | ')}`).toBe(titles.size)
})

for (const screen of screens) {
  const { name } = screen

  test(`1.4.10 reflow em 320px: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    for (const [index, reach] of Object.values(screen.states).entries()) {
      await open(page, screen)
      if (index > 0) await reach(page)
      expect(await findClipped(page)).toEqual([])
    }
  })

  test(`1.4.4 texto a 200%: ${name}`, async ({ page }) => {
    await open(page, screen)
    await page.addStyleTag({ content: 'html { font-size: 200% }' })

    expect(await findClipped(page)).toEqual([])
  })

  test(`1.4.12 espaçamento de texto: ${name}`, async ({ page }) => {
    await open(page, screen)
    await page.addStyleTag({
      content: `
        * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
        p { margin-bottom: 2em !important; }
      `,
    })

    expect(await findClipped(page)).toEqual([])
  })

  test(`1.4.3 contraste dos campos de texto: ${name}`, async ({ page }) => {
    await open(page, screen)

    const lowContrast = await page.evaluate(() => {
      const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
      // O canvas converte qualquer formato de cor do CSS (hex, oklch) para RGB.
      const luminance = (color: string) => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((channel) => {
          const value = channel / 255
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }

      return [...document.querySelectorAll<HTMLInputElement>('input[placeholder]')].flatMap((input) => {
        const background = luminance(getComputedStyle(input).backgroundColor)
        const colors = {
          placeholder: getComputedStyle(input, '::placeholder').color,
          'texto digitado': getComputedStyle(input).color,
        }
        return Object.entries(colors).flatMap(([kind, color]) => {
          const text = luminance(color)
          const ratio = (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
          return ratio < 4.5 ? [`${input.name} (${kind}): ${ratio.toFixed(2)}:1 (mínimo 4.5:1)`] : []
        })
      })
    })

    expect(lowContrast).toEqual([])
  })

  test(`2.1.1 e 2.4.7 teclado e foco visível: ${name}`, async ({ page }) => {
    await open(page, screen)
    // Marca cada controle: vários têm o mesmo nome, como o "Curtir" de cada post.
    const total = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLInputElement>('a[href], button, input, select, textarea, [tabindex="0"]')]
        .filter((element) => element.getClientRects().length > 0 && !element.disabled)
        .map((element, index) => (element.dataset.tab = String(index))).length,
    )

    const reached = new Set<string>()
    const withoutIndicator: string[] = []
    for (let index = 0; index < total; index++) {
      await page.keyboard.press('Tab')
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement
        const style = getComputedStyle(element)
        // Na busca, o contorno fica no formulário em volta do campo.
        const around = element.parentElement && getComputedStyle(element.parentElement)
        return {
          id: element.dataset.tab,
          name: `${element.tagName.toLowerCase()} "${element.textContent?.trim() || element.getAttribute('name')}"`,
          visible:
            (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) ||
            style.boxShadow !== 'none' ||
            (element.getAttribute('type') === 'search' && around?.outlineStyle !== 'none'),
        }
      })
      if (focused.id) reached.add(focused.id)
      if (!focused.visible) withoutIndicator.push(focused.name)
    }

    expect(reached.size, 'todos os controles alcançáveis por Tab').toBe(total)
    expect(withoutIndicator).toEqual([])
  })
}
