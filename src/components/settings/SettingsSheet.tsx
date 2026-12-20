import { resetPerfDetection } from '@/a11y/perf'
import { useRef, useState } from 'react'
import { useModal } from '@/a11y/useModal'
import { eraseEverything, exportBackup, readBackup, restoreBackup, type BackupSummary } from '@/lib/backup'
import { A11Y_DEFAULT, useSettingsStore, type DayNightMode } from '@/store/useSettingsStore'
import { useBackHandler } from '@/platform/backButton'
import { IconButton } from '@/components/ui/IconButton'
import { toast } from '@/components/ui/Toast'
import { PrivacyText } from './PrivacyText'
import { useProfileStore, type MascotId } from '@/store/useProfileStore'
import { useProgressStore } from '@/store/useProgressStore'
import { getItem } from '@/data/items'
import { ASSET_FILES, mascotFile } from '@/theme/assets'
import { getThemeAsset } from '@/theme/getThemeAsset'
import { THEMES } from '@/theme/themes'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'

const MODES: { mode: DayNightMode; label: string }[] = [
  { mode: 'auto', label: 'Auto' },
  { mode: 'day', label: 'Jour' },
  { mode: 'night', label: 'Nuit' },
]
const LABELS: Record<string, [string, string]> = { recipes: ['recette', 'recettes'], readings: ['livre', 'livres'], memories: ['souvenir', 'souvenirs'], board: ['carte du moodboard', 'cartes du moodboard'], creations: ['création', 'créations'], days: ['journée', 'journées'], letters: ['lettre', 'lettres'], mail: ['pli', 'plis'] }

