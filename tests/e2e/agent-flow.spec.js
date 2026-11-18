import { expect, test } from '@playwright/test'
import { KEYNOTE } from '../../js/data/keynote.js'
import { KEYNOTE_AGENTIC } from '../../js/data/keynote-agentic.js'
import { GLOSSARY } from '../../js/data/glossary.js'
import { TEMPLATES } from '../../js/data/templates.js'

/*
 * The counters are derived from the content, not spelled out: adding a slide or a
 * term is a routine edit and should not need three literals updated with it.
 */
const SLIDES = KEYNOTE.length
const AGENTIC_SLIDES = KEYNOTE_AGENTIC.length
const TERMS = GLOSSARY.length
const MODELS = TEMPLATES.length
/** The gallery deals six to a page. */
const MODEL_PAGES = Math.ceil(MODELS / 6)

/*
 * Each test gets a fresh browser context, so localStorage starts empty and
 * `/studio/new` opens a blank agent. Templates are the only pre-filled path.
 */

/**
 * Which mission holds each part of an agent (js/data/journey.js). The tests
 * still say where they are going by the part they want to touch.
 * @type {Record<string, string>}
 */
const MISSION_OF = {
  Nome: 'Identidade',
  Objetivo: 'Objetivo',
  Soul: 'Objetivo',
  Conhecimento: 'Conhecimento',
  Memória: 'Conhecimento',
  Ferramentas: 'Ferramentas',
  Personalidade: 'Comportamento',
  'Guard Rails': 'Comportamento',
}

/**
 * The mission rail states each mission outright ("Missão 5: Comportamento.
 * ..."), which is what makes the icon-only navigation usable without sight.
 * @param {import('@playwright/test').Page} page
 * @param {string} label A part of the agent, or "Exportar" for the finale.
 */
const step = (page, label) =>
  label === 'Exportar'
    ? page.getByRole('button', { name: 'Exportar: fim da jornada' })
    : page.getByRole('button', { name: new RegExp(`Missão \\d+: ${MISSION_OF[label] ?? label}\\.`) })

/**
 * Tone cards and trait chips share labels, so each is scoped to its section.
 * @param {import('@playwright/test').Page} page
 * @param {string} name
 */
const tone = (page, name) =>
  page.locator('.card-grid').getByRole('checkbox', { name: new RegExp(name) })

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} name
 */
const trait = (page, name) =>
  page.locator('.chip-row').getByRole('checkbox', { name, exact: true })

/**
 * The keynote opens on a menu of tracks, so every deck test starts by picking
 * one. Scoped to the card so the title inside the deck cannot match instead.
 * @param {import('@playwright/test').Page} page
 * @param {string} title
 */
const openTrack = async (page, title) => {
  await page.getByRole('button', { name: 'Como funciona?' }).click()
  await page.locator('.keynote__track', { hasText: title }).click()
}

/**
 * Walk a deck until the note with this title is on screen.
 *
 * By title rather than by a count of arrow presses: the decks are edited often,
 * and a test that counts keystrokes breaks on every note inserted in the middle
 * without saying anything about what actually went wrong.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} title
 * @param {number} total How many notes the deck has.
 */
const goToNote = async (page, title, total) => {
  for (let i = 0; i < total; i += 1) {
    if ((await page.locator('.keynote__title').textContent()) === title) return
    await page.keyboard.press('ArrowRight')
  }
  await expect(page.locator('.keynote__title')).toHaveText(title)
}

test('builds an agent end to end and copies the Markdown (SPEC 72)', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  // --- open studio -> create agent -------------------------------------
  await page.goto('/')
  await page.getByRole('button', { name: 'Criar novo agente' }).click()
  await page.getByRole('button', { name: /Começar do zero/ }).click()
  await expect(page.getByRole('heading', { name: 'Identidade do agente' })).toBeVisible()

  await page.getByLabel('Nome do agente').fill('Tutor de Inglês')
  await page.getByLabel('Descrição curta').fill('Ajuda a praticar inglês todos os dias.')

  // --- objective --------------------------------------------------------
  await step(page, 'Objetivo').click()
  await page
    .getByLabel('O que este agente existe para fazer?')
    .fill('Ajudar pessoas a praticar inglês com conversas curtas e correções gentis.')

  // --- soul, from a base archetype --------------------------------------
  await step(page, 'Soul').click()
  await page.getByRole('button', { name: /Tutor Socrático/ }).click()
  await expect(page.getByText(/Soul Tutor Socrático aplicada/)).toBeVisible()
  await expect(page.getByLabel('Missão', { exact: true })).toHaveValue(
    'Fazer a pessoa sair sabendo explicar o assunto com as próprias palavras.'
  )
  await expect(trait(page, 'Empatia')).toHaveAttribute('aria-checked', 'true')

  // --- personality ------------------------------------------------------
  await step(page, 'Personalidade').click()
  await tone(page, 'Amigável').click()
  await tone(page, 'Didático').click()
  await page.getByRole('radio', { name: /Passo a passo/ }).click()
  await trait(page, 'Paciente').click()

  await expect(tone(page, 'Amigável')).toHaveAttribute('aria-checked', 'true')

  // The third tone is allowed; a fourth must be refused (SPEC 23).
  await tone(page, 'Calmo').click()
  await tone(page, 'Criativo').click()
  await expect(tone(page, 'Criativo')).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText(/no máximo 3 tons/)).toBeVisible()

  // --- hard rules -------------------------------------------------------
  await step(page, 'Guard Rails').click()
  await page.getByLabel('Nova regra').fill('Corrija erros sem constranger o aluno.')
  await page.getByLabel('Nova regra').press('Enter')
  await expect(page.getByRole('textbox', { name: 'Regra 5' })).toHaveValue(
    'Corrija erros sem constranger o aluno.'
  )

  // --- enable a tool ----------------------------------------------------
  await step(page, 'Ferramentas').click()
  await page.getByRole('checkbox', { name: /Web Search/ }).click()
  await expect(page.getByRole('checkbox', { name: /Web Search/ })).toHaveAttribute(
    'aria-checked',
    'true'
  )

  // --- knowledge: one from the catalogue, one written by hand -----------
  await step(page, 'Conhecimento').click()
  await page.locator('.knowledge-card', { hasText: 'Lidar com incerteza' }).click()
  await expect(page.getByText('Lidar com incerteza adicionado.')).toBeVisible()
  await expect(page.locator('.knowledge-doc')).toHaveCount(1)

  await page.getByRole('button', { name: /Escrever documento/ }).click()
  await page.getByLabel('Título').fill('Correções gentis')
  await page.getByLabel('Conteúdo').fill('# Correções gentis\n\n- Elogie a tentativa primeiro.')
  await expect(page.locator('.knowledge-editor__preview')).toContainText(
    'Elogie a tentativa primeiro.'
  )
  await page.getByRole('dialog').getByRole('button', { name: /Adicionar/ }).click()
  await expect(page.locator('.knowledge-doc')).toHaveCount(2)
  await expect(page.getByText('2/12')).toBeVisible()

  // --- memory -----------------------------------------------------------
  await step(page, 'Memória').click()
  await page.getByRole('radio', { name: /Memória persistente/ }).click()
  await trait(page, 'Lembrar preferências do usuário').click()

  // --- the sheet's Markdown reflects everything, live --------------------
  // One quick action away, in a dialog, so the sheet leads with the character.
  const preview = page.locator('.scroll__body')
  await expect(preview).toHaveCount(0)
  await page.getByRole('button', { name: 'Abrir o Markdown' }).click()

  await expect(preview).toContainText('name: Tutor de Inglês')
  await expect(preview).toContainText('# Tutor de Inglês')
  await expect(preview).toContainText('## 🎯 Your Core Mission')
  await expect(preview).toContainText('Corrija erros sem constranger o aluno.')
  await expect(preview).toContainText('Web Search')
  await expect(preview).toContainText('## 📚 Your Knowledge')
  await expect(preview).toContainText('### Correções gentis')
  await expect(preview).toContainText('Memória persistente')
  await page.keyboard.press('Escape')
  await expect(preview).toHaveCount(0)

  // --- copy the Markdown ------------------------------------------------
  await step(page, 'Exportar').click()
  await page.getByRole('button', { name: 'Copiar Markdown' }).click()
  await expect(page.getByText('Markdown copiado.')).toBeVisible()

  // The system clipboard may hand line breaks back as CRLF (Windows).
  const clipboard = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')
  expect(clipboard).toContain('\n# Tutor de Inglês\n')
  expect(clipboard).toContain('## 🚨 Critical Rules You Must Follow')
  expect(clipboard).toContain('Corrija erros sem constranger o aluno.')
  expect(clipboard).toContain('## 📚 Your Knowledge')
  expect(clipboard).toContain('Elogie a tentativa primeiro.')
})

