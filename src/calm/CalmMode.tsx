import { useEffect, useRef, useState } from "react";
import { useCalmStore } from "./store";
import {
  CALM_BYE,
  CALM_HELLO,
  CALM_HUG,
  CALM_LINES,
  CALM_REACH_OUT,
} from "./lines";
import { setCalmActive, startCalmSound, type CalmSound } from "@/lib/audio";
import { haptic } from "@/lib/haptics";
import { useBackHandler } from "@/platform/backButton";
import { useThemeAsset } from "@/theme/useThemeAsset";
import { mascotFile } from "@/theme/assets";

const SOUNDS: { id: CalmSound | "none"; label: string }[] = [
  { id: "rain", label: "Pluie" },
  { id: "fire", label: "Feu" },
  { id: "waves", label: "Vagues" },
  { id: "hum", label: "Note douce" },
  { id: "none", label: "Silence" },
];
const IN = 4000;
const OUT = 6000;
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Respiration guidée très simple : 4 s pour inspirer, 6 s pour souffler. */
function useBreath(on: boolean) {
  const [phase, setPhase] = useState<"in" | "out">("in");
  useEffect(() => {
    if (!on) return;
    let t = 0;
    const loop = (p: "in" | "out") => {
      setPhase(p);
      t = window.setTimeout(
        () => loop(p === "in" ? "out" : "in"),
        p === "in" ? IN : OUT
      );
    };
    loop("in");
    return () => window.clearTimeout(t);
  }, [on]);
  return phase;
}

/**
 * Mode « je suis pas ok » : une lumière douce qui respire, un son apaisant,
 * et l'ours qui vient s'asseoir. Rien à écrire, rien n'est enregistré.
 */
export function CalmMode() {
  const { open, setOpen, sound, breathe, setPrefs } = useCalmStore();
  if (!open) return null;
  return (
    <CalmScreen
      onClose={() => setOpen(false)}
      sound={sound}
      breathe={breathe}
      setPrefs={setPrefs}
    />
  );
}

