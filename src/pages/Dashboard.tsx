import { useMemo, useState } from 'react'
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown,
  CircleDollarSign, Copy, CreditCard, Ellipsis, LogOut, Moon, Plus, ReceiptText, Sun,
  TrendingDown, TrendingUp, Wallet, X,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import TransactionModal from '../components/TransactionModal'
import { useTransactions } from '../hooks/useTransactions'
import { supabase } from '../services/supabase'
import type { Family, Profile, Transaction, TransactionInput } from '../types'

interface Props {
  user: User
  profile: Profile
  family: Family
  darkMode: boolean
  onToggleTheme: () => void
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
const categoryColors = ['#6c8c75', '#d2a668', '#6682a0', '#8e79aa', '#d27d69', '#5b9a91', '#d39ab5', '#87929a']

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
const formatDate = (date: string) => dateFormat.format(new Date(`${date}T12:00:00`)).replace('.', '')
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

export default function Dashboard({ user, profile, family, darkMode, onToggleTheme }: Props) {
  const [selectedMonth, setSelectedMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const { transactions, loading, error, refresh, save, remove } = useTransactions(family.id, user.id)
  const selectedKey = monthKey(selectedMonth)
  const thisMonthTransactions = useMemo(() => transactions.filter((item) => item.date.startsWith(selectedKey)), [transactions, selectedKey])
  const monthIncome = thisMonthTransactions.reduce((sum, item) => sum + (item.type === 'income' ? Number(item.amount) : 0), 0)
  const monthExpenses = thisMonthTransactions.reduce((sum, item) => sum + (item.type === 'expense' ? Number(item.amount) : 0), 0)
  const balance = transactions.reduce((sum, item) => {
    if (item.date > `${selectedKey}-31`) return sum
    return sum + (item.type === 'income' ? Number(item.amount) : -Number(item.amount))
  }, 0)
  const categories = useMemo(() => {
    const amounts = new Map<string, number>()
    for (const transaction of thisMonthTransactions) {
      if (transaction.type === 'expense') amounts.set(transaction.category, (amounts.get(transaction.category) ?? 0) + Number(transaction.amount))
    }
    return [...amounts.entries()].sort((a, b) => b[1] - a[1]).map(([name, amount], index) => ({
      name, amount, color: categoryColors[index % categoryColors.length],
      percentage: monthExpenses ? (amount / monthExpenses) * 100 : 0,
    }))
  }, [thisMonthTransactions, monthExpenses])

  const changeMonth = (amount: number) => setSelectedMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  const launch = (transaction?: Transaction) => {
    setEditing(transaction ?? null)
    setModalOpen(true)
    setMenuId(null)
  }
  const saveEntry = async (input: TransactionInput, id?: string) => {
    setActionError(null)
    await save(input, id)
  }
  const deleteEntry = async (transaction: Transaction) => {
    setMenuId(null)
    if (!window.confirm(`Excluir "${transaction.description}"? Essa ação não pode ser desfeita.`)) return
    try {
      setActionError(null)
      await remove(transaction.id)
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Não foi possível excluir o lançamento.')
    }
  }
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(family.invite_code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setActionError('Não foi possível copiar. Selecione e copie o código manualmente.')
    }
  }

  return (
    <main className="app-shell">
      <div className="dashboard-layout">
        <aside className="sidebar">
          <a className="sidebar-brand" href="#" aria-label="OliKasa início"><span className="brand-mark"><CircleDollarSign size={23} /></span><span>Oli<span>Kasa</span></span></a>
          <div className="sidebar-family">
            <span className="family-avatar"><Wallet size={19} /></span>
            <span className="family-copy"><small>SEU GRUPO</small><b>{family.name}</b></span>
            <ChevronDown size={16} />
          </div>
          <div className="sidebar-section-label">MENU</div>
          <div className="sidebar-nav-item active"><Wallet size={18} /> Visão geral</div>
          <div className="sidebar-section-label sidebar-section-spaced">FAMÍLIA</div>
          <button className="sidebar-nav-item invite-nav" onClick={() => setInviteOpen(true)}><Plus size={18} /> Convidar membro</button>
          <div className="sidebar-bottom">
            <div className="sidebar-help"><span className="help-dot" /><span><b>Contas em dia?</b><small>Pequenos passos, grandes planos.</small></span></div>
            <div className="sidebar-user">
              <span className="user-avatar">{initials(profile.full_name || user.email || 'OK')}</span>
              <span className="user-copy"><b>{profile.full_name}</b><small>{profile.email || user.email}</small></span>
              <button className="icon-button sidebar-logout" onClick={() => void supabase.auth.signOut()} title="Sair" aria-label="Sair"><LogOut size={17} /></button>
            </div>
          </div>
        </aside>

        <section className="main-content">
          <header className="topbar">
            <div className="mobile-brand"><span className="brand-mark"><CircleDollarSign size={22} /></span> Oli<span>Kasa</span></div>
            <div className="breadcrumb"><span>Finanças</span><span className="breadcrumb-divider">/</span><b>Visão geral</b></div>
            <div className="topbar-actions">
              <button className="icon-button" onClick={onToggleTheme} aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}>{darkMode ? <Sun size={19} /> : <Moon size={18} />}</button>
              <span className="topbar-divider" />
              <button className="topbar-profile" onClick={() => setInviteOpen(true)} aria-label="Abrir código de convite"><span className="user-avatar">{initials(profile.full_name || user.email || 'OK')}</span><ChevronDown size={15} /></button>
              <button className="mobile-logout icon-button" onClick={() => void supabase.auth.signOut()} title="Sair" aria-label="Sair"><LogOut size={17} /></button>
            </div>
          </header>

          <div className="dashboard-content">
            <section className="welcome-row">
              <div><span className="section-kicker">SEU RESUMO FINANCEIRO</span><h1>Bom dia, {profile.full_name.split(' ')[0]} <span className="wave">✦</span></h1><p>Veja como estão as finanças da sua família.</p></div>
              <button className="primary-button desktop-add" onClick={() => launch()}><Plus size={18} /> Novo lançamento</button>
            </section>

            <section className="overview-toolbar">
              <div className="month-selector">
                <CalendarDays size={17} />
                <span>{monthFormat.format(selectedMonth)}</span>
                <div className="month-controls">
                  <button className="icon-button" onClick={() => changeMonth(-1)} aria-label="Mês anterior"><ArrowLeft size={16} /></button>
                  <button className="icon-button" onClick={() => changeMonth(1)} aria-label="Próximo mês" disabled={selectedKey >= monthKey(new Date())}><ArrowRight size={16} /></button>
                </div>
              </div>
              <span className="updated-note"><span className="live-dot" /> Sincronizado com a família</span>
            </section>

            {(actionError || error) && <div className="notice error-notice dashboard-error" role="alert">{actionError || `Erro ao atualizar: ${error}`}<button onClick={() => { setActionError(null); void refresh() }}>Tentar novamente</button></div>}

            <section className="summary-grid" aria-label="Resumo financeiro">
              <article className="summary-card balance-card">
                <div className="summary-top"><span className="summary-icon balance-icon"><Wallet size={18} /></span><span className="summary-label">SALDO ATUAL</span><span className="summary-chip">Até o mês</span></div>
                <div className="summary-amount">{loading ? <span className="skeleton skeleton-number" /> : currency.format(balance)}</div>
                <div className="summary-caption"><span className="balance-caption-dot" /> Saldo acumulado até {monthFormat.format(selectedMonth)}</div>
                <div className="balance-decoration" />
              </article>
              <article className="summary-card">
                <div className="summary-top"><span className="summary-icon income-icon"><TrendingUp size={18} /></span><span className="summary-label">RECEITAS DO MÊS</span><span className="summary-trend positive"><ArrowUpRight size={14} /> Entradas</span></div>
                <div className="summary-amount income-amount">{loading ? <span className="skeleton skeleton-number" /> : currency.format(monthIncome)}</div>
                <div className="summary-caption">Total recebido no período</div>
                <div className="summary-bottom-line income-line" />
              </article>
              <article className="summary-card">
                <div className="summary-top"><span className="summary-icon expense-icon"><TrendingDown size={18} /></span><span className="summary-label">DESPESAS DO MÊS</span><span className="summary-trend negative"><ArrowDownLeft size={14} /> Saídas</span></div>
                <div className="summary-amount expense-amount">{loading ? <span className="skeleton skeleton-number" /> : currency.format(monthExpenses)}</div>
                <div className="summary-caption">Total gasto no período</div>
                <div className="summary-bottom-line expense-line" />
              </article>
            </section>

            <section className="details-grid">
              <article className="panel category-panel">
                <header className="panel-header"><div><h2>Despesas por categoria</h2><p>Onde o dinheiro está sendo usado</p></div><span className="panel-header-icon"><Ellipsis size={19} /></span></header>
                {loading ? <div className="category-skeleton"><span /><span /><span /></div> : categories.length ? (
                  <div className="category-content">
                    <div className="category-chart">
                      <div className="donut-chart" style={{ background: `conic-gradient(${categories.map((category, index) => `${category.color} ${categories.slice(0, index).reduce((sum, item) => sum + item.percentage, 0)}% ${categories.slice(0, index + 1).reduce((sum, item) => sum + item.percentage, 0)}%`).join(', ')})` }}>
                        <div className="donut-hole"><small>TOTAL GASTO</small><b>{currency.format(monthExpenses)}</b><span>neste mês</span></div>
                      </div>
                    </div>
                    <div className="category-legend">{categories.slice(0, 5).map((category) => (
                      <div className="category-row" key={category.name}><span className="category-color" style={{ background: category.color }} /><span className="category-name">{category.name}</span><b>{currency.format(category.amount)}</b></div>
                    ))}</div>
                  </div>
                ) : <div className="empty-chart"><span className="empty-icon"><ReceiptText size={22} /></span><b>Nenhuma despesa por aqui</b><p>As despesas deste mês aparecerão organizadas por categoria.</p></div>}
                <div className="category-footer"><span>Veja seus hábitos com clareza.</span><span className="category-footer-mark">Oli<span>Kasa</span></span></div>
              </article>

              <article className="panel transactions-panel">
                <header className="panel-header"><div><h2>Movimentações recentes</h2><p>As últimas atividades da família</p></div><span className="transaction-count">{thisMonthTransactions.length} {thisMonthTransactions.length === 1 ? 'item' : 'itens'}</span></header>
                {loading ? <div className="transactions-skeleton">{[1, 2, 3].map((item) => <div key={item}><span /><div><i /><i /></div><b /></div>)}</div> : thisMonthTransactions.length ? (
                  <div className="transaction-list">
                    {thisMonthTransactions.slice(0, 8).map((transaction) => (
                      <div className="transaction-row" key={transaction.id}>
                        <span className={`transaction-icon ${transaction.type}`}><CreditCard size={17} /></span>
                        <div className="transaction-info"><b>{transaction.description}</b><span>{transaction.category} <i /> {transaction.payment_method}</span></div>
                        <div className="transaction-value"><b className={transaction.type}>{transaction.type === 'income' ? '+' : '−'}{currency.format(Number(transaction.amount))}</b><span>{formatDate(transaction.date)} · {transaction.author_name.split(' ')[0]}</span></div>
                        <div className="row-menu-wrap">
                          <button className="row-menu-button icon-button" onClick={() => setMenuId(menuId === transaction.id ? null : transaction.id)} aria-label={`Opções para ${transaction.description}`}><Ellipsis size={18} /></button>
                          {menuId === transaction.id && <div className="row-menu"><button onClick={() => launch(transaction)}>Editar</button><button className="delete-action" onClick={() => void deleteEntry(transaction)}>Excluir</button></div>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <div className="empty-transactions"><span className="empty-icon"><ReceiptText size={21} /></span><b>Nenhuma movimentação ainda</b><p>Adicione uma receita ou despesa para começar.</p><button className="text-button" onClick={() => launch()}>Adicionar lançamento <ArrowRight size={15} /></button></div>}
                {thisMonthTransactions.length > 8 && <button className="view-all-button" onClick={() => setSelectedMonth(selectedMonth)}>Exibindo 8 de {thisMonthTransactions.length} lançamentos <ArrowRight size={15} /></button>}
              </article>
            </section>

            <footer className="dashboard-footer"><span>Seu dinheiro, seus planos, sua família.</span><span>Feito com cuidado <span className="footer-heart">♥</span> OliKasa</span></footer>
          </div>
        </section>
      </div>

      <button className="floating-add" onClick={() => launch()} aria-label="Novo lançamento"><Plus size={25} /></button>

      {modalOpen && <TransactionModal transaction={editing} onClose={() => { setModalOpen(false); setEditing(null) }} onSave={saveEntry} />}
      {inviteOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setInviteOpen(false) }}>
        <section className="invite-modal" role="dialog" aria-modal="true" aria-labelledby="invite-title">
          <button className="icon-button invite-close" onClick={() => setInviteOpen(false)} aria-label="Fechar"><X size={20} /></button>
          <span className="invite-illustration"><span><ArrowRight size={22} /></span><span><ArrowLeft size={20} /></span></span>
          <span className="section-kicker">JUNTOS É MAIS FÁCIL</span><h2 id="invite-title">Convide sua família</h2>
          <p>Compartilhe o código abaixo. Ao criar a conta, seu familiar entra no grupo <b>{family.name}</b>.</p>
          <div className="invite-code">{family.invite_code.split('').map((character, index) => <span key={`${character}-${index}`}>{character}</span>)}</div>
          <button className="primary-button copy-invite" onClick={() => void copyInvite()}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'Código copiado' : 'Copiar código'}</button>
          <small>Este código é compartilhado apenas com quem você confia.</small>
        </section>
      </div>}
    </main>
  )
}
