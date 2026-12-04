import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react'
import { CATEGORIES, PAYMENT_METHODS, type Transaction, type TransactionInput, type TransactionType } from '../types'

interface Props {
  transaction?: Transaction | null
  onClose: () => void
  onSave: (input: TransactionInput, id?: string) => Promise<void>
}

const today = () => new Date().toISOString().slice(0, 10)

export default function TransactionModal({ transaction, onClose, onSave }: Props) {
  const [type, setType] = useState<TransactionType>(transaction?.type ?? 'expense')
  const [amount, setAmount] = useState(transaction ? String(transaction.amount).replace('.', ',') : '')
  const [description, setDescription] = useState(transaction?.description ?? '')
  const [category, setCategory] = useState<TransactionInput['category']>(transaction?.category ?? 'Alimentação')
  const [paymentMethod, setPaymentMethod] = useState<TransactionInput['payment_method']>(transaction?.payment_method ?? 'PIX')
  const [date, setDate] = useState(transaction?.date ?? today())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [onClose])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalizedAmount = Number(amount.replace(/\./g, '').replace(',', '.'))
    if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
      setError('Informe um valor maior que zero.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSave({ type, amount: normalizedAmount, description: description.trim(), category, payment_method: paymentMethod, date }, transaction?.id)
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-header">
          <div><span className="section-kicker">{transaction ? 'ATUALIZE OS DETALHES' : 'NOVA MOVIMENTAÇÃO'}</span><h2 id="modal-title">{transaction ? 'Editar lançamento' : 'Adicionar lançamento'}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
        </header>
        <form onSubmit={submit}>
          <div className="type-toggle">
            <button type="button" className={type === 'expense' ? 'type-option selected expense-option' : 'type-option'} onClick={() => setType('expense')}><ArrowDownLeft size={17} /> Despesa</button>
            <button type="button" className={type === 'income' ? 'type-option selected income-option' : 'type-option'} onClick={() => setType('income')}><ArrowUpRight size={17} /> Receita</button>
          </div>
          <label className="field-label amount-label">Valor
            <span className="amount-input"><span>R$</span><input autoFocus required inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d,.]/g, ''))} placeholder="0,00" /></span>
          </label>
          <label className="field-label">Descrição
            <input required maxLength={120} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex.: Mercado da semana" />
          </label>
          <div className="form-grid">
            <label className="field-label">Categoria
              <select value={category} onChange={(event) => setCategory(event.target.value as TransactionInput['category'])}>
                {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="field-label">Pagamento
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as TransactionInput['payment_method'])}>
                {PAYMENT_METHODS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <label className="field-label">Data
            <input required type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          {error && <div className="notice error-notice" role="alert">{error}</div>}
          <button type="submit" disabled={busy} className={`primary-button modal-submit ${type === 'income' ? 'income-submit' : ''}`}>{busy ? 'Salvando...' : transaction ? 'Salvar alterações' : 'Adicionar lançamento'}</button>
        </form>
      </section>
    </div>
  )
}
