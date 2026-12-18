export type Lang = 'ru' | 'en'
export type Reading = { ml: number; wh: number; tokens: number }

declare module 'claude-code' {
  interface PluginState {
    'water-meter': { last: Reading | null; sessionMl: number; pendingMl: number; pendingWh: number; pendingTokens: number; lang: Lang }
  }
}