test('state survives a reload and the agent reaches the library (SPEC 73, 93)', async ({
  page,
}) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('Nome do agente').fill('Agente Persistente')
  await step(page, 'Objetivo').click()
  await page.getByLabel('O que este agente existe para fazer?').fill('Sobreviver a um refresh.')

  // Autosave is debounced at 500ms (SPEC 57).
  await expect(page.locator('.save-status')).toContainText('Salvo automaticamente')

  await page.reload()
  await expect(page.getByLabel('Nome do agente')).toHaveValue('Agente Persistente')

  await page.goto('/#/studio')
  await expect(page.getByRole('heading', { name: 'Agente Persistente' })).toBeVisible()
})

test('reorders a hard rule with the keyboard alone (SPEC 65)', async ({ page }) => {
  await page.goto('/#/studio/new')
  await step(page, 'Guard Rails').click()

  const first = page.getByRole('textbox', { name: 'Regra 1' })
  const second = page.getByRole('textbox', { name: 'Regra 2' })
  const originalFirst = await first.inputValue()
  const originalSecond = await second.inputValue()

  // Space picks the rule up, ArrowDown moves it, Space drops it.
  await page.getByRole('button', { name: /Reordenar regra 1/ }).focus()
  await page.keyboard.press(' ')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press(' ')

  await expect(first).toHaveValue(originalSecond)
  await expect(second).toHaveValue(originalFirst)
})

test('duplicates and deletes an agent from the library (SPEC 95, 96)', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('Nome do agente').fill('Base')
  await expect(page.locator('.save-status')).toContainText('Salvo automaticamente')

  await page.goto('/#/studio')
  await page.getByRole('button', { name: /Duplicar: Base/ }).click()
  await expect(page.getByRole('heading', { name: 'Cópia de Base' })).toBeVisible()

  await page.getByRole('button', { name: /Excluir: Cópia de Base/ }).click()
  await expect(page.getByRole('heading', { name: /Excluir Cópia de Base\?/ })).toBeVisible()
  await page.locator('dialog.dialog').getByRole('button', { name: 'Excluir' }).click()
  await expect(page.getByRole('heading', { name: 'Cópia de Base' })).toHaveCount(0)
})

test('the command palette navigates to a step (SPEC 91)', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.keyboard.press('Control+k')

  const input = page.getByRole('combobox', { name: 'Buscar no estúdio' })
  await expect(input).toBeFocused()
  // Accent-insensitive: "memoria" must find the mission that holds "Memória".
  await input.fill('memoria')
  await page.keyboard.press('Enter')

  await expect(page.getByRole('heading', { name: 'Equipe seu agente com conhecimento' })).toBeVisible()
  // The memory settings are a section of that mission.
  await expect(page.getByRole('button', { name: /Quanto ele deve lembrar/ })).toBeVisible()
})

test('export is gated until name and objective exist (SPEC 50)', async ({ page }) => {
  await page.goto('/#/studio/new')
  await step(page, 'Exportar').click()

  await expect(page.getByText('Seu agente ainda não tem nome.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Baixar arquivo' })).toHaveCount(0)

  // The save file is not documentation, so the gate does not apply to it: a
  // half-filled agent is exactly what someone wants to carry elsewhere.
  await expect(page.getByRole('button', { name: 'Baixar JSON do agente' })).toBeVisible()

  await step(page, 'Nome').click()
  await page.getByLabel('Nome do agente').fill('Pronto')
  await step(page, 'Objetivo').click()
  await page.getByLabel('O que este agente existe para fazer?').fill('Ter um objetivo.')

  await step(page, 'Exportar').click()
  await expect(page.getByRole('button', { name: 'Baixar arquivo' })).toBeVisible()
})

test('downloads one file, named for the tool it goes to (SPEC 36)', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('Nome do agente').fill('Agente Exportado')
  await step(page, 'Objetivo').click()
  await page.getByLabel('O que este agente existe para fazer?').fill('Ser exportado num arquivo só.')

  await step(page, 'Exportar').click()
  await page.getByRole('radio', { name: /^Claude Code/ }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar arquivo' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('agente-exportado.md')
  const { readFile } = await import('node:fs/promises')
  const content = await readFile(await download.path(), 'utf8')
  expect(content.startsWith('---\nname: agente-exportado\n')).toBe(true)
  expect(content).toContain('\n# Agente Exportado\n')
})

