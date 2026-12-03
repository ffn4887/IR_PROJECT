import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { EvaluationPeriod } from '../../data/types'
import { periods } from '../../utils/format'

/** Selected evaluation period, initialised from `?period=` (defaults to the 1st term). */
export function usePeriodParam(): [EvaluationPeriod, (p: EvaluationPeriod) => void] {
  const [params] = useSearchParams()
  const raw = params.get('period')
  return useState<EvaluationPeriod>(periods.includes(raw as EvaluationPeriod) ? (raw as EvaluationPeriod) : 'FIRST_TERM')
}
