import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import '../styles/IntroLoader.css'
import '../styles/SharedFlight.css'
import { ExperienceContext, type Box, type ExperienceValue, type Flight } from '../experience/useExperience'

const landingAssetUrls = Object.values(
  import.meta.glob(
    [
      '../assets/images/*.{webp,png,jpg,jpeg}',
      '../assets/images/me/*.{webp,png,jpg,jpeg}',
      '../assets/images/projects/*.{webp,png,jpg,jpeg}',
      '../assets/images/timeline/*.{webp,png,jpg,jpeg}',
      '../assets/images/art/*.{webp,png,jpg,jpeg}',
      '../assets/images/renders/*.{webp,png,jpg,jpeg}',
    ],
    { eager: true, import: 'default', query: '?url' },
  ),
) as string[]

type AssetProgress = {
  loaded: number
  total: number
  done: boolean
}

function trackLandingAssets(onProgress: (percent: number) => void) {
  const controller = new AbortController()
  const assets = new Map<string, AssetProgress>()
  let fontsDone = document.fonts.status === 'loaded'
  let homeDone = false
  let reported = 0

  const publish = () => {
    let loaded = 0
    let total = 0
    for (const asset of assets.values()) {
      if (asset.done) {
        const size = asset.total || asset.loaded || 1
        loaded += size
        total += size
      } else {
        const size = asset.total || Math.max(asset.loaded * 1.2, 48_000)
        loaded += asset.loaded
        total += size
      }
    }
    if (!fontsDone) total += 40_000
    else {
      loaded += 40_000
      total += 40_000
    }
    if (!homeDone) total += 80_000
    else {
      loaded += 80_000
      total += 80_000
    }
    const ratio = total === 0 ? 0 : loaded / total
    const percent = Math.max(reported, Math.min(100, Math.round(ratio * 100)))
    reported = percent
    onProgress(percent)
  }

  const mark = (key: string, loadedBytes: number, totalBytes: number, done: boolean) => {
    const current = assets.get(key) ?? { loaded: 0, total: 0, done: false }
    current.loaded = Math.max(current.loaded, loadedBytes)
    current.total = totalBytes || current.total
    current.done = done || current.done
    if (current.done && !current.total) current.total = current.loaded || 1
    assets.set(key, current)
    publish()
  }

  document.fonts.ready.then(() => {
    if (controller.signal.aborted) return
    fontsDone = true
    publish()
  })

  import('../pages/Home')
    .then(() => {
      if (controller.signal.aborted) return
      homeDone = true
      publish()
    })
    .catch(() => {
      if (controller.signal.aborted) return
      homeDone = true
      publish()
    })

  for (const url of landingAssetUrls) {
    assets.set(url, { loaded: 0, total: 0, done: false })
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        const declared = Number(response.headers.get('Content-Length')) || 0
        if (!response.body) {
          mark(url, declared || 1, declared || 1, true)
          return
        }
        const reader = response.body.getReader()
        let received = 0
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          received += value.byteLength
          mark(url, received, declared, false)
        }
        mark(url, received || declared || 1, declared || received || 1, true)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        mark(url, 1, 1, true)
      })
  }

  publish()
  return () => controller.abort()
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [introPhase, setIntroPhase] = useState<'show' | 'leave' | 'done'>(() =>
    reducedMotion() || window.location.pathname !== '/' ? 'done' : 'show'
  )
  const [loadProgress, setLoadProgress] = useState(0)
  const [flight, setFlight] = useState<Flight | null>(null)
  const [target, setTarget] = useState<Box | null>(null)
  const [settledKeys, setSettledKeys] = useState<string[]>([])

  useEffect(() => {
    if (introPhase !== 'show') return
    const shownAt = performance.now()
    let leaveTimer = 0
    const stop = trackLandingAssets((percent) => {
      setLoadProgress(percent)
      if (percent >= 100 && !leaveTimer) {
        const elapsed = performance.now() - shownAt
        const hold = Math.max(240, 500 - elapsed)
        leaveTimer = window.setTimeout(() => {
          setIntroPhase((phase) => (phase === 'show' ? 'leave' : phase))
        }, hold)
      }
    })
    return () => {
      stop()
      window.clearTimeout(leaveTimer)
    }
  }, [introPhase])

  useEffect(() => {
    document.body.classList.toggle('intro-lock', introPhase !== 'done')
    return () => document.body.classList.remove('intro-lock')
  }, [introPhase])

  const startFlight = useCallback((next: Flight) => {
    if (reducedMotion()) return
    if (next.kind === 'page') window.scrollTo(0, 0)
    // Repeat visits keep this key in settledKeys, so the cover never flies again
    // and stays stuck on the card while the page opens underneath.
    setSettledKeys((keys) => (keys.includes(next.key) ? keys.filter((key) => key !== next.key) : keys))
    setTarget(null)
    setFlight(next)
  }, [])

  const reportTarget = useCallback((key: string, box: Box) => {
    if (!flight || flight.key !== key) return
    setTarget((current: Box | null) => {
      if (
        current &&
        Math.abs(current.top - box.top) < 1 &&
        Math.abs(current.left - box.left) < 1 &&
        Math.abs(current.width - box.width) < 1 &&
        Math.abs(current.height - box.height) < 1
      ) {
        return current
      }
      return box
    })
  }, [flight])

  useEffect(() => {
    if (!flight) return
    const current = flight
    let revealTimer = 0
    let clearTimer = 0
    revealTimer = window.setTimeout(() => {
      setSettledKeys((keys) => (keys.includes(current.key) ? keys : [...keys, current.key]))
      clearTimer = window.setTimeout(() => {
        setFlight(null)
        setTarget(null)
      }, 48)
    }, target ? 720 : 2600)
    return () => {
      window.clearTimeout(revealTimer)
      window.clearTimeout(clearTimer)
    }
  }, [flight, target])

  const value: ExperienceValue = {
    introReady: introPhase === 'done',
    isFlying: flight !== null,
    startFlight,
    reportTarget,
    flight,
    target,
    settledKeys,
  }

  return (
    <ExperienceContext.Provider value={value}>
      {children}
      {introPhase !== 'done' && (
        <IntroLoader
          phase={introPhase}
          progress={loadProgress}
          onLeaveComplete={() => setIntroPhase('done')}
        />
      )}
      {flight && <FlightOverlay key={`${flight.key}:${flight.from.top}:${flight.from.left}:${flight.from.width}`} flight={flight} target={target} />}
    </ExperienceContext.Provider>
  )
}

