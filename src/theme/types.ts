/** Identifiants de thèmes. `vintage` = V1, `sakura` = V2, `mineral` = V3 (Îlot minéral). */
export type ThemeId = 'vintage' | 'sakura' | 'mineral'

/** Catégories = sous-dossiers de public/themes/<theme>/ (identiques pour tous les thèmes). */
export type AssetCategory =
  | 'map'
  | 'buildings'
  | 'interiors'
  | 'mascots'
  | 'furniture'
  | 'decor'
  | 'ui'
  | 'visitors'

export interface ThemeDefinition {
  id: ThemeId
  label: string
  /** `available` : assets présents dans public/themes/<id>/ */
  status: 'available' | 'coming-soon'
  /** Couleur de la barre système Android / meta theme-color */
  statusBarColor: string
  /** Couleur des icônes système : 'LIGHT' = icônes sombres (fond clair), 'DARK' = icônes claires */
  systemBarsStyle: 'LIGHT' | 'DARK'
  /** Catégories que le pack ne dessine pas : empruntées à un autre thème (ex. mascottes) */
  borrow?: Partial<Record<AssetCategory, ThemeId>>
}
