import { useState } from 'react'
import { Sheet } from '@/atelier/ui'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { localDay } from '@/rituals/data'
import { useProfileStore } from '@/store/useProfileStore'
import { FLOWERS, type FlowerId, type SharedGarden, type Spot } from './codec'
import { makePli, sendPli, type Sent } from './post'
import { spotGrowth, usePigeonStore } from './store'
import { Flower, FLOWER_NAMES } from './Plume'
import { ReceiveSheet, SentNote } from './Courrier'
import { useNavigate } from 'react-router'
import { useSettingsStore } from '@/store/useSettingsStore'
import { PLUME_VOICE } from './voice'

const inputCls = 'w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink outline-none select-text focus:border-accent'
const STAGE_LABEL = ['tout juste semée', 'une pousse', 'un bouton', 'presque ouverte', 'en fleur']

/** Un pot du jardin à deux : vide (on plante) ou fleuri (on arrose). */
function Pot({ spot, me, onTap }: { spot: Spot | null; me: string; onTap: () => void }) {
  const today = localDay()
  if (!spot)
    return (
      <button type="button" onClick={onTap} className="flex aspect-[4/5] flex-col items-center justify-end rounded-2xl bg-parchment/60 p-1 ring-1 ring-dashed ring-ink/15 active:scale-95" aria-label="Pot vide : planter une fleur">
        <svg viewBox="0 0 80 100" className="w-full opacity-60" aria-hidden>
          <path d="M24 72h32l-4 22H28z" fill="#c98b62" />
          <rect x="22" y="69" width="36" height="6" rx="2" fill="#b77a52" />
          <text x="40" y="52" textAnchor="middle" fontSize="20" fill="var(--mls-ink-soft)">+</text>
        </svg>
        <span className="font-hand text-sm text-ink-soft">planter</span>
      </button>
    )
  const g = spotGrowth(spot)
  const mine = spot.water[me]?.includes(today)
  return (
    <button type="button" onClick={onTap} className="flex aspect-[4/5] flex-col items-center justify-end rounded-2xl bg-parchment/60 p-1 ring-1 ring-ink/10 active:scale-95" aria-label={`${FLOWER_NAMES[spot.flower]}, ${STAGE_LABEL[g.stage]}${mine ? ', arrosée aujourd’hui' : ''}`}>
      <Flower id={spot.flower} stage={g.stage} className="w-full" />
      <span className="font-hand text-sm leading-tight text-ink-soft">{mine ? 'arrosée ✓' : 'à arroser'}</span>
    </button>
  )
}

function GardenView({ garden, onBack }: { garden: SharedGarden; onBack: () => void }) {
  const me = usePigeonStore((s) => s.me)
  const saveGarden = usePigeonStore((s) => s.saveGarden)
  const myName = useProfileStore((s) => s.name)?.trim() || 'moi'
  const [picking, setPicking] = useState<number | null>(null)
  const [detail, setDetail] = useState<number | null>(null)
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState<Sent | null>(null)
  const today = localDay()

  const plant = (i: number, flower: FlowerId) => {
    const spots = [...garden.spots]
    spots[i] = { flower, by: me, byName: myName, at: Date.now(), water: { [me]: [today] } }
    saveGarden({ ...garden, spots })
    setPicking(null)
    playSfx('pop')
    haptic.tap()
  }
  const water = (i: number) => {
    const s = garden.spots[i]
    if (!s || s.water[me]?.includes(today)) return
    const spots = [...garden.spots]
    spots[i] = { ...s, water: { ...s.water, [me]: [...(s.water[me] ?? []), today] } }
    saveGarden({ ...garden, spots })
    playSfx('chime')
    haptic.success()
    emitMascotEvent('watered')
  }
  const send = async () => {
    try {
      setSent(await sendPli(makePli({ kind: 'garden', note: note.trim() || undefined }, garden.friendName, garden)))
      setWriting(false)
      haptic.success()
    } catch {
      /* partage annulé */
    }
  }
  if (sent) return <SentNote kind="garden" sent={sent} to={garden.friendName} onDone={() => setSent(null)} />

  const spot = detail !== null ? garden.spots[detail] : null
  const g = spot ? spotGrowth(spot) : null
  return (
    <div className="space-y-3 pb-2">
      <button type="button" onClick={onBack} className="min-h-10 font-hand text-lg text-ink-soft">
        ‹ tous les jardins
      </button>
      <p className="font-serif text-[1.0625rem] leading-snug text-ink-soft">
        Avec <b className="text-ink">{garden.friendName}</b>. Chacun·e arrose de son côté, une fois par jour. Envoie des nouvelles pour que l’autre voie le jardin pousser.
        {!garden.friendId && ` ${garden.friendName} n’a encore rien renvoyé : dès que son pli arrive, colle-le avec « Recevoir un pli » et ses fleurs apparaîtront ici.`}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {garden.spots.map((s, i) => (
          <Pot key={i} spot={s} me={me} onTap={() => (s ? setDetail(i) : setPicking(i))} />
        ))}
      </div>

      {picking !== null && (
        <div className="rounded-2xl bg-parchment/70 p-3 ring-1 ring-ink/10">
          <p className="mb-2 font-hand text-lg text-accent">Quelle fleur planter ?</p>
          <div className="grid grid-cols-3 gap-2">
            {FLOWERS.map((f) => (
              <button key={f} type="button" onClick={() => plant(picking, f)} className="flex flex-col items-center rounded-xl bg-paper p-1 ring-1 ring-ink/10 active:scale-95">
                <Flower id={f} stage={4} className="h-16" />
                <span className="font-hand text-base text-ink">{FLOWER_NAMES[f]}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setPicking(null)} className="mt-1 min-h-10 w-full font-hand text-base text-ink-soft">
            plus tard
          </button>
        </div>
      )}

      {spot && g && detail !== null && (
        <div className="rounded-2xl bg-parchment/70 p-3 text-center ring-1 ring-ink/10">
          <p className="font-serif text-xl text-ink">
            {FLOWER_NAMES[spot.flower]} · {STAGE_LABEL[g.stage]}
          </p>
          <p className="font-hand text-base leading-snug text-ink-soft">
            plantée par {spot.by === me ? 'toi' : spot.byName} · arrosée {g.days} jour{g.days > 1 ? 's' : ''}
            {g.both ? ` · ${g.both} jour${g.both > 1 ? 's' : ''} ensemble ❀` : ''}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={!!spot.water[me]?.includes(today)} onClick={() => water(detail)} className="min-h-12 flex-[2] rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95 disabled:opacity-50">
              {spot.water[me]?.includes(today) ? 'Arrosée aujourd’hui' : 'Arroser'}
            </button>
            <button type="button" onClick={() => setDetail(null)} className="min-h-12 flex-1 rounded-full font-serif text-lg text-ink ring-1 ring-ink/15">
              OK
            </button>
          </div>
        </div>
      )}

      {writing ? (
        <div className="space-y-2">
          <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} placeholder="Un petit mot (facultatif)" className={inputCls} />
          <button type="button" onClick={send} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
            Confier à Plume
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setWriting(true)} className="min-h-12 w-full rounded-full font-serif text-lg text-ink ring-1 ring-ink/15 active:scale-95">
          🕊️ Envoyer des nouvelles à {garden.friendName}
        </button>
      )}
    </div>
  )
}