test('a finished mission pays out XP and is marked done on the rail', async ({ page }) => {
  await page.goto('/#/studio/new')

  const sheet = page.getByRole('complementary', { name: 'Ficha do personagem' })
  await expect(step(page, 'Nome')).toHaveAccessibleName(/Missão 1: Identidade\. Em andamento/)

  await page.getByLabel('Nome do agente').fill('Tutor de IA')
  await page.getByLabel('Descrição curta').fill('Seu mentor para aprender IA.')
  // The brain is the last objective of the first mission.
  await page.getByRole('radio', { name: 'Anthropic' }).click()
  await page.getByRole('radio', { name: /^Claude Sonnet 5.5/ }).click()

  await expect(page.getByText('Missão Identidade concluída! +100 XP')).toBeVisible()
  await expect(step(page, 'Nome')).toHaveAccessibleName(/Missão 1: Identidade\. Concluída/)

  // The character introduces itself with what it has been given.
  await expect(sheet.locator('.sheet__speech')).toContainText('Olá! Eu sou Tutor de IA.')
})

test('the dice rolls a new emoji, and the emoji goes into the Markdown', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('Nome do agente').fill('Sorteado')

  const face = page.locator('.sheet__emoji')
  await expect(face).toHaveText('🤖')
  await page.getByRole('button', { name: 'Sortear outro emoji' }).click()
  await expect(face).not.toHaveText('🤖')
  const rolled = (await face.textContent()) ?? ''

  await page.getByRole('button', { name: 'Abrir o Markdown' }).click()
  await expect(page.locator('.scroll__body')).toContainText(`emoji: ${rolled}`)
  await page.keyboard.press('Escape')

  // And it is the face the agent wears on its card in the library.
  await page.goto('/#/studio')
  await expect(page.locator('.agent-card', { hasText: 'Sorteado' }).locator('.avatar-art')).toHaveText(rolled)
})

test('sections start open and collapse on demand', async ({ page }) => {
  await page.goto('/#/studio/new')

  const identity = page.getByRole('button', { name: 'Identidade', exact: true })
  await expect(identity).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByLabel('Nome do agente')).toBeVisible()

  await identity.click()
  await expect(identity).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByLabel('Nome do agente')).toBeHidden()
})

test('a template fills in every step, not just the header', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /modelo Redator de E-mails de Vendas/ }).click()

  // Identity
  await expect(page.getByLabel('Nome do agente')).toHaveValue('Redator de E-mails de Vendas')

  // Objective
  await step(page, 'Objetivo').click()
  // toHaveValue, not toContainText: a textarea's textContent stays empty.
  await expect(page.getByLabel('O que este agente existe para fazer?')).toHaveValue(
    /e-mails de vendas/
  )

  // Soul
  await step(page, 'Soul').click()
  await expect(page.getByLabel('Missão', { exact: true })).not.toHaveValue('')
  await expect(page.getByLabel('Essência')).not.toHaveValue('')

  // Personality
  await step(page, 'Personalidade').click()
  await expect(tone(page, 'Consultivo')).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: /Claro e direto/ })).toHaveAttribute(
    'aria-checked',
    'true'
  )

  // Hard rules — the template's own, not the generic defaults.
  await step(page, 'Guard Rails').click()
  await expect(page.getByRole('textbox', { name: 'Regra 1' })).toHaveValue(
    'Nunca invente números, cases ou resultados de clientes.'
  )
  await expect(page.locator('.rule__input')).toHaveCount(6)

  // Tools
  await step(page, 'Ferramentas').click()
  await expect(page.getByRole('checkbox', { name: /Web Search/ })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await expect(page.getByRole('checkbox', { name: /Email/ })).toHaveAttribute('aria-checked', 'true')

  // Memory, including the template's extra restriction on top of the defaults.
  await step(page, 'Memória').click()
  await expect(page.getByRole('radio', { name: /Memória persistente/ })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await expect(page.getByText(/dados de contato de prospects/)).toBeVisible()
  await expect(page.getByText('Nunca armazenar senhas.')).toBeVisible()

  // It becomes a real saved agent, since it arrives already named.
  await expect(page.locator('.save-status')).toContainText('Salvo automaticamente')
  await page.goto('/#/studio')
  await expect(page.getByRole('heading', { name: 'Redator de E-mails de Vendas' })).toBeVisible()
})

test('every template opens a valid agent and exports', async ({ page }) => {
  for (const name of [
    /modelo Redator de E-mails de Vendas/,
    /modelo Designer de Dashboards/,
    /modelo Pesquisador de Benchmark/,
  ]) {
    await page.goto('/')
    await page.getByRole('button', { name }).click()

    await step(page, 'Exportar').click()
    // No blockers means name and objective both arrived filled (SPEC 50).
    await expect(page.getByRole('button', { name: 'Baixar arquivo' })).toBeVisible()
    await expect(page.getByText('Falta pouco para exportar')).toHaveCount(0)
  }
})

test('a template does not destroy an unnamed draft', async ({ page }) => {
  // Write something without ever naming the agent: it lives in the draft slot.
  await page.goto('/#/studio/new')
  await step(page, 'Objetivo').click()
  await page
    .getByLabel('O que este agente existe para fazer?')
    .fill('Rascunho que não pode ser perdido.')
  await expect(page.locator('.save-status')).toContainText('Rascunho salvo')

  // Pick a template, which is named and so gets promoted to the library.
  await page.goto('/')
  await page.getByRole('button', { name: /modelo Designer de Dashboards/ }).click()
  await expect(page.locator('.save-status')).toContainText('Salvo automaticamente')

  // The untouched draft must still be there.
  await page.goto('/#/studio/new')
  await step(page, 'Objetivo').click()
  await expect(page.getByLabel('O que este agente existe para fazer?')).toHaveValue(
    'Rascunho que não pode ser perdido.'
  )
})

test('templates are reachable from the empty library and the palette', async ({ page }) => {
  await page.goto('/#/studio')
  await expect(page.getByRole('heading', { name: 'Ou comece com um modelo' })).toBeVisible()

  await page.keyboard.press('Control+k')
  const input = page.getByRole('combobox', { name: 'Buscar no estúdio' })
  await input.fill('vendas')
  await page.keyboard.press('Enter')

  await expect(page.getByLabel('Nome do agente')).toHaveValue('Redator de E-mails de Vendas')
})

test('creating an agent asks how to start', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Criar novo agente' }).click()

  const chooser = page.locator('dialog.dialog--choices')
  await expect(chooser).toBeVisible()
  await expect(chooser.getByRole('button', { name: /Começar do zero/ })).toBeVisible()
  await expect(chooser.getByRole('button', { name: /Usar um modelo/ })).toBeVisible()
  await expect(chooser.getByRole('button', { name: /Importar JSON/ })).toBeVisible()

  // Cancelling leaves the user where they were.
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(chooser).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'My Agent Studio' })).toBeVisible()

  // The model route hands over to the gallery.
  await page.getByRole('button', { name: 'Criar novo agente' }).click()
  await page.getByRole('button', { name: /Usar um modelo/ }).click()
  await expect(page.locator('dialog.gallery')).toBeVisible()
})

