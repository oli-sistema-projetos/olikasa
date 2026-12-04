import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../services/supabase'
import { deleteTransaction, fetchFamilyTransactions, saveTransaction } from '../services/transactions'
import type { Transaction, TransactionInput } from '../types'

interface CacheShape {
  version: 1
  transactions: Transaction[]
}

export function useTransactions(familyId: string | undefined, userId: string | undefined) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(Boolean(familyId))
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!familyId) return
    setError(null)
    try {
      const rows = await fetchFamilyTransactions(familyId)
      setTransactions(rows)
      localStorage.setItem(`olikasa:transactions:v1:${familyId}`, JSON.stringify({ version: 1, transactions: rows }))
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Não foi possível carregar as movimentações.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [familyId])

  useEffect(() => {
    if (!familyId) {
      setTransactions([])
      setLoading(false)
      return
    }

    setLoading(true)
    const cacheKey = `olikasa:transactions:v1:${familyId}`
    try {
      const rawCache = localStorage.getItem(cacheKey)
      if (rawCache) {
        const cache = JSON.parse(rawCache) as CacheShape
        if (cache.version === 1 && Array.isArray(cache.transactions)) {
          setTransactions(cache.transactions)
          setLoading(false)
        }
      }
    } catch {
      localStorage.removeItem(cacheKey)
    }

    void refresh()
    const channel = supabase
      .channel(`family-transactions-${familyId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `family_id=eq.${familyId}` }, () => {
        void refresh()
      })
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [familyId, refresh])

  const save = useCallback(async (input: TransactionInput, id?: string) => {
    if (!familyId || !userId) throw new Error('Não foi possível identificar sua família.')
    await saveTransaction(input, familyId, userId, id)
    await refresh()
  }, [familyId, userId, refresh])

  const remove = useCallback(async (id: string) => {
    if (!familyId) throw new Error('Não foi possível identificar sua família.')
    await deleteTransaction(id, familyId)
    await refresh()
  }, [familyId, refresh])

  return { transactions, loading, error, refresh, save, remove }
}
