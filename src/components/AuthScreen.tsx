import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, CircleDollarSign, LockKeyhole, Mail, Users } from 'lucide-react'
import { supabase } from '../services/supabase'

interface AuthScreenProps {
  configurationError?: boolean
}

export default function AuthScreen({ configurationError = false }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [joinFamily, setJoinFamily] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              family_name: joinFamily ? null : familyName.trim(),
              invite_code: joinFamily ? inviteCode.trim().toUpperCase() : null,
            },
          },
        })
        if (error) throw error
        if (!data.session) {
          setMessage({ type: 'success', text: 'Conta criada! Confirme seu e-mail para entrar.' })
        }
      }
    } catch (cause) {
      setMessage({ type: 'error', text: cause instanceof Error ? cause.message : 'Não foi possível concluir. Tente novamente.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-brand"><span className="brand-mark"><CircleDollarSign size={25} /></span><span>Oli<span>Kasa</span></span></div>
        <div className="auth-message">
          <div className="eyebrow"><span className="eyebrow-dot" /> FINANÇAS DA FAMÍLIA</div>
          <h1>Mais clareza.<br />Mais planos<br /><em>juntos.</em></h1>
          <p>Organize as contas da casa e construa o futuro da sua família, uma escolha de cada vez.</p>
          <div className="auth-points">
            <div><Check size={16} /> Tudo da família, em um só lugar</div>
            <div><Check size={16} /> Acompanhe cada conquista</div>
            <div><Check size={16} /> Simples, seguro e compartilhado</div>
          </div>
        </div>
        <div className="auth-visual-foot">Cuidar do dinheiro também é cuidar de quem você ama.</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-mark"><CircleDollarSign size={23} /></span> Oli<span>Kasa</span></div>
          <div className="auth-heading">
            <span className="section-kicker">{mode === 'login' ? 'BEM-VINDO DE VOLTA' : 'VAMOS COMEÇAR'}</span>
            <h2>{mode === 'login' ? 'Entre na sua conta' : 'Crie sua conta'}</h2>
            <p>{mode === 'login' ? 'Suas finanças da família, sempre por perto.' : 'Organize o dinheiro da sua família em poucos passos.'}</p>
          </div>

          {configurationError && <div className="notice error-notice">Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env para conectar seu projeto Supabase.</div>}

          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <>
                <label className="field-label">Nome completo
                  <input required autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Como podemos te chamar?" />
                </label>
                <div className="family-choice">
                  <button type="button" className={!joinFamily ? 'choice active' : 'choice'} onClick={() => setJoinFamily(false)}>
                    <span className="choice-icon"><Users size={17} /></span><span><b>Criar família</b><small>Começar um novo grupo</small></span>
                  </button>
                  <button type="button" className={joinFamily ? 'choice active' : 'choice'} onClick={() => setJoinFamily(true)}>
                    <span className="choice-icon"><ArrowRight size={17} /></span><span><b>Entrar em uma</b><small>Já tenho um convite</small></span>
                  </button>
                </div>
                {joinFamily ? (
                  <label className="field-label">Código de convite
                    <input required maxLength={6} autoCapitalize="characters" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="Ex.: A1B2C3" />
                  </label>
                ) : (
                  <label className="field-label">Nome da família
                    <input required value={familyName} onChange={(event) => setFamilyName(event.target.value)} placeholder="Ex.: Família Oliveira" />
                  </label>
                )}
              </>
            )}
            <label className="field-label">E-mail
              <span className="input-wrap"><Mail size={17} /><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></span>
            </label>
            <label className="field-label">Senha
              <span className="input-wrap"><LockKeyhole size={17} /><input required type="password" minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 6 caracteres" /></span>
            </label>
            {message && <div className={`notice ${message.type === 'error' ? 'error-notice' : 'success-notice'}`} role="status">{message.text}</div>}
            <button className="primary-button auth-submit" type="submit" disabled={busy || configurationError}>
              {busy ? 'Aguarde...' : mode === 'login' ? 'Entrar na OliKasa' : 'Criar minha conta'} {!busy && <ArrowRight size={17} />}
            </button>
          </form>
          <p className="auth-switch">
            {mode === 'login' ? 'Ainda não tem uma conta?' : 'Já tem uma conta?'}
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(null) }}>
              {mode === 'login' ? 'Criar conta' : 'Fazer login'}
            </button>
          </p>
          <p className="auth-privacy">Seus dados são privados e visíveis apenas para sua família.</p>
        </div>
      </section>
    </main>
  )
}
