import { atom, read, update } from 'claude-code'
import type { Register, TurnUsage } from 'claude-code'

import type { Lang, Reading } from '../types'

// Оценочные коэффициенты (Anthropic не публикует реальные данные).
// Энергия, Вт·ч на 1000 токенов, для крупной модели:
const WH_PER_1K_OUTPUT = 2.0 // генерация — самое дорогое
const WH_PER_1K_INPUT = 0.1 // некэшированный ввод
const WH_PER_1K_CACHE_WRITE = 0.12
const WH_PER_1K_CACHE_READ = 0.01
const PUE = 1.2 // накладные расходы дата-центра
const LITERS_PER_KWH = 1.8 // WUE: вода на охлаждение, средний дата-центр


const last = atom({ plugin: 'water-meter', key: 'last' } as const, null)
const sessionMl = atom({ plugin: 'water-meter', key: 'sessionMl' } as const, 0)
const pendingMl = atom({ plugin: 'water-meter', key: 'pendingMl' } as const, 0)
const pendingWh = atom({ plugin: 'water-meter', key: 'pendingWh' } as const, 0)
const pendingTokens = atom({ plugin: 'water-meter', key: 'pendingTokens' } as const, 0)
const lang = atom({ plugin: 'water-meter', key: 'lang' } as const, 'ru' as Lang)

// Язык подписей: по языку последнего запроса.
const detect = (text: string): Lang => (/[а-яё]/i.test(text) ? 'ru' : 'en')

const T = {
  ru: { ml: 'мл', l: 'л', wh: 'Вт·ч', perReply: 'воды на ответ', tokens: 'токенов', session: 'сессия', est: 'оценка', reply: 'ответ', locale: 'ru-RU', dec: ',' },
  en: { ml: 'ml', l: 'L', wh: 'Wh', perReply: 'of water for this reply', tokens: 'tokens', session: 'session', est: 'estimate', reply: 'reply', locale: 'en-US', dec: '.' },
} as const

const estimate = (u: TurnUsage) => {
  const wh =
    ((u.output_tokens * WH_PER_1K_OUTPUT +
      u.input_tokens * WH_PER_1K_INPUT +
      u.cache_creation_input_tokens * WH_PER_1K_CACHE_WRITE +
      u.cache_read_input_tokens * WH_PER_1K_CACHE_READ) /
      1000) *
    PUE
  const tokens = u.output_tokens + u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens
  return { wh, ml: wh * LITERS_PER_KWH, tokens }
}

const fmt = (ml: number, l: Lang) => {
  const t = T[l]
  const n = (x: number, d: number) => x.toFixed(d).replace('.', t.dec)
  return ml >= 1000 ? `${n(ml / 1000, 2)} ${t.l}` : ml >= 10 ? `${Math.round(ml)} ${t.ml}` : `${n(ml, 1)} ${t.ml}`
}

export const register: Register = on => {
  on('prompt.submit', async ($, e, next) => {
    // Счётчик не должен задерживать запрос: ошибки состояния гасим.
    try {
      if (e.text.trim()) await update($, lang, () => detect(e.text))
      await update($, pendingMl, () => 0)
      await update($, pendingWh, () => 0)
      await update($, pendingTokens, () => 0)
    } catch {}
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.usage) {
      const r = estimate(e.usage)
      await update($, pendingMl, v => v + r.ml)
      await update($, pendingWh, v => v + r.wh)
      await update($, pendingTokens, v => v + r.tokens)
      await update($, sessionMl, v => v + r.ml)
    }
    // Ответ на сообщение закончен, когда завершился главный цикл.
    if (e.agentId === undefined) {
      const reading: Reading = {
        ml: await read($, pendingMl),
        wh: await read($, pendingWh),
        tokens: await read($, pendingTokens),
      }
      await update($, last, () => reading)
      const total = await read($, sessionMl)
      const l = await read($, lang)
      $.ui.status(`💧 ${T[l].reply}: ~${fmt(reading.ml, l)} · ${T[l].session}: ~${fmt(total, l)}`)
    }
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const r = await read($, last)
    if (e.props.hasSurvey || r === null) return next(e)
    const total = await read($, sessionMl)
    const l = await read($, lang)
    const t = T[l]
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box gap="sm">
        <Text>💧 ~{fmt(r.ml, l)} {t.perReply}</Text>
        <Text dimColor>
          {r.wh.toFixed(1).replace('.', t.dec)} {t.wh} · {r.tokens.toLocaleString(t.locale)} {t.tokens} · {t.session} ~{fmt(total, l)} · {t.est}
        </Text>
      </Box>
    )
  })
}