/** « Mon carnet de bord » : sauvegarde, jour/nuit, confidentialité, version. */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const mode = useSettingsStore((s) => s.dayNightMode)
  const setMode = useSettingsStore((s) => s.setDayNightMode)
  const [busy, setBusy] = useState<string | null>(null)
  const [pending, setPending] = useState<BackupSummary | null>(null)
  const [privacy, setPrivacy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const profile = useProfileStore()
  const [nameDraft, setNameDraft] = useState(profile.name)
  const unlocked = useProgressStore((s) => s.unlocked)
  const audio = useSettingsStore()
  const asset = useThemeAsset()
  const mascots = (['cat', 'bear', 'mushroom', 'ghost'] as MascotId[]).filter((m) => unlocked.includes(m))
  useBackHandler(true, () => (privacy ? setPrivacy(false) : pending ? setPending(null) : onClose()))

  const doExport = async () => {
    setBusy('Préparation de la sauvegarde…')
    try {
      const size = await exportBackup()
      toast(`Sauvegarde prête (${(size / 1024 / 1024).toFixed(1)} Mo) ✿`)
    } catch {
      toast('La sauvegarde a échoué, réessaie')
    } finally {
      setBusy(null)
    }
  }
  const onPick = async (f?: File) => {
    if (!f) return
    try {
      setPending(await readBackup(f))
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const doRestore = async () => {
    if (!pending) return
    setBusy('Restauration…')
    try {
      await restoreBackup(pending)
    } catch {
      setBusy(null)
      toast('La restauration a échoué : tes données actuelles n’ont pas été modifiées')
    }
  }

  const h2 = 'mb-2 font-hand text-2xl text-accent'
  const modal = useModal('Mon carnet de bord')
  const btn = 'min-h-12 rounded-full px-5 font-serif text-lg shadow-cozy active:scale-95 disabled:opacity-50'

  return (
    <div {...modal} className="fixed inset-0 z-[500] flex flex-col justify-end outline-none">
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <section className="sheet-enter relative max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-paper px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3 shadow-cozy">
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-ink/15" />
        <header className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink">{privacy ? 'Confidentialité' : 'Mon carnet de bord'}</h2>
          <IconButton icon="close" label="Fermer" onClick={privacy ? () => setPrivacy(false) : onClose} />
        </header>

        {privacy ? (
          <PrivacyText />
        ) : (
          <div className="space-y-7">
            <section>
              <h3 className={h2}>Moi</h3>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  profile.setName(nameDraft)
                  toast(nameDraft.trim() ? `Enchanté·e, ${nameDraft.trim()} ✿` : 'Ok, on t’appellera « toi » ✿')
                }}
              >
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={30}
                  placeholder="Ton prénom ou surnom"
                  aria-label="Prénom ou surnom"
                  className="min-h-12 min-w-0 flex-1 rounded-full border border-ink/20 bg-paper px-4 font-serif text-[1.125rem] text-ink outline-none focus:border-accent select-text"
                />
                <button type="submit" disabled={nameDraft.trim() === profile.name} className={`${btn} bg-accent text-paper`}>
                  OK
                </button>
              </form>
              <p className="mb-2 mt-4 font-serif text-[1.0625rem] text-ink-soft">Ma mascotte compagne</p>
              <div role="radiogroup" className="flex flex-wrap gap-2">
                {mascots.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={profile.companion === m}
                    aria-label={getItem(m)?.name}
                    onClick={() => {
                      profile.setCompanion(m)
                      playSfx('pop')
                    }}
                    className={`grid size-16 place-items-center rounded-2xl bg-parchment ring-2 transition ${profile.companion === m ? 'ring-accent' : 'ring-transparent'}`}
                  >
                    <img src={asset('mascots', mascotFile(m, false))} alt="" className="size-14 object-contain" />
                  </button>
                ))}
              </div>
              <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
                <span className="leading-tight">
                  <span className="block font-serif text-lg text-ink">Petites visites</span>
                  <span className="font-hand text-base text-ink-soft">ta mascotte passe parfois te dire un mot dans les lieux</span>
                </span>
                <input type="checkbox" role="switch" checked={audio.mascotVisits} onChange={(e) => audio.setAudio({ mascotVisits: e.target.checked })} className="switch" />
              </label>
              <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
                <span className="leading-tight">
                  <span className="block font-serif text-lg text-ink">Ma météo sur la carte</span>
                  <span className="font-hand text-base text-ink-soft">le ciel du village suit ta météo intérieure du jour</span>
                </span>
                <input type="checkbox" role="switch" checked={audio.moodOnMap !== false} onChange={(e) => audio.setAudio({ moodOnMap: e.target.checked })} className="switch" />
              </label>
              <button type="button" onClick={() => { profile.replayOnboarding(); onClose() }} className="mt-3 min-h-11 font-hand text-lg text-ink underline decoration-dotted">
                revoir l’intro
              </button>
            </section>

            <section>
              <h3 className={h2}>Thème</h3>
              <div role="radiogroup" aria-label="Thème" className="grid grid-cols-3 gap-2">
                {Object.values(THEMES).map((t) => {
                  const on = audio.theme === t.id
                  const soon = t.status !== 'available'
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={soon}
                      onClick={() => {
                        if (t.id !== audio.theme) emitMascotEvent('themeChanged')
                        audio.setTheme(t.id)
                        playSfx('chime')
                        haptic.select()
                      }}
                      className={`overflow-hidden rounded-2xl bg-parchment text-left ring-2 transition active:scale-95 disabled:opacity-60 ${on ? 'ring-accent' : 'ring-transparent'}`}
                    >
                      {soon ? (
                        <span className="grid aspect-[4/3] place-items-center bg-ink/10 font-hand text-lg text-ink-soft">bientôt</span>
                      ) : (
                        <img src={getThemeAsset(t.id, 'map', ASSET_FILES.map.world)} alt="" className="aspect-[4/3] w-full object-cover" />
                      )}
                      <span className="block px-2 py-1 font-serif text-[0.9375rem] leading-tight text-ink">{t.label}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <A11ySettings h2={h2} />

            <section>
              <h3 className={h2}>Son & vibrations</h3>
              <div className="space-y-2">
                {(
                  [
                    ['ambience', 'Ambiance sonore', 'oiseaux le jour, grillons la nuit'],
                    ['sfx', 'Petits bruitages', 'bulles, pages, clochettes'],
                    ['haptics', 'Vibrations légères', ''],
                  ] as const
                ).map(([k, label, hint]) => (
                  <label key={k} className="flex min-h-12 items-center justify-between gap-3">
                    <span className="leading-tight">
                      <span className="block font-serif text-lg text-ink">{label}</span>
                      {hint && <span className="font-hand text-base text-ink-soft">{hint}</span>}
                    </span>
                    <input type="checkbox" role="switch" checked={audio[k]} onChange={(e) => audio.setAudio({ [k]: e.target.checked })} className="switch" />
                  </label>
                ))}
                {audio.ambience && (
                  <label className="flex items-center gap-3">
                    <span className="font-hand text-lg text-ink-soft">volume</span>
                    <input type="range" min={0.1} max={1} step={0.05} value={audio.ambienceVolume} onChange={(e) => audio.setAudio({ ambienceVolume: +e.target.value })} className="flex-1 accent-[var(--mls-accent)]" />
                  </label>
                )}
                <p className="font-hand text-base text-ink-soft">Le son passe même en mode silencieux sur Android : baisse le volume « média » si besoin.</p>
              </div>
            </section>

            <section>
              <h3 className={h2}>Sauvegarde</h3>
              <p className="mb-3 font-serif text-[1.0625rem] leading-snug text-ink-soft">
                Tout est rangé sur ce téléphone. Crée une sauvegarde de temps en temps (carnets, photos, dessins, Maison) et garde-la dans
                Drive ou sur ton ordinateur : elle te permettra de tout retrouver sur un nouvel appareil.
              </p>
              {busy ? (
                <p className="animate-pulse font-hand text-xl text-ink">{busy}</p>
              ) : pending ? (
                <div className="rounded-2xl bg-parchment p-4 ring-1 ring-ink/10">
                  <p className="font-serif text-lg text-ink">
                    Sauvegarde du {pending.exportedAt ? new Date(pending.exportedAt).toLocaleDateString('fr-FR', { dateStyle: 'long' }) : '?'}
                  </p>
                  <p className="font-hand text-lg text-ink-soft">
                    {Object.entries(LABELS)
                      .map(([k, [one, many]]) => { const n = pending.counts[k] ?? 0; return `${n} ${n > 1 ? many : one}` })
                      .join(' · ')}
                  </p>
                  <p className="mt-2 font-serif text-[1.0625rem] text-accent">Elle remplacera toutes les données actuelles de l’app.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={doRestore} className={`${btn} bg-accent text-paper`}>Restaurer</button>
                    <button type="button" onClick={() => setPending(null)} className={`${btn} bg-paper text-ink`}>Annuler</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={doExport} className={`${btn} bg-accent text-paper`}>Créer une sauvegarde</button>
                  <button type="button" onClick={() => file.current?.click()} className={`${btn} bg-paper text-ink ring-1 ring-ink/15`}>Restaurer…</button>
                  <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = '' }} />
                </div>
              )}
            </section>

            <section>
              <h3 className={h2}>Jour & nuit</h3>
              <div role="radiogroup" className="flex w-fit gap-1 rounded-full bg-parchment p-1">
                {MODES.map((m) => (
                  <button key={m.mode} type="button" role="radio" aria-checked={mode === m.mode} onClick={() => setMode(m.mode)} className={`min-h-11 rounded-full px-5 font-serif text-lg ${mode === m.mode ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}>
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 font-hand text-lg text-ink-soft">Auto : nuit de 19 h à 7 h</p>
            </section>

            <section>
              <h3 className={h2}>À propos</h3>
              <button type="button" onClick={() => setPrivacy(true)} className="min-h-11 font-serif text-lg text-ink underline decoration-dotted">
                Politique de confidentialité
              </button>
              <p className="mt-2 font-hand text-lg text-ink-soft">My Little Space · version {__APP_VERSION__}</p>
              <EraseAll />
            </section>
          </div>
        )}
      </section>
    </div>
  )
}

/** Effacer toutes mes données (deux confirmations, rien ne part sans le vouloir). */
function EraseAll() {
  const [step, setStep] = useState(0)
  const btn = 'min-h-11 rounded-full px-4 font-serif text-lg'
  if (step === 0)
    return (
      <button type="button" onClick={() => setStep(1)} className="mt-3 min-h-11 font-serif text-lg text-accent underline decoration-dotted">
        Effacer toutes mes données
      </button>
    )
  return (
    <div role="alertdialog" aria-labelledby="erase-title" aria-describedby="erase-desc" className="mt-3 rounded-2xl bg-parchment p-4 ring-1 ring-accent/40">
      <p id="erase-title" className="font-serif text-lg font-semibold text-ink">
        {step === 1 ? 'Tout effacer de ce téléphone ?' : 'Vraiment ? C’est définitif.'}
      </p>
      <p id="erase-desc" className="font-serif text-[1.0625rem] leading-snug text-ink-soft">
        Carnets, photos, créations, lettres, Maison et réglages seront supprimés. Crée une sauvegarde avant si tu veux les garder.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => (step === 1 ? setStep(2) : void eraseEverything())} className={`${btn} bg-accent text-paper`}>
          {step === 1 ? 'Oui, continuer' : 'Tout effacer'}
        </button>
        <button type="button" autoFocus onClick={() => setStep(0)} className={`${btn} bg-paper text-ink ring-1 ring-ink/15`}>
          Annuler
        </button>
      </div>
    </div>
  )
}

const PERFS: { v: 'auto' | 'lite' | 'full'; label: string }[] = [
  { v: 'auto', label: 'Auto' },
  { v: 'lite', label: 'Léger' },
  { v: 'full', label: 'Complet' },
]

const SCALES: { v: 'auto' | number; label: string }[] = [
  { v: 'auto', label: 'Auto' },
  { v: 1, label: 'A' },
  { v: 1.15, label: 'A+' },
  { v: 1.3, label: 'A++' },
  { v: 1.5, label: 'A+++' },
]

/** Confort & accessibilité : taille du texte, animations, boutons visibles, contraste. */
function A11ySettings({ h2 }: { h2: string }) {
  const a = useSettingsStore((st) => st.a11y ?? A11Y_DEFAULT)
  const set = useSettingsStore((st) => st.setA11y)
  const row = 'flex min-h-12 items-center justify-between gap-3'
  return (
    <section>
      <h3 className={h2}>Confort & accessibilité</h3>
      <div className="space-y-2">
        <div>
          <p id="a11y-size" className="font-serif text-lg text-ink">
            Taille du texte
          </p>
          <div role="radiogroup" aria-labelledby="a11y-size" className="mt-1 flex w-fit flex-wrap gap-1 rounded-full bg-parchment p-1">
            {SCALES.map((o) => (
              <button
                key={String(o.v)}
                type="button"
                role="radio"
                aria-checked={a.textScale === o.v}
                aria-label={o.v === 'auto' ? 'Comme sur mon téléphone' : `${Math.round((o.v as number) * 100)} %`}
                onClick={() => set({ textScale: o.v })}
                className={`min-h-11 min-w-11 rounded-full px-3 font-serif text-lg ${a.textScale === o.v ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="mt-1 font-hand text-base text-ink-soft">Auto suit la taille du texte réglée dans Android.</p>
        </div>
        <label className={row}>
          <span className="leading-tight">
            <span className="block font-serif text-lg text-ink">Réduire les animations</span>
            <span className="font-hand text-base text-ink-soft">météo, eau et transitions figées</span>
          </span>
          <input type="checkbox" role="switch" checked={a.reduceMotion === true || (a.reduceMotion === 'auto' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)} onChange={(e) => set({ reduceMotion: e.target.checked })} className="switch" />
        </label>
        <div>
          <p id="a11y-perf" className="font-serif text-lg text-ink">
            Décor animé
          </p>
          <div role="radiogroup" aria-labelledby="a11y-perf" className="mt-1 flex w-fit flex-wrap gap-1 rounded-full bg-parchment p-1">
            {PERFS.map((o) => (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={(a.perf ?? 'auto') === o.v}
                onClick={() => {
                  if (o.v !== 'lite') resetPerfDetection()
                  set({ perf: o.v })
                }}
                className={`min-h-11 rounded-full px-3 font-serif text-lg ${(a.perf ?? 'auto') === o.v ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="mt-1 font-hand text-base text-ink-soft">Léger : l'eau, les nuages et les mascottes bougent moins, l'app reste fluide et la batterie dure plus. Auto passe en léger si le téléphone peine.</p>
        </div>
        <label className={row}>
          <span className="leading-tight">
            <span className="block font-serif text-lg text-ink">Boutons toujours visibles</span>
            <span className="font-hand text-base text-ink-soft">ils ne s’effacent plus au bout de quelques secondes</span>
          </span>
          <input type="checkbox" role="switch" checked={a.keepChrome} onChange={(e) => set({ keepChrome: e.target.checked })} className="switch" />
        </label>
        <label className={row}>
          <span className="leading-tight">
            <span className="block font-serif text-lg text-ink">Texte plus contrasté</span>
            <span className="font-hand text-base text-ink-soft">les petits textes passent en encre foncée</span>
          </span>
          <input type="checkbox" role="switch" checked={a.strongContrast} onChange={(e) => set({ strongContrast: e.target.checked })} className="switch" />
        </label>
      </div>
    </section>
  )
}
