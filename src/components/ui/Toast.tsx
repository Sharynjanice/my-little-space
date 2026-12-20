import { create } from 'zustand'

/** Petite bulle d'info cosy (ex. « disponible à l'étape 4 »). */
const useToastStore = create<{ text: string | null; show: (t: string) => void }>((set) => {
  let timer: number | undefined
  return {
    text: null,
    show: (text) => {
      window.clearTimeout(timer)
      set({ text })
      timer = window.setTimeout(() => set({ text: null }), 2200)
    },
  }
})

export const toast = (text: string) => useToastStore.getState().show(text)

export function ToastHost() {
  const text = useToastStore((s) => s.text)
  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-50 flex justify-center px-6 transition-all duration-300 ${text ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
    >
      {text && <p className="paper-card px-4 py-2 text-center font-hand text-xl text-ink">{text}</p>}
    </div>
  )
}