test('the gallery deals every model out in pages', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ver todos os modelos' }).click()

  const gallery = page.locator('dialog.gallery')
  await expect(gallery).toBeVisible()
  await expect(page.locator('.gallery__counter')).toHaveText(`1 / ${MODEL_PAGES}`)
  await expect(page.locator('.gallery__page')).toHaveCount(MODEL_PAGES)
  await expect(gallery.getByRole('button', { name: 'Modelos anteriores' })).toBeDisabled()

  // Every template is present, six to a page.
  await expect(gallery.locator('.template-card')).toHaveCount(MODELS)

  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.gallery__counter')).toHaveText(`2 / ${MODEL_PAGES}`)
  await page.keyboard.press('End')
  await expect(page.locator('.gallery__counter')).toHaveText(`${MODEL_PAGES} / ${MODEL_PAGES}`)
  await expect(gallery.getByRole('button', { name: 'Próximos modelos' })).toBeDisabled()

  // The newest ones live on the last page.
  const newest = TEMPLATES[TEMPLATES.length - 1].label
  await expect(gallery.getByRole('button', { name: new RegExp(`modelo ${newest}`) })).toBeVisible()

  // Off-screen pages are inert, so Tab cannot reach a card nobody can see.
  await expect(page.locator('.gallery__page').first()).toHaveAttribute('aria-hidden', 'true')

  await page.locator('.gallery__dot').first().click()
  await expect(page.locator('.gallery__counter')).toHaveText(`1 / ${MODEL_PAGES}`)

  // Picking a card closes the gallery and opens that agent, already filled in.
  await gallery.getByRole('button', { name: /modelo Revisor de Código/ }).click()
  await expect(gallery).toHaveCount(0)
  await expect(page.getByLabel('Nome do agente')).toHaveValue('Revisor de Código')
})

