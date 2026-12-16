import type { StrategyMeasure, StrategyStatus } from '@/types'

// The invented samples only show what a status looks like. They never count as real progress.
export const officialOnly = (measures: StrategyMeasure[]) => measures.filter((measure) => !measure.isSample)

export const countStatus = (measures: StrategyMeasure[], status: StrategyStatus) =>
  measures.filter((measure) => measure.status === status).length

// Summary of the youth strategy, published by the municipality
export const STRATEGY_URL =
  'https://opcinailidza.ba/dokumenti/76/sluzba-za-obrazovanje-kulturu-sport-i-informisanje/7843/sazetak-strategije-prema-mladima-opcine-ilidza.pdf'
