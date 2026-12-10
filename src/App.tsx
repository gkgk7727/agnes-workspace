import { useState } from 'react'
import { useAuth } from './hooks/useAuth'
import Hero from './components/Hero'
import Hub from './components/Hub'
import LoginPanel from './components/LoginPanel'
import Navbar from './components/Navbar'
import ScrubVideo from './components/ScrubVideo'

export default function App() {
  const { ready, isAdmin, signIn, signOut } = useAuth()
  const [loginOpen, setLoginOpen] = useState(false)

  return (
    <div className="relative">
      <ScrubVideo />
      <Navbar
        ready={ready}
        isAdmin={isAdmin}
        onLoginClick={() => setLoginOpen(true)}
        onLogout={() => void signOut()}
      />
      <Hero />
      <Hub isAdmin={isAdmin} authReady={ready} onLoginClick={() => setLoginOpen(true)} />

      {loginOpen && <LoginPanel onClose={() => setLoginOpen(false)} onSignIn={signIn} />}
    </div>
  )
}
