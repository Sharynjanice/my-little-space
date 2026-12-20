import { PRIVACY, PRIVACY_UPDATED } from '@/data/privacy'

/** Regroupe les lignes « • » consécutives en listes. */
function blocks(lines: string[]) {
  const out: (string | string[])[] = []
  for (const l of lines) {
    if (!l.startsWith('• ')) out.push(l)
    else if (Array.isArray(out.at(-1))) (out.at(-1) as string[]).push(l.slice(2))
    else out.push([l.slice(2)])
  }
  return out
}

/**
 * Politique de confidentialité affichée dans l'app. Même texte que la page publique
 * public/privacy.html (régénérée depuis src/data/privacy.ts par `npm run privacy`).
 */
export function PrivacyText() {
  const p = 'font-serif text-[1.0625rem] leading-relaxed text-ink'
  return (
    <div className="space-y-4 pb-4">
      <p className="font-hand text-base text-ink-soft">Dernière mise à jour : {PRIVACY_UPDATED}</p>
      {PRIVACY.map((s) => (
        <section key={s.title}>
          <h3 className="mb-1 font-serif text-xl font-semibold text-ink">{s.title}</h3>
          <div className="space-y-2">
            {blocks(s.body).map((b, i) =>
              Array.isArray(b) ? (
                <ul key={i} className="list-disc space-y-1 pl-5">
                  {b.map((x) => (
                    <li key={x} className={p}>
                      {x}
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={i} className={p}>
                  {b}
                </p>
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
