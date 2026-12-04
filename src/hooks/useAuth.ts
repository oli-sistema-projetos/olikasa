import { useEffect, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../services/supabase'
import type { Family, Profile } from '../types'

export interface AuthState {
  session: Session | null
  user: User | null
  profile: Profile | null
  family: Family | null
  loading: boolean
  error: string | null
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    profile: null,
    family: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    let active = true

    const loadUserData = async (session: Session | null) => {
      if (!session?.user) {
        if (active) setState({ session: null, user: null, profile: null, family: null, loading: false, error: null })
        return
      }

      if (active) setState((current) => ({ ...current, session, user: session.user, loading: true, error: null }))
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, family_id, full_name, email')
        .eq('id', session.user.id)
        .maybeSingle()

      if (profileError) {
        if (active) setState((current) => ({ ...current, loading: false, error: profileError.message }))
        return
      }
      if (!profile) {
        if (active) setState((current) => ({
          ...current,
          loading: false,
          error: 'Seu perfil ainda está sendo configurado. Aguarde um instante e tente novamente.',
        }))
        return
      }

      const { data: family, error: familyError } = await supabase
        .from('families')
        .select('id, name, invite_code')
        .eq('id', profile.family_id)
        .single()

      if (!active) return
      if (familyError) {
        setState((current) => ({ ...current, profile, loading: false, error: familyError.message }))
        return
      }
      setState({ session, user: session.user, profile, family, loading: false, error: null })
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error && active) setState((current) => ({ ...current, loading: false, error: error.message }))
      else void loadUserData(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadUserData(session)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  return state
}
