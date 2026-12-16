import { useEffect, useState } from 'react'
import { hashParams, presetFor, type LinePreset } from '../data/linePresets'

export type LineRoute = {
  params: URLSearchParams
  /** 주소에 실린 품목 이름 */
  lineName: string | null
  /** 그 품목의 초기값 (없으면 null) */
  preset: LinePreset | null
}

function read(): LineRoute {
  const params = hashParams()
  const lineName = params.get('line')
  return { params, lineName, preset: presetFor(lineName) }
}

/**
 * 가이드 화면의 '어느 품목으로 들어왔는지'와 그 초기값.
 *
 * 매트릭스나 가격 패널에서 `전문가 모드`를 누르면 `#/guide/*?index=&grade=&line=`으로
 * 들어오고, 각 가이드는 이 훅으로 시작 상태를 잡습니다. 처음 한 번은 동기로 읽어
 * 첫 화면부터 그 품목의 상태로 그려지고, 주소만 바뀌면 hashchange로 다시 읽습니다.
 */
export function useLineRoute(): LineRoute {
  const [state, setState] = useState<LineRoute>(read)
  useEffect(() => {
    const onHash = () => setState(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return state
}

/** 쿼리 숫자 읽기 — 없거나 이상하면 fallback */
export function numParam(p: URLSearchParams, key: string, fallback: number): number {
  const raw = p.get(key)
  if (raw == null || raw === '') return fallback
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallback
}
