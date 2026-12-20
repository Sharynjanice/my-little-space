/**
 * Optimise les assets bruts d'un thème et les range par catégorie.
 *
 *   assets-src/<theme>/*.png|jpeg   (fichiers HD tels que livrés, à plat)
 *        ↓
 *   public/themes/<theme>/<categorie>/<nom>.webp
 *
 * Usage : npm run assets            (tous les thèmes présents dans assets-src/)
 *         npm run assets -- vintage (un seul thème)
 *
 * Les noms de fichiers restent identiques d'un thème à l'autre : seul le dossier change.
 */
import { readdir, mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SRC = 'assets-src'
const OUT = process.env.ASSETS_OUT || 'public/themes'

// préfixe du nom de fichier → catégorie + largeur max + qualité WebP
// Réglés pour un téléphone : au-delà, l'œil ne voit pas la différence sur ces aquarelles, mais l'appli pèse le double.
const RULES = [
  { prefix: 'map-', category: 'map', box: 2048, quality: 70 },
  { prefix: 'building-', category: 'buildings', width: 768, quality: 78 },
  { prefix: 'interior-', category: 'interiors', box: 1800, quality: 66 },
  { prefix: 'mascot-', category: 'mascots', width: 640, quality: 80 },
  { prefix: 'furniture-', category: 'furniture', width: 640, quality: 80 },
  { prefix: 'decor-', category: 'decor', width: 640, quality: 80 },
  { prefix: 'ui-', category: 'ui', width: 192, quality: 90 },
  { prefix: 'visitor-', category: 'visitors', width: 640, quality: 80 },
]

/**
 * Noms livrés par l'illustratrice → noms attendus par le code (identiques pour tous les thèmes).
 * Chaque règle : [motif, remplacement] appliquée au nom de fichier source.
 */
const RENAMES = {
  sakura: [
    [/^map-clairieres\./, 'map-world.'],
    [/^building-bakery\./, 'building-bakery-cafe.'],
    [/^building-studio\./, 'building-atelier.'],
    [/^interior-studio-/, 'interior-atelier-'],
    [/^mascot-(\w+)-awake\./, 'mascot-$1.'],
    [/^decor-armchair\./, 'furniture-armchair.'],
    [/^decor-pillows\./, 'decor-cushions.'],
    [/^decor-frame\./, 'decor-framed-art.'],
  ],
  mineral: [
    [/^map_sanctuaire\./, 'map-world.'],
    [/^batiment_01_maison_\w+\./, 'building-cottage.'],
    [/^batiment_02_salon_the_\w+\./, 'building-bakery-cafe.'],
    [/^batiment_03_bibliotheque_\w+\./, 'building-bookshop.'],
    [/^batiment_04_serre_\w+\./, 'building-greenhouse.'],
    [/^batiment_05_atelier_\w+\./, 'building-atelier.'],
    [/^interieur_01_maison_(jour|nuit)\./, 'interior-cottage-$1.'],
    [/^interieur_02_salon_the_(jour|nuit)\./, 'interior-bakery-$1.'],
    [/^interieur_03_bibliotheque_(jour|nuit)\./, 'interior-bookshop-$1.'],
    [/^interieur_04_serre_(jour|nuit)\./, 'interior-greenhouse-$1.'],
    [/^interieur_05_atelier_(jour|nuit)\./, 'interior-atelier-$1.'],
    [/^(interior-\w+)-jour\./, '$1-day.'],
    [/^(interior-\w+)-nuit\./, '$1-night.'],
    [/^deco_01_fontaine_travertin\./, 'decor-fountain.'],
    [/^deco_02_lanterne_papier_plisse\./, 'decor-paper-lamp.'],
    [/^deco_03_vase_gres_olivier\./, 'decor-stoneware-vase.'],
    [/^deco_04_paravent_rotin\./, 'decor-rattan-screen.'],
    [/^deco_05_bruleur_encens_laiton\./, 'decor-incense.'],
    [/^deco_06_mobile_laiton_pierre\./, 'decor-brass-mobile.'],
    [/^deco_07_miroir_organique_platre\./, 'decor-organic-mirror.'],
    [/^deco_09_bougies_sculpturales\./, 'decor-candles.'],
    [/^deco_10_carillon_ceramique\./, 'decor-wind-chime.'],
    [/^deco_11_porte_revues_cuir\./, 'decor-magazine-rack.'],
    [/^deco_12_plateau_the_cedre\./, 'decor-tea-tray.'],
    [/^deco_13_sculpture_calcaire\./, 'decor-limestone-sculpture.'],
    [/^deco_14_cache_pot_terre_cuite\./, 'decor-terracotta-pot.'],
    [/^deco_15_sablier_verre_souffle\./, 'decor-hourglass.'],
  ],
}
const rename = (theme, file) => (RENAMES[theme] ?? []).reduce((f, [re, to]) => f.replace(re, to), file)

const fmt = (b) => (b / 1024 / 1024).toFixed(2) + ' Mo'

async function run() {
  const only = process.argv[2]
  const themes = only ? [only] : await readdir(SRC)
  let before = 0
  let after = 0
  for (const theme of themes) {
    const dir = path.join(SRC, theme)
    if (!(await stat(dir)).isDirectory()) continue
    for (const file of (await readdir(dir)).sort()) {
      if (!/\.(png|jpe?g)$/i.test(file)) continue
      const target = rename(theme, file)
      const rule = RULES.find((r) => target.startsWith(r.prefix))
      if (!rule) {
        console.warn(`⚠︎ ignoré (préfixe inconnu) : ${theme}/${file}`)
        continue
      }
      const outDir = path.join(OUT, theme, rule.category)
      await mkdir(outDir, { recursive: true })
      const outFile = path.join(outDir, target.replace(/\.(png|jpe?g)$/i, '.webp'))
      await sharp(path.join(dir, file))
        .resize(
          rule.box
            ? { width: rule.box, height: rule.box, fit: 'inside', withoutEnlargement: true }
            : { width: rule.width, withoutEnlargement: true },
        )
        .webp({ quality: rule.quality, alphaQuality: 90, effort: 6 })
        .toFile(outFile)
      const a = (await stat(path.join(dir, file))).size
      const b = (await stat(outFile)).size
      before += a
      after += b
      console.log(`✓ ${theme}/${rule.category}/${path.basename(outFile)}  ${fmt(a)} → ${fmt(b)}`)
    }
  }
  console.log(`\nTotal : ${fmt(before)} → ${fmt(after)} (−${Math.round((1 - after / before) * 100)} %)`)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
