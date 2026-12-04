export type TransactionType = 'income' | 'expense'

export type TransactionCategory =
  | 'Alimentação'
  | 'Moradia'
  | 'Transporte'
  | 'Contas Fixas'
  | 'Lazer'
  | 'Saúde'
  | 'Salário'
  | 'Outros'

export type PaymentMethod = 'PIX' | 'Cartão de Crédito' | 'Cartão de Débito' | 'Dinheiro'

export interface Family {
  id: string
  name: string
  invite_code: string
}

export interface Profile {
  id: string
  family_id: string
  full_name: string
  email: string
}

export interface Transaction {
  id: string
  family_id: string
  user_id: string
  type: TransactionType
  amount: number
  description: string
  category: TransactionCategory
  payment_method: PaymentMethod
  date: string
  created_at: string
  author_name: string
}

export type TransactionInput = Omit<Transaction, 'id' | 'family_id' | 'user_id' | 'created_at' | 'author_name'>

export const CATEGORIES: TransactionCategory[] = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Contas Fixas',
  'Lazer',
  'Saúde',
  'Salário',
  'Outros',
]

export const PAYMENT_METHODS: PaymentMethod[] = [
  'PIX',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Dinheiro',
]
