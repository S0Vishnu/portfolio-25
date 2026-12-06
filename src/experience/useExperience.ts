import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from 'react'

export type Box = {
  top: number
  left: number
  width: number
  height: number
}

export type Flight = {
  key: string
  src: string
  alt: string
  from: Box
  fromRadius: number
  toRadius: number
  kind: 'page' | 'modal'
}

export type FlightPhase = 'hold' | 'settled' | 'idle'

export type ExperienceValue = {
  introReady: boolean
  isFlying: boolean
  startFlight: (flight: Flight) => void
  reportTarget: (key: string, box: Box) => void
  flight: Flight | null
  target: Box | null
  settledKeys: string[]
}

export const ExperienceContext = createContext<ExperienceValue | null>(null)

export function boxOf(element: Element): Box {
  const rect = element.getBoundingClientRect()
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
}

export function useExperience() {
  const value = useContext(ExperienceContext)
  if (!value) throw new Error('useExperience must be used within ExperienceProvider')
  return value
}

export function useIntroReady() {
  return useExperience().introReady
}

export function useFlightPhase(id: string | null): FlightPhase {
  const { flight, settledKeys } = useExperience()
  const landed = Boolean(id && settledKeys.includes(id))
  const holding = Boolean(id && flight?.key === id && !landed)
  if (holding) return 'hold'
  if (landed) return 'settled'
  return 'idle'
}

export function useFlightTarget(id: string | null) {
  const [node, setNode] = useState<HTMLImageElement | null>(null)
  const { flight, reportTarget, settledKeys } = useExperience()
  const holding = Boolean(id && flight?.key === id && !settledKeys.includes(id))

  const attach = useCallback((element: HTMLImageElement | null) => {
    setNode(element)
  }, [])

  useLayoutEffect(() => {
    if (!holding || !id || !node) return
    const publish = () => {
      const rect = node.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      reportTarget(id, boxOf(node))
    }
    publish()
    const frame = requestAnimationFrame(publish)
    node.addEventListener('load', publish)
    return () => {
      cancelAnimationFrame(frame)
      node.removeEventListener('load', publish)
    }
  }, [holding, id, node, reportTarget])

  return attach
}