test('the tools step is searchable, grouped, and takes a tool of your own', async ({ page }) => {
  await page.goto('/#/studio/new/devops-oncall')
  await step(page, 'Ferramentas').click()

  // Four of the template's tools are on, out of the whole catalogue.
  await expect(page.locator('.count-badge')).toHaveText('4 de 26 ativas')

  // It opens on the tools agents use most; "Todas" is the whole catalogue.
  await expect(page.getByRole('button', { name: 'Principais' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Todas' }).click()
  await expect(page.locator('.tool-group')).toHaveCount(6)

  // Search reaches the description and the category name, not just the title.
  await page.getByLabel('Buscar ferramenta').fill('git')
  // "Git" is also in other cards' products (GitHub Issues, GitHub Actions).
  await expect(page.getByRole('checkbox', { name: /^Git / })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Web Search/ })).toHaveCount(0)

  await page.getByLabel('Buscar ferramenta').fill('nada que exista')
  await expect(page.getByText('Nenhuma ferramenta encontrada')).toBeVisible()
  await page.getByRole('button', { name: 'Limpar filtros' }).click()
  await expect(page.getByRole('checkbox', { name: /Web Search/ })).toBeVisible()

  await page.getByRole('button', { name: 'Dados' }).click()
  await expect(page.locator('.tool-group')).toHaveCount(1)
  await page.getByRole('button', { name: 'Todas' }).click()

  // --- permission -------------------------------------------------------
  await page.getByLabel('Buscar ferramenta').fill('terminal')
  const terminal = page.locator('.tool-cell', { hasText: 'Terminal' })
  await expect(terminal.getByRole('radio', { name: /Pergunta antes/ })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await terminal.getByRole('radio', { name: /Só leitura/ }).click()
  await expect(terminal.getByRole('radio', { name: /Só leitura/ })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await page.getByLabel('Buscar ferramenta').fill('')

  // --- a tool of your own -----------------------------------------------
  await page.getByRole('button', { name: /Adicionar ferramenta/ }).click()
  const dialog = page.locator('dialog.dialog')
  await dialog.getByRole('textbox', { name: 'Nome' }).fill('Servidor MCP do time')
  await dialog.getByRole('textbox', { name: 'O que ela faz' }).fill('Consulta o catálogo interno.')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()

  await expect(page.locator('.count-badge')).toHaveText('5 de 27 ativas')
  await expect(page.getByRole('checkbox', { name: /Servidor MCP do time/ })).toBeVisible()

  // Both reach the document.
  await page.getByRole('button', { name: 'Abrir o Markdown' }).click()
  const preview = page.locator('.scroll__body')
  await expect(preview).toContainText('Servidor MCP do time')
  await expect(preview).toContainText(/\| \*\*Terminal\*\* \|[^|]+\| somente leitura \|/)
  await page.keyboard.press('Escape')

  // A catalogue tool cannot be deleted; a custom one can.
  await expect(page.getByRole('button', { name: 'Remover ferramenta: Terminal' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Remover ferramenta: Servidor MCP do time' }).click()
  await expect(page.locator('.count-badge')).toHaveText('4 de 26 ativas')
})

test('the finale adapts the single file to the tool it goes to', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  await page.goto('/#/studio/new/sales-email')
  await step(page, 'Exportar').click()

  // One radiogroup of tools, starting on the file for any AI.
  const tools = page.getByRole('radiogroup', { name: 'Ferramenta' })
  await expect(tools.getByRole('radio')).toHaveCount(9)
  await expect(tools.getByRole('radio', { name: /^Qualquer IA/ })).toHaveAttribute('aria-checked', 'true')
  const where = page.locator('.target-file__path code')
  const file = page.getByLabel('Conteúdo do arquivo')
  await expect(where).toHaveText('redator-de-e-mails-de-vendas.md')
  await expect(file).toContainText('name: Redator de E-mails de Vendas')
  await expect(file).toContainText('emoji: 📧')

  // Claude Code: a subagent, in its folder, with its name in kebab case.
  await tools.getByRole('radio', { name: /^Claude Code/ }).click()
  await expect(where).toHaveText('.claude/agents/redator-de-e-mails-de-vendas.md')
  await expect(file).toContainText('name: redator-de-e-mails-de-vendas')

  // Gemini CLI refuses unknown fields, so the emoji leaves the header.
  await tools.getByRole('radio', { name: /^Gemini CLI/ }).click()
  await expect(where).toHaveText('.gemini/agents/redator-de-e-mails-de-vendas.md')
  await expect(file).not.toContainText('emoji:')

  // Codex reads AGENTS.md, plain Markdown, and the copy is what is shown.
  await tools.getByRole('radio', { name: /^Codex/ }).click()
  await expect(where).toHaveText('AGENTS.md')
  await page.getByRole('button', { name: 'Copiar Markdown' }).click()
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')
  expect(copied.startsWith('# Redator de E-mails de Vendas\n')).toBe(true)
})

test('an agent survives a round trip through JSON', async ({ page }) => {
  // --- export ------------------------------------------------------------
  await page.goto('/#/studio/new/benchmark-research')
  await step(page, 'Exportar').click()

  const download = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar JSON do agente' }).click(),
  ]).then(([event]) => event)

  expect(download.suggestedFilename()).toBe('pesquisador-de-benchmark.agent.json')

  const path = await download.path()
  const { readFile } = await import('node:fs/promises')
  const exported = await readFile(path, 'utf8')
  expect(JSON.parse(exported).agent.name).toBe('Pesquisador de Benchmark')

  // --- import ------------------------------------------------------------
  await page.goto('/')
  await page.getByRole('button', { name: 'Criar novo agente' }).click()
  await page.getByRole('button', { name: /Importar JSON/ }).click()
  await page.locator('dialog.dialog--choices input[type=file]').setInputFiles({
    name: 'pesquisador.agent.json',
    mimeType: 'application/json',
    buffer: Buffer.from(exported, 'utf8'),
  })

  await expect(page.getByLabel('Nome do agente')).toHaveValue('Pesquisador de Benchmark')

  // Not just the header: the steps behind it came back too.
  await step(page, 'Guard Rails').click()
  await expect(page.getByRole('textbox', { name: 'Regra 1' })).toHaveValue(
    'Cite a fonte de cada afirmação comparativa.'
  )
})

test('a broken file is refused with a readable reason', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Criar novo agente' }).click()
  await page.getByRole('button', { name: /Importar JSON/ }).click()
  await page.locator('dialog.dialog--choices input[type=file]').setInputFiles({
    name: 'lista.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"pedido": 42}', 'utf8'),
  })

  await expect(page.locator('.toast')).toContainText('não descreve um agente')
  // The dialog stays open, so the user can try another file.
  await expect(page.locator('dialog.dialog--choices')).toBeVisible()
})

test('the keynote runs end to end from both entry points', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Meu primeiro agente')

  const keynote = page.locator('dialog.keynote')
  await expect(keynote).toBeVisible()
  await expect(page.locator('.keynote__title')).toHaveText('O que é um agente?')
  await expect(page.locator('.keynote__counter')).toHaveText(`1 / ${SLIDES}`)
  // Nothing to go back to on the first slide.
  await expect(page.getByRole('button', { name: 'Nota anterior' })).toBeDisabled()

  // The model comes before step 1: the opening slide says what the user builds
  // is not the model, so the next one has to say what the model is.
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.keynote__title')).toHaveText('O cérebro artificial')
  await expect(page.locator('.keynote__lesson')).toContainText('LLM')
  // The point of the image: the brain arrived ready and was fitted in, which is
  // what "pre-trained" means without using the word.
  await expect(page.locator('.keynote__story')).toContainText('já vinha pronto')

  // Walk to the end with the keyboard alone.
  for (let i = 0; i < SLIDES - 2; i += 1) await page.keyboard.press('ArrowRight')

  await expect(page.locator('.keynote__counter')).toHaveText(`${SLIDES} / ${SLIDES}`)
  // It ends on the definition, quoted, with the way into the builder under it.
  await expect(page.locator('.keynote__title')).toHaveText('Então, o que é um agente?')
  await expect(page.locator('blockquote.keynote__quote')).toContainText(
    'Um agente de IA é um sistema de software inteligente capaz de perceber seu ambiente, raciocinar e agir de forma autônoma'
  )
  await expect(page.getByRole('button', { name: 'Criar meu agente' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Próxima nota' })).toBeDisabled()

  // Back one, then jump home and to the end.
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.keynote__counter')).toHaveText(`${SLIDES - 1} / ${SLIDES}`)
  await page.keyboard.press('Home')
  await expect(page.locator('.keynote__counter')).toHaveText(`1 / ${SLIDES}`)

  await page.keyboard.press('Escape')
  await expect(keynote).toHaveCount(0)

  // The header opens the same experience, from inside the builder.
  await page.goto('/#/studio/new')
  await page.getByRole('button', { name: 'Como funciona' }).click()
  await expect(page.locator('dialog.keynote')).toBeVisible()
  await expect(page.locator('.keynote__track')).toHaveCount(2)
})

test('the production line answers to the click without moving the slide', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Meu primeiro agente')
  await goToNote(page, 'A linha de produção', SLIDES)

  const counter = page.locator('.keynote__counter')
  const at = await counter.textContent()
  const select = page.locator('.knote--assembly select')
  const brains = page.locator('.knote-line__brain')

  // Anthropic is the belt it opens on, and one brain on it is recommended.
  await expect(brains.first()).toContainText('Claude')
  await expect(page.locator('.knote-line__pick')).toHaveCount(1)

  await select.selectOption({ label: 'Google' })
  await expect(brains.first()).toContainText('Gemini')
  await expect(page.locator('.knote-line__pick')).toHaveCount(1)

  await select.selectOption({ label: 'DeepSeek' })
  await expect(brains.first()).toContainText('DeepSeek')

  /*
   * The whole reason the block is marked interactive. The stage advances on any
   * click that is not on a control, so without the guard a miss of a few pixels
   * beside the dropdown would cost the reader their place in the deck.
   */
  await page.locator('.knote--assembly .knote-picker__field').click({ position: { x: 2, y: 2 } })
  await page.locator('.knote-line').click({ position: { x: 2, y: 2 } })
  await expect(counter).toHaveText(String(at))

  /*
   * And the arrows belong to the dropdown while it has focus. Pressing one here
   * must not do both things at once, which is the failure the guard exists for.
   */
  await select.focus()
  await page.keyboard.press('ArrowRight')
  await expect(counter).toHaveText(String(at))

  /*
   * Tab out and the deck has them back. By the counter rather than by the title
   * of whatever follows: this deck gets notes inserted into the middle of it, and
   * a test that names the next slide breaks on an edit it has nothing to say
   * about. The claim here is only that the arrow moved the deck one note on.
   */
  const note = Number((await counter.textContent())?.split('/')[0])
  // Out of the block, onto the slide's heading (the next Tab would land on a
  // brain, still inside the block; a blur would drop focus out of the dialog).
  await page.locator('.keynote__title').focus()
  await page.keyboard.press('ArrowRight')
  await expect(counter).toHaveText(`${note + 1} / ${SLIDES}`)
})

test('the LLM slide spells the acronym out, with the translation under it', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Meu primeiro agente')
  await goToNote(page, 'O que é um LLM?', SLIDES)

  await expect(page.locator('.knote-acronym__word')).toHaveText(['Large', 'Language', 'Model'])
  await expect(page.locator('.knote-acronym__row')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.knote-acronym__translation')).toHaveText('modelo grande de linguagem')
  await expect(page.locator('.keynote__takeaway')).toContainText('Em uma frase')
  await expect(page.locator('.keynote__takeaway')).toContainText('Um LLM é um programa treinado')
})

test('the keynote explains Guard Rails with the nose that grows', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Meu primeiro agente')
  await goToNote(page, 'Guard Rails', SLIDES)

  await expect(page.locator('.keynote__title')).toHaveText('Guard Rails')
  await expect(page.locator('.keynote__story')).toContainText('o nariz crescia')
  // The tag is on the first track too: the story stays Pinocchio, the corner
  // always says what the industry calls it.
  await expect(page.locator('.keynote__term')).toHaveText('Guardrails')

  // The drawing has to change too, not just the words: the nose wedge is
  // markedly longer on this slide than on any other.
  const noseWidth = async () =>
    page.evaluate(() => {
      const paths = [...document.querySelectorAll('.puppet path')]
      const nose = paths.find((p) => (p.getAttribute('d') ?? '').startsWith('M100 100 L'))
      return nose ? nose.getBoundingClientRect().width : 0
    })

  // The nose grows into place over half a second, so both measurements are
  // taken with the drawing at rest rather than mid-animation.
  await page.waitForTimeout(700)
  const onGuardRails = await noseWidth()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(700)
  const onTools = await noseWidth()

  expect(onGuardRails).toBeGreaterThan(onTools * 2)
})

test('the wiki explains the vocabulary with the same puppet', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Dicionário de termos' }).click()

  const wiki = page.locator('dialog.wiki')
  await expect(wiki).toBeVisible()
  await expect(page.locator('.wiki__term')).toHaveText('LLM')
  await expect(page.locator('.wiki__counter')).toHaveText(`1 / ${TERMS}`)
  await expect(page.getByRole('button', { name: 'Termo anterior' })).toBeDisabled()

  // Every term is reachable from the rail, in any order.
  await wiki.locator('.wiki__rail-item', { hasText: 'Harness' }).click()
  await expect(page.locator('.wiki__term')).toHaveText('Harness')
  await expect(page.locator('.wiki__plain')).toContainText('estrutura em volta do modelo')
  await expect(page.locator('.wiki__story')).toContainText('cruzeta')

  // And the arrows walk it like the keynote.
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.wiki__term')).toHaveText('Ferramentas')
  await page.keyboard.press('End')
  await expect(page.locator('.wiki__term')).toHaveText('Alucinação')
  await expect(page.getByRole('button', { name: 'Próximo termo' })).toBeDisabled()

  // The figure is the keynote's, and it is moving here too.
  const pose = () =>
    page.evaluate(() => {
      const figure = document.querySelector('.wiki__art .puppet > g')
      return figure ? getComputedStyle(figure).transform : 'none'
    })

  const before = await pose()
  await page.waitForTimeout(240)
  expect(before).not.toBe('none')
  expect(await pose()).not.toBe(before)

  await page.keyboard.press('Escape')
  await expect(wiki).toHaveCount(0)

  // It is in the header everywhere, not only on the home page.
  await page.goto('/#/studio/new')
  await page.getByRole('button', { name: 'Dicionário de termos' }).click()
  await expect(page.locator('dialog.wiki')).toBeVisible()
})

