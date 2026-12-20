import { useEffect, useRef, useState } from 'react'
import { getItem } from '@/data/items'
import type { Place } from '@/data/dialogues'
import { useIsNight } from '@/hooks/useIsNight'
import { useMascotChat } from '@/hooks/useMascotChat'
import { onMascotEvent } from '@/lib/mascotEvents'
import { useProfileStore } from '@/store/useProfileStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { Mascot } from './Mascot'
import { SpeechBubble } from './SpeechBubble'

/** Dernière apparition spontanée (toute l'app) : visites rares, réactions espacées. */
let lastVisit = 0
let lastReaction = 0
let greeted = false
const VISIT_COOLDOWN = 90_000
const VISIT_CHANCE = 0.45
const REACTION_COOLDOWN = 20_000

interface Props {
  /**
   * home  : assise dans le coin de la carte (l'accueil) ; dit bonjour une fois par session.
   * visit : n'apparaît que de temps en temps dans un lieu, glisse depuis le bord, dit un mot
   *         puis repart. Réagit aussi aux actions (objet débloqué…).
   * react : n'apparaît que pour réagir à une action (carnets : nouvelle fiche, photo, création).
   * Un toucher sur la bulle la congédie.
   */
  mode: 'home' | 'visit' | 'react'
  /** Lieu où elle se trouve (répliques adaptées) */
  place?: Place
}

export function CompanionMascot({ mode, place }: Props) {
  const companion = useProfileStore((s) => s.companion)
  // pendant l'intro, c'est la mascotte de l'intro qui parle
  const onboarded = useProfileStore((s) => s.onboarded)
  const visitsOn = useSettingsStore((s) => s.mascotVisits)
  const isNight = useIsNight()
  const def = getItem(companion)
  const { line, say, hush } = useMascotChat(companion, isNight, place)
  const sayRef = useRef(say)
  sayRef.current = say
  const [taps, setTaps] = useState(0)
  // 'hidden' → 'in' (présente) → 'out' (repart) → 'hidden'
  const [stage, setStage] = useState<'hidden' | 'in' | 'out'>(mode === 'home' ? 'in' : 'hidden')

  // Accueil : un bonjour par session, discret (sans son)
  useEffect(() => {
    if (mode !== 'home' || greeted) return
    const t = window.setTimeout(() => {
      greeted = true
      sayRef.current(true, 'hello')
    }, 1600)
    return () => window.clearTimeout(t)
  }, [mode])

  // Lieux : petite visite occasionnelle
  useEffect(() => {
    if (mode !== 'visit' || !visitsOn) return
    if (Date.now() - lastVisit < VISIT_COOLDOWN || Math.random() > VISIT_CHANCE) return
    const t = window.setTimeout(() => {
      lastVisit = Date.now()
      setStage('in')
      window.setTimeout(() => sayRef.current(true), 500)
    }, 2500)
    return () => window.clearTimeout(t)
  }, [mode, visitsOn])

  // Réactions aux actions de l'utilisateur (espacées, désactivables avec les visites)
  useEffect(() => {
    if (!visitsOn && mode !== 'home') return
    return onMascotEvent((event) => {
      if (Date.now() - lastReaction < REACTION_COOLDOWN) return
      lastReaction = Date.now()
      setStage('in')
      // laisse le temps au thème / à l'écran de se mettre à jour avant de parler
      window.setTimeout(() => sayRef.current(true, event), 700)
    })
  }, [mode, visitsOn])

  if (!def || !onboarded || stage === 'hidden') return null

  const leave = () => {
    hush()
    if (mode !== 'home') {
      setStage('out')
      window.setTimeout(() => setStage('hidden'), 600)
    }
  }

  return (
    <div
      className={`pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom)+0.25rem)] left-0 z-[310] size-[72px] ${
        mode !== 'home' ? (stage === 'out' ? 'companion-out' : 'companion-in') : ''
      }`}
    >
      {line && (
        <div className="absolute left-4 top-2 w-0">
          <SpeechBubble text={line} onDone={leave} align="left" />
        </div>
      )}
      <Mascot mascot={def.file} sleeping={isNight} foot={def.foot} tapCount={taps} />
      <button
        type="button"
        aria-label={`Parler avec ${def.name}`}
        onClick={() => {
          setTaps((t) => t + 1)
          say()
        }}
        className="pointer-events-auto absolute inset-[18%] rounded-full"
      />
    </div>
  )
}