function IntroLoader({
  phase,
  progress,
  onLeaveComplete,
}: {
  phase: 'show' | 'leave'
  progress: number
  onLeaveComplete: () => void
}) {
  return (
    <motion.div
      className="intro-loader"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-label="Loading portfolio"
      initial={{ y: 0 }}
      animate={phase === 'leave' ? { y: '-100%' } : { y: 0 }}
      transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => {
        if (phase === 'leave') onLeaveComplete()
      }}
    >
      <p className="intro-loader-line">Only I Can Call My Dreams Stupid</p>
      <p className="intro-loader-percent">{progress}%</p>
      <div className="intro-loader-track">
        <span className="intro-loader-bar" style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
    </motion.div>
  )
}

function FlightOverlay({ flight, target }: { flight: Flight | null; target: Box | null }) {
  if (!flight) return null
  const box = target ?? flight.from
  const radius = target ? flight.toRadius : flight.fromRadius

  return (
    <motion.img
      className={flight.kind === 'modal' ? 'shared-flight shared-flight-contain' : 'shared-flight'}
      src={flight.src}
      alt=""
      initial={{
        top: flight.from.top,
        left: flight.from.left,
        width: flight.from.width,
        height: flight.from.height,
        borderRadius: flight.fromRadius,
      }}
      animate={{
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
        borderRadius: radius,
      }}
      transition={{ duration: target ? 0.72 : 0, ease: [0.22, 1, 0.36, 1] }}
    />
  )
}