test('the puppet is alive on every slide, not only on the ones with props', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Meu primeiro agente')
  await page.waitForTimeout(500)

  // The figure group carries the idle bob. Reading its computed transform twice
  // is what separates "has an animation" from "is actually moving".
  const pose = () =>
    page.evaluate(() => {
      const figure = document.querySelector('.keynote__art [data-role="figure"]')
      return figure ? getComputedStyle(figure).transform : 'none'
    })

  for (let slide = 1; slide <= SLIDES - 1; slide += 1) {
    const before = await pose()
    await page.waitForTimeout(240)
    const after = await pose()

    expect(before, `slide ${slide} has no transform`).not.toBe('none')
    expect(after, `slide ${slide} is frozen`).not.toBe(before)

    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(260)
  }
})

test('the closing slide leads into the builder', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Meu primeiro agente')
  await page.keyboard.press('End')

  await page.getByRole('button', { name: 'Criar meu agente' }).click()
  await expect(page.locator('dialog.keynote')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Identidade do agente' })).toBeVisible()
})

test('the keynote menu offers two tracks, each with a living figure', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Como funciona?' }).click()

  const keynote = page.locator('dialog.keynote')
  await expect(keynote).toBeVisible()
  await expect(page.locator('.keynote__title')).toHaveText('Duas trilhas')
  await expect(page.locator('.keynote__hint')).toContainText('Escolha uma trilha')
  // Two decks is a choice, not a subject, so there is nothing to name yet.
  await expect(page.locator('.keynote__term')).toBeEmpty()

  const cards = page.locator('.keynote__track')
  await expect(cards).toHaveCount(2)
  await expect(cards.nth(0)).toContainText('Meu primeiro agente')
  await expect(cards.nth(0)).toContainText(`${SLIDES} slides`)
  await expect(cards.nth(1)).toContainText('Sistemas agênticos')
  await expect(cards.nth(1)).toContainText(`${AGENTIC_SLIDES} slides`)

  // The card figures are the FLIP source for entering a track, so they have to
  // be real puppets rather than static thumbnails.
  await page.waitForTimeout(400)
  const poses = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.keynote__track [data-role="figure"]')].map(
        (figure) => getComputedStyle(figure).transform
      )
    )

  const before = await poses()
  expect(before).toHaveLength(2)
  expect(before).not.toContain('none')
  await page.waitForTimeout(240)
  expect(await poses()).not.toEqual(before)

  // Arrows are a roving focus here, not navigation.
  await cards.nth(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(cards.nth(1)).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(cards.nth(0)).toBeFocused()
})

