import { supabase } from './supabase'
import type { Transaction, TransactionInput } from '../types'

interface TransactionRow extends Omit<Transaction, 'author_name'> {
  profiles: { full_name: string } | { full_name: string }[] | null
}

export async function fetchFamilyTransactions(familyId: string): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*, profiles(full_name)')
    .eq('family_id', familyId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw error

  return ((data ?? []) as TransactionRow[]).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
    const { profiles: _profiles, ...transaction } = row
    return { ...transaction, author_name: profile?.full_name ?? 'Membro da família' }
  })
}

export async function saveTransaction(
  input: TransactionInput,
  familyId: string,
  userId: string,
  transactionId?: string,
): Promise<void> {
  const query = transactionId
    ? supabase.from('transactions').update(input).eq('id', transactionId).eq('family_id', familyId)
    : supabase.from('transactions').insert({ ...input, family_id: familyId, user_id: userId })
  const { error } = await query
  if (error) throw error
}

export async function deleteTransaction(transactionId: string, familyId: string): Promise<void> {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', transactionId)
    .eq('family_id', familyId)
  if (error) throw error
}