function CalmScreen({
  onClose,
  sound,
  breathe,
  setPrefs,
}: {
  onClose: () => void;
  sound: CalmSound | "none";
  breathe: boolean;
  setPrefs: (p: { sound?: CalmSound | "none"; breathe?: boolean }) => void;
}) {
  const asset = useThemeAsset();
  const [line, setLine] = useState(() => pick(CALM_HELLO));
  const [hug, setHug] = useState(0);
  const [help, setHelp] = useState(false);
  const [controls, setControls] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const phase = useBreath(breathe);
  const bag = useRef<string[]>([]);
  const reached = useRef(false);
  const idle = useRef(0);

  const close = () => {
    if (leaving) return;
    setLeaving(true);
    setLine(pick(CALM_BYE));
    window.setTimeout(onClose, 1600);
  };
  useBackHandler(true, close);

  useEffect(() => {
    setCalmActive(true);
    return () => setCalmActive(false);
  }, []);

  // son choisi (fondu), coupé en sortant
  useEffect(() => {
    if (sound === "none") return;
    return startCalmSound(sound);
  }, [sound]);

  // l'ours parle lentement, sans jamais répéter tant qu'il reste des phrases
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => {
      if (!reached.current && Date.now() - started > 4 * 60_000) {
        reached.current = true;
        setLine(CALM_REACH_OUT);
        return;
      }
      if (!bag.current.length)
        bag.current = [...CALM_LINES].sort(() => Math.random() - 0.5);
      setLine(bag.current.pop()!);
    }, 22_000);
    return () => window.clearInterval(id);
  }, []);

  // les réglages s'effacent pour ne laisser que la lumière ; un toucher les ramène
  const wake = () => {
    setControls(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setControls(false), 8000);
  };
  useEffect(() => {
    idle.current = window.setTimeout(() => setControls(false), 8000);
    return () => window.clearTimeout(idle.current);
  }, []);

  const doHug = () => {
    setHug((h) => h + 1);
    setLine(pick(CALM_HUG));
    haptic.success();
    wake();
  };

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Moment doux avec l’ours"
      onPointerDown={wake}
      className={`calm fixed inset-0 z-[900] overflow-hidden ${
        leaving ? "calm-leave" : "calm-enter"
      }`}
      data-keep-chrome
    >
      <div
        className={`calm-glow keep-motion ${
          breathe
            ? phase === "in"
              ? "calm-glow-in"
              : "calm-glow-out"
            : "calm-glow-idle"
        }`}
        aria-hidden
      />

      <button
        type="button"
        onClick={close}
        className={`absolute right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 min-h-11 rounded-full bg-white/10 px-4 font-hand text-lg text-[#f6e9d6] transition-opacity duration-700 ${
          controls ? "opacity-100" : "opacity-30"
        }`}
      >
        Revenir au village
      </button>

      {help && (
        // la fiche d'aide passe au-dessus de tout (ours, sons, réglages) et défile si le texte est grand
        <div className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4rem)] bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 flex justify-center overflow-y-auto px-4">
          <div role="region" aria-label="Numéros d’aide" className="calm-line h-max w-full max-w-[24rem] rounded-2xl bg-[#2a1d18]/95 p-5 text-left font-serif text-[1.0625rem] leading-snug text-[#fbf1e2] shadow-cozy ring-1 ring-[#f3d9b1]/25">
            <p className="mb-2">
              Tu n’as pas à porter ça seul·e. Des personnes écoutent,
              gratuitement, en France :
            </p>
            <p className="mb-1">
              <a href="tel:3114" className="text-lg underline">
                3114
              </a>{" "}
              · 24 h/24, si tu as des idées noires ou t’inquiètes pour quelqu’un
            </p>
            <p className="mb-1">
              <a href="tel:0800235236" className="text-lg underline">
                0 800 235 236
              </a>{" "}
              · Fil Santé Jeunes, pour les 12-25 ans
            </p>
            <p>
              En danger immédiat :{" "}
              <a href="tel:112" className="text-lg underline">
                112
              </a>
            </p>
            <button
              type="button"
              onClick={() => setHelp(false)}
              className="mt-3 min-h-11 font-hand text-lg text-[#f3d9b1] underline"
            >
              fermer
            </button>
          </div>
        </div>
      )}

      <div className={`absolute inset-x-0 top-[16%] flex flex-col items-center px-6 text-center transition-opacity ${help ? 'opacity-0' : ''}`} aria-hidden={help || undefined}>
            <p
              key={line}
              aria-live="polite"
              className="calm-line max-w-[22rem] font-serif text-[1.375rem] leading-snug text-[#fbf1e2]"
            >
              {line}
            </p>
            {breathe && (
              <p
                aria-hidden
                className="mt-5 font-hand text-xl text-[#f3d9b1]/80 transition-opacity duration-1000"
              >
                {phase === "in" ? "inspire…" : "souffle…"}
              </p>
            )}
      </div>

      <button
        type="button"
        onClick={doHug}
        aria-label="Faire un câlin à l’ours"
        hidden={help}
        className="calm-bear absolute bottom-[24%] left-1/2 w-[min(58vw,15rem)] -translate-x-1/2"
      >
        <img
          key={hug}
          src={asset("mascots", mascotFile("bear", false))}
          alt=""
          draggable={false}
          className={`w-full select-none ${hug ? "calm-hug" : ""}`}
        />
        {hug > 0 && (
          <span
            key={`h${hug}`}
            aria-hidden
            className="calm-heart absolute left-1/2 top-[8%] font-serif text-3xl text-[#f2a7bd]"
          >
            ♥
          </span>
        )}
      </button>

      <div
        className={`absolute inset-x-0 bottom-0 space-y-2 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] transition-opacity duration-700 ${
          controls ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={doHug}
            className="min-h-11 rounded-full bg-[#f3d9b1]/90 px-5 font-serif text-lg text-[#3b2a22] shadow-cozy active:scale-95"
          >
            Un câlin
          </button>
        </div>
        <div
          className="flex flex-wrap justify-center gap-1.5"
          role="radiogroup"
          aria-label="Son"
        >
          {SOUNDS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={sound === s.id}
              onClick={() => setPrefs({ sound: s.id })}
              className={`min-h-11 rounded-full px-3.5 font-hand text-lg transition-colors ${
                sound === s.id
                  ? "bg-[#f3d9b1]/25 text-[#fbf1e2] ring-1 ring-[#f3d9b1]/60"
                  : "text-[#f6e9d6]/70"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <label className="flex min-h-11 items-center gap-2 font-hand text-lg text-[#f6e9d6]/80">
            <input
              type="checkbox"
              role="switch"
              checked={breathe}
              onChange={(e) => setPrefs({ breathe: e.target.checked })}
              className="switch"
            />
            respirer avec l’ours
          </label>
          <button
            type="button"
            onClick={() => setHelp((h) => !h)}
            aria-expanded={help}
            className="min-h-11 font-hand text-lg text-[#f6e9d6]/80 underline"
          >
            parler à quelqu’un
          </button>
        </div>
      </div>
    </div>
  );
}
