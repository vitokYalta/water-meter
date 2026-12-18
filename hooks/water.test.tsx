import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'water-meter',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 80, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

test('a reply with 1000 output tokens shows ~4.3 ml', async ($, on) => {
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.prompt.submit({ text: 'привет', wait: false, origin: { kind: 'composer' } })
  await $.turn.complete({
    answer: 'ok', durationMs: 1000, isAborted: false, turnId: 't1', reason: 'answer',
    usage: { input_tokens: 0, output_tokens: 1000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, model: 'm' },
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  // 1000 × 2 Вт·ч/1k × 1.2 PUE = 2.4 Вт·ч → × 1.8 л/кВт·ч = 4.32 мл
  expect((await ui.find({ type: 'Text', text: /воды/ }))?.text).toBe('💧 ~4,3 мл воды на ответ')
  await ui.unmount()
})

test('an English prompt gives English labels', async ($, on) => {
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.prompt.submit({ text: 'hello', wait: false, origin: { kind: 'composer' } })
  await $.turn.complete({
    answer: 'ok', durationMs: 1000, isAborted: false, turnId: 't1', reason: 'answer',
    usage: { input_tokens: 0, output_tokens: 1000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, model: 'm' },
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /water/ }))?.text).toBe('💧 ~4.3 ml of water for this reply')
  await ui.unmount()
})
