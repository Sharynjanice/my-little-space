import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { MapScreen } from '@/screens/MapScreen'
import { InteriorScreen } from '@/screens/InteriorScreen'
import { NotebookScreen } from '@/screens/NotebookScreen'
import { ToastHost } from '@/components/ui/Toast'
import { BootGate } from '@/screens/BootGate'
import { AndroidBackButton } from '@/platform/backButton'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { OnboardingGate } from '@/components/onboarding/OnboardingGate'
import { AudioDirector } from '@/components/AudioDirector'
import { WritingWatcher } from '@/components/room/LivingItem'
import { TeaPill } from '@/places/TeaPill'
import { CalmMode } from '@/calm/CalmMode'
import { WrappedStory } from '@/wrapped/Wrapped'

/**
 * HashRouter : robuste dans la WebView Capacitor (aucune réécriture d'URL côté serveur).
 *  /            → carte du village
 *  /b/:id       → intérieur d'un bâtiment
 *  /b/:id/carnet → carnet / outil du bâtiment
 */
export default function App() {
  return (
    <ErrorBoundary>
    <ThemeProvider>
      <BootGate>
        <HashRouter>
          <AndroidBackButton />
          <ErrorBoundary>
          <Routes>
            <Route path="/" element={<MapScreen />} />
            <Route path="/b/:buildingId" element={<InteriorScreen />} />
            <Route path="/b/:buildingId/carnet" element={<NotebookScreen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </ErrorBoundary>
          <OnboardingGate />
          <AudioDirector />
          <WritingWatcher />
          <TeaPill />
          <CalmMode />
          <WrappedStory />
        </HashRouter>
      </BootGate>
      <ToastHost />
    </ThemeProvider>
    </ErrorBoundary>
  )
}
