import { useState } from 'react'
import AuthScreen from './components/AuthScreen'
import Dashboard from './pages/Dashboard'
import { useAuth } from './hooks/useAuth'
import { isSupabaseConfigured, supabase } from './services/supabase'

export default function App() {
  const auth = useAuth()
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('olikasa:theme') === 'dark')
  const toggleTheme = () => setDarkMode((current) => {
    const next = !current
    localStorage.setItem('olikasa:theme', next ? 'dark' : 'light')
    return next
  })

  if (auth.loading) {
    return <main className={`app-shell ${darkMode ? 'dark' : ''}`}><div className="loading-screen"><span className="brand-mark"><span className="loading-dot" /></span><b>Oli<span>Kasa</span></b><div className="loading-line" /></div></main>
  }

  if (!auth.user) {
    return <div className={darkMode ? 'dark' : ''}><AuthScreen configurationError={!isSupabaseConfigured} /></div>
  }

  if (!auth.profile || !auth.family) {
    return (
      <main className={`app-shell ${darkMode ? 'dark' : ''}`}>
        <div className="setup-error">
          <span className="brand-mark">!</span>
          <h1>Não foi possível carregar sua família</h1>
          <p>{auth.error ?? 'Seu perfil ainda não está associado a um grupo familiar.'}</p>
          <button className="primary-button" onClick={() => window.location.reload()}>Tentar novamente</button>
          <button className="text-button" onClick={() => void supabase.auth.signOut()}>Sair da conta</button>
        </div>
      </main>
    )
  }

  return (
    <div className={darkMode ? 'dark' : ''}>
      <Dashboard
        user={auth.user}
        profile={auth.profile}
        family={auth.family}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
      />
    </div>
  )
}
