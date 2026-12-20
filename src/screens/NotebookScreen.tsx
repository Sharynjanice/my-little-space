import { Navigate, useParams } from 'react-router'
import { useBuilding } from '@/hooks/useThemeLayout'
import { RecipeBook } from './notebooks/RecipeBook'
import { ReadingJournal } from './notebooks/ReadingJournal'
import { Scrapbook } from './notebooks/Scrapbook'
import { Studio } from './notebooks/Studio'

/** /b/:id/carnet → l'outil du bâtiment. */
export function NotebookScreen() {
  const { buildingId } = useParams()
  const b = useBuilding(buildingId)
  if (!b?.notebook) return <Navigate to="/" replace />
  switch (b.id) {
    case 'bakery':
      return <RecipeBook place={b.name} />
    case 'bookshop':
      return <ReadingJournal place={b.name} />
    case 'greenhouse':
      return <Scrapbook place={b.name} />
    case 'atelier':
      return <Studio place={b.name} />
    default:
      return <Navigate to="/" replace />
  }
}