/** Serre : les jardins à deux, cultivés à distance au rythme des plis de Plume. */
export function GardenTwoSheet({ onClose }: { onClose: () => void }) {
  const voice = PLUME_VOICE[useSettingsStore((s) => s.theme)]
  const navigate = useNavigate()
  const [receive, setReceive] = useState(false)
  const gardens = usePigeonStore((s) => s.gardens)
  const newGarden = usePigeonStore((s) => s.newGarden)
  const [openId, setOpenId] = useState<string | null>(gardens.length === 1 ? gardens[0].id : null)
  const [name, setName] = useState('')
  const open = gardens.find((g) => g.id === openId)
  return (
    <Sheet title={open ? `Jardin avec ${open.friendName}` : 'Jardin à deux'} onClose={onClose} tall>
      {open ? (
        <GardenView garden={open} onBack={() => setOpenId(null)} />
      ) : (
        <div className="space-y-3 pb-2">
          <p className="font-serif text-[1.0625rem] leading-snug text-ink-soft">{voice.gardenIntro}</p>
          {gardens.map((g) => (
            <button key={g.id} type="button" onClick={() => setOpenId(g.id)} className="flex w-full items-center gap-3 rounded-2xl bg-parchment/70 p-2.5 text-left ring-1 ring-ink/10 active:scale-[.98]">
              <span className="flex shrink-0 -space-x-3">
                {g.spots.filter(Boolean).slice(0, 3).map((s, i) => (
                  <Flower key={i} id={s!.flower} stage={spotGrowth(s!).stage} className="h-12 w-10" />
                ))}
                {!g.spots.some(Boolean) && <span className="grid size-12 place-items-center font-serif text-2xl text-leaf">❀</span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-serif text-lg text-ink">Avec {g.friendName}</span>
                <span className="font-hand text-base text-ink-soft">
                  {g.spots.filter(Boolean).length} / 6 pots{g.friendId ? '' : ' · en attente de ses nouvelles'}
                </span>
              </span>
            </button>
          ))}
          <div className="rounded-2xl p-3 ring-1 ring-ink/10">
            <span className="mb-1 block font-hand text-lg text-accent">Un nouveau jardin avec…</span>
            <div className="flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} placeholder="Son prénom" className={inputCls} />
              <button
                type="button"
                disabled={!name.trim()}
                onClick={() => {
                  const g = newGarden(name.trim())
                  setName('')
                  setOpenId(g.id)
                  playSfx('pop')
                }}
                className="min-h-12 shrink-0 rounded-full bg-accent px-4 font-serif text-lg text-paper shadow-cozy disabled:opacity-50"
              >
                Créer
              </button>
            </div>
          </div>
        </div>
      )}
      {!open && (
        <button type="button" onClick={() => setReceive(true)} className="mb-2 min-h-12 w-full rounded-full font-serif text-lg text-ink ring-1 ring-ink/15 active:scale-95">
          🕊️ Recevoir un pli
        </button>
      )}
      {receive && <ReceiveSheet onClose={() => setReceive(false)} onOpenLetter={() => navigate('/b/bookshop/carnet?lettres=1')} />}
    </Sheet>
  )
}
