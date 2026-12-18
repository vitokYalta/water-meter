# water-meter

A Claude Code mod. After each reply it shows an estimate of the water a data center used to cool the hardware that processed it.

```
💧 ~6 ml of water for this reply · 3.2 Wh · 52,000 tokens · session ~0.05 L · estimate
```

Labels follow the language of your prompt: Russian if it contains Cyrillic, English otherwise.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install water-meter --marketplace vitokYalta/water-meter
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```bash
claude plugin install water-meter --marketplace vitokYalta/water-meter
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `vitokYalta/water-meter`, then Add plugin.

## How it estimates

1. Reads the turn's real token counts (subagents included).
2. Tokens → energy, Wh per 1,000 tokens: output 2.0, uncached input 0.1, cache write 0.12, cache read 0.01.
3. × 1.2 PUE (data-center overhead).
4. Energy → water: 1.8 L per kWh (average data-center WUE for cooling).

These are estimates. Anthropic does not publish energy or water figures. Change the constants at the top of `hooks/register.tsx` to use other assumptions.

---

**RU.** Мод для Claude Code. После каждого ответа показывает оценку воды на охлаждение дата-центра. Подписи — на языке запроса. Цифры оценочные: Anthropic не публикует реальных данных.