test('the agentic track runs end to end and comes back to the menu', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Sistemas agênticos')

  await expect(page.locator('.keynote__title')).toHaveText('A madeira que fala e esquece')
  await expect(page.locator('.keynote__track-label')).toHaveText('Sistemas agênticos')
  await expect(page.locator('.keynote__counter')).toHaveText(`1 / ${AGENTIC_SLIDES}`)
  await expect(page.locator('.keynote__term')).toHaveText('Stateless LLM')

  // The turn the whole track is built around: he takes the control cross.
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight')
  await expect(page.locator('.keynote__title')).toHaveText('Quando ele pega a cruzeta')
  await expect(page.locator('.keynote__lesson')).toContainText('controle de fluxo')
  await expect(page.locator('.keynote__term')).toHaveText('Agent loop')

  await page.keyboard.press('End')
  await expect(page.locator('.keynote__counter')).toHaveText(
    `${AGENTIC_SLIDES} / ${AGENTIC_SLIDES}`
  )
  await expect(page.locator('.keynote__title')).toHaveText('De onde isso vem')
  await expect(page.getByRole('button', { name: 'Próxima nota' })).toBeDisabled()

  // Sources open away from the app rather than swallowing the click.
  const source = page.locator('.knote-link__anchor').first()
  await expect(source).toHaveAttribute('target', '_blank')
  await expect(source).toContainText('ByteByteGo')

  // Back to the menu, then into the other track: the two are siblings, not a
  // sequence.
  await page.getByRole('button', { name: 'Voltar para as trilhas' }).click()
  await expect(page.locator('.keynote__title')).toHaveText('Duas trilhas')
  await page.locator('.keynote__track', { hasText: 'Meu primeiro agente' }).click()
  await expect(page.locator('.keynote__title')).toHaveText('O que é um agente?')
  await expect(page.locator('.keynote__counter')).toHaveText(`1 / ${SLIDES}`)
})

test('the agentic slides carry their tables, their trace and their bars', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Sistemas agênticos')

  // The four workflow patterns, as the app's only real table.
  await goToNote(page, 'O trilho pintado no chão', AGENTIC_SLIDES)
  await expect(page.locator('.knote-table tbody tr')).toHaveCount(4)
  await expect(page.locator('.knote-table')).toContainText('Orquestrador-trabalhador')

  // ReAct, as a log that alternates reasoning and action.
  await goToNote(page, 'O diário do Grilo Falante', AGENTIC_SLIDES)
  await expect(page.locator('.knote-trace__row')).toHaveCount(8)
  await expect(page.locator('.knote-trace__row[data-kind="observation"]')).toHaveCount(2)
  await expect(page.locator('.knote-trace__row[data-kind="final"]')).toHaveCount(1)

  // Human in the loop, between the gates and the costs.
  await goToNote(page, 'A cruzeta de volta na mão de Gepeto', AGENTIC_SLIDES)
  await expect(page.locator('.knote-points .knote-point')).toHaveCount(3)
  await expect(page.locator('.keynote__blocks')).toContainText('Antes do que não se desfaz')

  // Compounding error, as the drop between two bars.
  await goToNote(page, 'A ponte de tábuas', AGENTIC_SLIDES)
  await expect(page.locator('.knote-meter__value').nth(0)).toHaveText('60%')
  await expect(page.locator('.knote-meter__value').nth(1)).toHaveText('36%')

  // The bars are grown, not painted at their final width.
  await page.waitForTimeout(1400)
  const widths = await page.evaluate(() =>
    [...document.querySelectorAll('.knote-meter__fill')].map((fill) =>
      Math.round(fill.getBoundingClientRect().width)
    )
  )
  expect(widths[0]).toBeGreaterThan(widths[1])

  // Workflow against agent, side by side.
  await goToNote(page, 'Trilho ou mar aberto', AGENTIC_SLIDES)
  await expect(page.locator('.knote-compare__column')).toHaveCount(2)

  // And the arc, with the agent on the top rung.
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.knote-ladder__rung')).toHaveCount(4)
  await expect(page.locator('.knote-ladder__rung[data-level="3"]')).toHaveText('Agente')
})

/**
 * A slide that has to be scrolled is not a slide.
 *
 * This is the test that keeps it true, because the failure mode is editorial
 * rather than structural: nothing breaks when a lesson gains two sentences, the
 * deck just quietly starts scrolling. The viewport here is the smallest size the
 * three column composition is designed to hold, so passing at 1024x700 means
 * passing on anything a laptop has.
 */
test('no slide in either track has to be scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 })

  const overflow = () =>
    page.evaluate(() => {
      const stage = document.querySelector('.keynote__stage')
      return stage ? stage.scrollHeight - stage.clientHeight : 0
    })

  const tracks = [
    { name: 'Meu primeiro agente', count: SLIDES },
    { name: 'Sistemas agênticos', count: AGENTIC_SLIDES },
  ]

  for (const { name, count } of tracks) {
    await page.goto('/')
    await openTrack(page, name)

    for (let slide = 1; slide <= count; slide += 1) {
      const title = await page.locator('.keynote__title').textContent()
      // One pixel of slack for sub-pixel line box rounding.
      expect(await overflow(), `${name} ${slide}: ${title}`).toBeLessThanOrEqual(1)
      if (slide < count) await page.keyboard.press('ArrowRight')
    }
  }
})

test('the puppet is alive on every slide of the agentic track too', async ({ page }) => {
  await page.goto('/')
  await openTrack(page, 'Sistemas agênticos')
  await page.waitForTimeout(500)

  /*
   * Several agentic scenes wrap the body in a static transform to make room for
   * the scenery, so `.puppet > g` is no longer reliably the animated group. The
   * figure marks itself instead.
   */
  const pose = () =>
    page.evaluate(() => {
      const figure = document.querySelector('.keynote__art [data-role="figure"]')
      return figure ? getComputedStyle(figure).transform : 'none'
    })

  for (let slide = 1; slide <= AGENTIC_SLIDES; slide += 1) {
    const before = await pose()
    await page.waitForTimeout(240)
    const after = await pose()

    expect(before, `slide ${slide} has no transform`).not.toBe('none')
    expect(after, `slide ${slide} is frozen`).not.toBe(before)

    if (slide < AGENTIC_SLIDES) {
      await page.keyboard.press('ArrowRight')
      await page.waitForTimeout(260)
    }
  }
})

test('the export calls the rules critical rules, never Hard Rules', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  await page.goto('/#/studio/new/sales-email')
  await step(page, 'Exportar').click()
  await page.getByRole('button', { name: 'Copiar Markdown' }).click()

  const markdown = await page.evaluate(() => navigator.clipboard.readText())
  expect(markdown).toContain('## 🚨 Critical Rules You Must Follow')
  expect(markdown).not.toContain('Hard Rules')
})

test('undo restores a deleted rule (SPEC 58)', async ({ page }) => {
  await page.goto('/#/studio/new')
  await step(page, 'Guard Rails').click()

  const originalFirst = await page.getByRole('textbox', { name: 'Regra 1' }).inputValue()
  await page.getByRole('button', { name: 'Remover regra 1' }).click()
  await expect(page.getByRole('textbox', { name: 'Regra 1' })).not.toHaveValue(originalFirst)

  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByRole('textbox', { name: 'Regra 1' })).toHaveValue(originalFirst)
})

