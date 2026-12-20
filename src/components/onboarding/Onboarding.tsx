import { useEffect, useMemo, useRef, useState } from 'react'
import { getItem } from '@/data/items'
import { Mascot } from '@/components/mascots/Mascot'
import { useProfileStore, displayName, type MascotId } from '@/store/useProfileStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useIsNight } from '@/hooks/useIsNight'
import { syncAmbience, playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { useBackHandler } from '@/platform/backButton'
import { getThemeAsset } from '@/theme/getThemeAsset'
import { ASSET_FILES, mascotFile } from '@/theme/assets'
import { THEMES } from '@/theme/themes'
import type { ThemeId } from '@/theme/types'

type Step =
  | { kind: 'hello'; text: string }
  | { kind: 'world'; text: string }
  | { kind: 'tour'; text: string }
  | { kind: 'sound'; text: string }
  | { kind: 'name'; text: string }
  | { kind: 'welcome'; text: string }

/** Ce que l'app sait faire, dans l'ordre où on le découvre */
const TOUR: { glyph: string; title: string; text: string; say: string }[] = [
  {
    glyph: '⌂',
    title: 'Ton village',
    text: 'Cinq lieux, chacun son carnet : recettes, lectures, souvenirs, dessins. Et une maison à toi, à décorer comme tu veux.',
    say: 'Touche une maison pour entrer. Le jour, la nuit, la pluie : le village vit avec toi.',
  },
  {
    glyph: '☀',
    title: 'Mon jour',
    text: 'Ta météo intérieure en un geste, une petite question du jour, et la vraie météo de ta ville sur la carte.',
    say: 'Il neige chez toi ? Il neige sur les toits du village aussi. Trop mignon.',
  },
  {
    glyph: '✿',
    title: 'Les visiteurs',
    text: 'Selon ce que tu écris, un petit animal vient toquer à ta porte. Joie, fatigue, nostalgie… chacun a le sien.',
    say: 'Tout est deviné sur ton téléphone. Personne d’autre ne lit, jamais.',
  },
  {
    glyph: '✉',
    title: 'Plume, le pigeon',
    text: 'Envoie une lettre, une recette ou un jardin à deux à quelqu’un que tu aimes. Sans compte, sans serveur.',
    say: 'Et tu peux même écrire à ton futur toi. Il ouvrira la lettre plus tard.',
  },
  {
    glyph: '♡',
    title: 'Pas ok ?',
    text: 'Un bouton refuge : respirer avec l’ours, des sons doux, et des numéros d’aide si besoin.',
    say: 'Les jours gris, c’est ok aussi. On est là.',
  },
  {
    glyph: '✦',
    title: 'Ton mois',
    text: 'À la fin du mois, un petit bilan tout joli à garder ou partager. Seulement des chiffres, jamais tes textes.',
    say: 'Tout reste sur ton téléphone. Promis juré.',
  },
]

const WORLDS: { id: ThemeId; line: string }[] = [
  { id: 'vintage', line: 'aquarelle sépia, rivière et vieux livres' },
  { id: 'sakura', line: 'cerisiers en fleurs et lanternes' },
  { id: 'mineral', line: 'pierre claire, calme et lumière douce' },
]

const COMPANIONS: MascotId[] = ['cat', 'bear']

/**
 * Première ouverture : la mascotte compagne fait visiter l'app.
 * Choix du compagnon et du monde (en direct sur la carte), tour des fonctions,
 * ambiance sonore, prénom, bienvenue.
 * mode 'returning' (données déjà présentes après une mise à jour) : tour des nouveautés + prénom.
 */
export function Onboarding({ mode }: { mode: 'full' | 'returning' }) {
  const { companion, name, setName, setCompanion, finishOnboarding } = useProfileStore()
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)
  const setAudio = useSettingsStore((s) => s.setAudio)
  const isNight = useIsNight()
  const def = getItem(companion)!
  const [draft, setDraft] = useState(name)
  const [i, setI] = useState(0)
  const [card, setCard] = useState(0)
  const [taps, setTaps] = useState(0)

  const steps: Step[] = useMemo(() => {
    const tour: Step = { kind: 'tour', text: TOUR[0].say }
    const ask: Step = { kind: 'name', text: 'Dernière chose : on t’appelle comment ? Prénom, surnom, ce que tu veux.' }
    const welcome: Step = {
      kind: 'welcome',
      text: `Bienvenue chez toi, ${displayName(name)} ✿ Fais comme chez toi… parce que c’est littéralement chez toi.`,
    }
    if (mode === 'returning')
      return [{ kind: 'hello', text: `Coucou ! Le village a beaucoup grandi pendant ton absence. Moi c’est ${def.name}, je te montre ?` }, tour, ask, welcome]
    return [
      { kind: 'hello', text: 'Coucou ! Bienvenue dans ton little space : un coin rien qu’à toi pour écrire, garder tes souvenirs et déco. Zéro pression. Qui t’accompagne ?' },
      { kind: 'world', text: 'Choisis ton monde. Tu pourras en changer quand tu veux dans les réglages.' },
      tour,
      { kind: 'sound', text: 'Un petit fond sonore cosy ? Des oiseaux le jour, des grillons la nuit.' },
      ask,
      welcome,
    ]
  }, [mode, def.name, name])

  const step = steps[i]
  const text = step.kind === 'tour' ? TOUR[card].say : step.text

  // texte qui s'écrit doucement ; un toucher l'affiche en entier
  const [shown, setShown] = useState(0)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => {
    setShown(0)
    timer.current = window.setInterval(() => setShown((n) => (n >= text.length ? n : n + 3)), 18)
    return () => window.clearInterval(timer.current)
  }, [text])

  const bump = () => {
    playSfx('tick')
    haptic.tap()
    setTaps((t) => t + 1)
  }
  const next = () => {
    bump()
    setI((n) => Math.min(n + 1, steps.length - 1))
  }
  const back = () => {
    if (step.kind === 'tour' && card > 0) return setCard(card - 1)
    if (i > 0) setI(i - 1)
  }
  const nextCard = () => {
    if (card < TOUR.length - 1) {
      bump()
      setCard(card + 1)
    } else next()
  }
  const finish = () => {
    playSfx('chime')
    haptic.success()
    finishOnboarding()
  }
  useBackHandler(true, () => back())

  const primary = 'min-h-12 whitespace-nowrap rounded-full bg-accent px-6 font-serif text-lg text-paper shadow-cozy active:scale-95'
  const secondary = 'min-h-12 rounded-full bg-paper px-6 font-serif text-lg text-ink ring-1 ring-ink/15 active:scale-95'
  const progress = (i + (step.kind === 'tour' ? card / TOUR.length : 0)) / (steps.length - 1)

  return (
    <div
      className="fixed inset-0 z-[700] flex flex-col justify-end bg-gradient-to-t from-ink/80 via-ink/35 to-ink/10"
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenue dans My Little Space"
    >
      {/* barre de progression + passer */}
      <div className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.5rem)] flex items-center gap-3 rounded-full bg-paper py-1 pl-4 pr-1 shadow-cozy">
        <span className="font-serif text-[1rem] text-ink">My Little Space</span>
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10"
          role="progressbar"
          aria-label="Avancement de la visite"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
        {step.kind !== 'welcome' ? (
          <button type="button" onClick={finish} className="min-h-11 rounded-full px-3 font-hand text-lg text-ink-soft">
            passer
          </button>
        ) : (
          <span className="min-h-11 w-2" />
        )}
      </div>

      <div className="mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {/* contenu de l'étape, au-dessus de la bulle */}
        <div key={`${i}-${step.kind === 'tour' ? card : ''}`} className="ob-in mb-3">
          {step.kind === 'world' && (
            <div role="radiogroup" aria-label="Mon monde" className="grid grid-cols-3 gap-2">
              {WORLDS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  role="radio"
                  aria-checked={theme === w.id}
                  onClick={() => {
                    setTheme(w.id)
                    bump()
                  }}
                  className={`overflow-hidden rounded-2xl bg-paper text-left shadow-cozy ring-2 transition active:scale-95 ${theme === w.id ? 'ring-accent' : 'ring-transparent'}`}
                >
                  <img src={getThemeAsset(w.id, 'map', ASSET_FILES.map.world)} alt="" className="aspect-[4/3] w-full object-cover" />
                  <span className="block px-2 pb-2 pt-1.5">
                    <span className="block font-serif text-[1rem] leading-tight text-ink">{THEMES[w.id].label}</span>
                    <span className="block text-[0.8125rem] leading-tight text-ink-soft">{w.line}</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {step.kind === 'tour' && (
            <div className="paper-card px-5 py-4">
              <div className="flex items-center gap-3">
                <span aria-hidden className="ob-pop grid size-12 shrink-0 place-items-center rounded-full bg-accent/15 font-serif text-2xl text-accent">
                  {TOUR[card].glyph}
                </span>
                <h2 className="font-serif text-[1.375rem] leading-tight text-ink">{TOUR[card].title}</h2>
              </div>
              <p className="mt-2 font-serif text-[1.0625rem] leading-snug text-ink">{TOUR[card].text}</p>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex gap-1.5" aria-label={`${card + 1} sur ${TOUR.length}`} role="img">
                  {TOUR.map((t, k) => (
                    <span key={t.title} className={`h-2 rounded-full transition-all duration-300 ${k === card ? 'w-5 bg-accent' : 'w-2 bg-ink/20'}`} />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {card > 0 && (
                    <button type="button" onClick={() => setCard(card - 1)} className="min-h-11 whitespace-nowrap px-1 font-hand text-lg text-ink-soft" aria-label="Carte précédente">
                      ←
                    </button>
                  )}
                  <button type="button" onClick={nextCard} className={primary}>
                    {card < TOUR.length - 1 ? 'Suivant' : 'Trop bien'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* bulle de la mascotte */}
        <div className="relative paper-card px-5 pb-4 pt-4" onClick={() => setShown(text.length)}>
          <p className="min-h-[3em] font-hand text-[1.3125rem] leading-snug text-ink" aria-live="polite">
            {text.slice(0, shown)}
            <span className="opacity-0">{text.slice(shown)}</span>
          </p>

          {step.kind !== 'tour' && (
            <div className="mt-3">
              {step.kind === 'hello' && mode === 'full' && (
                <div className="flex flex-wrap items-center gap-2">
                  <div role="radiogroup" aria-label="Ma mascotte compagne" className="flex gap-2">
                    {COMPANIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={companion === m}
                        aria-label={getItem(m)?.name}
                        onClick={() => {
                          setCompanion(m)
                          bump()
                        }}
                        className={`grid size-14 place-items-center rounded-2xl bg-parchment ring-2 transition active:scale-95 ${companion === m ? 'ring-accent' : 'ring-transparent'}`}
                      >
                        <img src={getThemeAsset(theme, 'mascots', mascotFile(m, false))} alt="" className="size-12 object-contain" />
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={next} className={primary}>
                    C’est parti
                  </button>
                </div>
              )}
              {step.kind === 'hello' && mode === 'returning' && (
                <button type="button" onClick={next} className={primary}>
                  Montre-moi
                </button>
              )}
              {step.kind === 'world' && (
                <button type="button" onClick={next} className={primary}>
                  Celui-là
                </button>
              )}
              {step.kind === 'sound' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAudio({ ambience: true })
                      syncAmbience(isNight) // ce toucher autorise le son
                      next()
                    }}
                    className={primary}
                  >
                    Oui, carrément
                  </button>
                  <button type="button" onClick={next} className={secondary}>
                    Plus tard
                  </button>
                </div>
              )}
              {step.kind === 'name' && (
                <form
                  className="flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    setName(draft)
                    next()
                  }}
                >
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={30}
                    placeholder="Ton prénom"
                    aria-label="Ton prénom ou surnom"
                    className="min-h-12 min-w-0 flex-1 rounded-full border border-ink/20 bg-paper px-5 font-serif text-[1.1875rem] text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 select-text"
                  />
                  <button type="submit" disabled={!draft.trim()} className={`${primary} disabled:opacity-40`}>
                    C’est moi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setName('')
                      next()
                    }}
                    className="min-h-11 w-full text-left font-hand text-lg text-ink-soft underline decoration-dotted"
                  >
                    je préfère pas dire
                  </button>
                </form>
              )}
              {step.kind === 'welcome' && (
                <>
                  <p className="mb-3 font-serif text-[0.9375rem] leading-snug text-ink-soft">
                    Astuce : touche le titre de la carte pour les réglages, la sauvegarde et « Confort &amp; accessibilité » (taille du texte, animations, contraste).
                  </p>
                  <button type="button" onClick={finish} className={primary}>
                    Entrer dans le village
                  </button>
                </>
              )}
            </div>
          )}
          <span aria-hidden className="absolute -bottom-[9px] left-16 size-4 rotate-45 border-b border-r border-ink/15 bg-paper" />
        </div>
        <div className="relative mt-1 size-32">
          <Mascot mascot={def.file} sleeping={false} foot={def.foot} tapCount={taps} />
        </div>
      </div>
    </div>
  )
}