test('the brain is chosen by company, then model, and reaches the summary', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('Nome do agente').fill('Com cérebro')
  // The brain is chosen on the first screen, beside the name.

  // Nothing to pick from until a company is chosen, and "no model" is the
  // choice that starts selected.
  await expect(page.getByRole('radiogroup', { name: /Modelo da/ })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: /Sem modelo definido/ })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('radio', { name: 'Anthropic' }).click()
  await page.getByRole('radio', { name: /^Claude Sonnet 5.5/ }).click()
  await expect(page.getByRole('radio', { name: /^Claude Sonnet 5.5/ })).toHaveAttribute('aria-checked', 'true')

  const sheet = page.getByRole('complementary', { name: 'Ficha do personagem' })
  await expect(sheet.locator('.summary')).toContainText('Claude Sonnet 5.5 (Anthropic)')

  await page.getByRole('button', { name: 'Abrir o Markdown' }).click()
  await expect(page.locator('.scroll__body')).toContainText('**Model**: Claude Sonnet 5.5 (Anthropic)')
})

test('the forms fill every section of the agent document', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('Nome do agente').fill('Plantonista')

  await step(page, 'Objetivo').click()
  await page.getByLabel('O que este agente existe para fazer?').fill('Ajudar a resolver incidentes.')
  await page.getByRole('textbox', { name: 'Novo entregável' }).fill('Resumo do incidente')
  await page.getByRole('textbox', { name: 'Novo entregável' }).press('Enter')
  await page.getByRole('button', { name: 'A pessoa resolve o que veio resolver' }).click()

  // The step-by-step flow, block by block, from the "+" on each joint.
  await page.getByRole('button', { name: 'Adicionar o primeiro bloco' }).click()
  await page.getByRole('group', { name: 'Escolha um bloco' }).getByRole('button', { name: /Gatilho/ }).click()
  await page.getByRole('button', { name: 'Webhook recebido' }).click()
  await page.getByRole('button', { name: 'Pronto' }).click()
  await page.getByRole('button', { name: 'Adicionar bloco na posição 2' }).click()
  await page.getByRole('group', { name: 'Escolha um bloco' }).getByRole('button', { name: /Etapa/ }).click()
  await page.getByLabel('Título').fill('Perguntar o que mudou')
  await page.getByRole('button', { name: 'Pronto' }).click()
  await page.getByRole('button', { name: 'Adicionar bloco na posição 3' }).click()
  await page.getByRole('group', { name: 'Escolha um bloco' }).getByRole('button', { name: /Aprovação/ }).click()
  await page.getByRole('button', { name: 'Pronto' }).click()
  const flow = page.getByRole('list', { name: 'Workflow Process' })
  await expect(flow.getByRole('listitem')).toHaveCount(4)

  await step(page, 'Personalidade').click()
  await page.getByRole('textbox', { name: 'Nova frase' }).fill('O que mudou nos últimos dez minutos?')
  await page.getByRole('textbox', { name: 'Nova frase' }).press('Enter')

  await page.getByRole('button', { name: 'Abrir o Markdown' }).click()
  const markdown = page.locator('.scroll__body')
  await expect(markdown).toContainText('## 📋 Your Technical Deliverables')
  await expect(markdown).toContainText('Resumo do incidente')
  await expect(markdown).toContainText('1. **Trigger: Webhook recebido**')
  await expect(markdown).toContainText('2. **Perguntar o que mudou**')
  await expect(markdown).toContainText('3. **Pedir aprovação antes de executar** (Approval)')
  await expect(markdown).toContainText('Example: "O que mudou nos últimos dez minutos?"')
  await expect(markdown).toContainText('Você tem sucesso quando:')
  await expect(markdown).not.toContainText('Instructions Reference')
})

test('the hint on the first screen opens the profiles and fills the objective', async ({ page }) => {
  await page.goto('/#/studio/new')

  await page.getByRole('button', { name: 'Precisa de um ponto de partida?' }).click()
  const dialog = page.getByRole('dialog', { name: 'Precisa de um ponto de partida?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /^Ensinar/ }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText(/Perfil Ensinar escolhido/)).toBeVisible()

  await step(page, 'Objetivo').click()
  await expect(page.getByLabel('O que este agente existe para fazer?')).toHaveValue(/^Ajudar pessoas a aprender/)
  // The profiles left the mission Objetivo for the first screen.
  await expect(page.getByRole('button', { name: 'Precisa de um ponto de partida?' })).toHaveCount(0)
})

test('the summary shows the model with its company logo, and the tools list is not cut', async ({ page }) => {
  await page.goto('/#/studio/new/code-review')
  const sheet = page.getByRole('complementary', { name: 'Ficha do personagem' })

  await page.getByRole('radio', { name: 'Anthropic' }).click()
  await page.getByRole('radio', { name: /^Claude Sonnet 5.5/ }).click()
  const model = sheet.locator('.summary__model')
  await expect(model).toContainText('Claude Sonnet 5.5')
  await expect(model.locator('.vendor-logo svg')).toBeVisible()

  // The list floats over the page, whole, inside the viewport.
  await sheet.locator('.tools-wrap').hover()
  const pop = page.locator('#sheet-tools-pop')
  await expect(pop).toBeVisible()
  const box = await pop.boundingBox()
  const viewport = page.viewportSize()
  expect(box && viewport).toBeTruthy()
  if (box && viewport) {
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  }
  await page.keyboard.press('Escape')
  await expect(pop).toBeHidden()
})

test('hovering a model opens its numbers above the mouse', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByRole('radio', { name: 'Anthropic' }).click()

  const card = page.getByRole('radio', { name: /^Claude Sonnet 5.5/ })
  // The numbers are the card's description too, for whoever does not see the window.
  await expect(card).toHaveAccessibleDescription(/Custo médio de US\$ 4,00 por milhão de tokens/)

  // With the card low on the screen there is room above the mouse.
  await card.evaluate((element) => element.scrollIntoView({ block: 'end' }))
  await card.hover()
  const box = await card.boundingBox()
  if (!box) throw new Error('no card')
  const numbers = page.locator('.model-stats')
  await expect(numbers).toBeVisible()
  await expect(numbers).toContainText('Claude Sonnet 5.5')
  await expect(numbers).toContainText('Custo médio')
  await expect(numbers).toContainText('US$ 2,00')
  await expect(numbers).toContainText('1 mi')

  // Above the mouse, not under it.
  const window = await numbers.boundingBox()
  expect(window && window.y + window.height).toBeLessThanOrEqual(box.y + box.height / 2)

  await page.mouse.move(5, 5)
  await expect(numbers).toBeHidden()
})
