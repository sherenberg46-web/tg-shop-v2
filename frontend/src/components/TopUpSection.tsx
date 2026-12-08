import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api'
import type { Product } from '@/types'
import { formatBYN } from '@/utils/price'

type WalletRegion = 'UA'|'TR'|'PL'|'IN'
const tabs = [
  {id:'UA',flag:'🇺🇦',label:'Украина',currency:'₴'},
  {id:'TR',flag:'🇹🇷',label:'Турция',currency:'₺'},
  {id:'PL',flag:'🇵🇱',label:'Польша',currency:'zł'},
  {id:'IN',flag:'🇮🇳',label:'Индия',currency:'₹'},
] as const
function detectRegion(title: string): WalletRegion|null {
  const t=title.toLowerCase()
  if (/store ua|гривен|грн|uah/.test(t)) return 'UA'
  if (/store (?:tl|tr)|лир|try/.test(t)) return 'TR'
  if (/store pl|злот|pln|\bzl\b/.test(t)) return 'PL'
  if (/store in|рупи|inr/.test(t)) return 'IN'
  return null
}
const amountOf = (title:string) => Number(title.match(/\b\d+(?:[\s\u00a0]\d{3})*\b/)?.[0].replace(/\s/g,'') ?? 0)

export default function TopUpSection() {
  const [items,setItems]=useState<Product[]>([])
  const [region,setRegion]=useState<WalletRegion>('UA')
  const [state,setState]=useState<'loading'|'ready'|'error'>('loading')
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    setState('loading')
    api.get<Product[]>('/products',{params:{product_type:'topup',limit:100},signal:controller.signal})
      .then(r=>{if(!controller.signal.aborted){setItems(Array.isArray(r.data)?r.data:[]);setState('ready')}})
      .catch(()=>{if(!controller.signal.aborted)setState('error')})
    return ()=>controller.abort()
  },[retry])
  const selected=tabs.find(t=>t.id===region)!
  const visible=items.filter(p=>detectRegion(p.title)===region).sort((a,b)=>amountOf(a.title)-amountOf(b.title))
  return <section className="market-service-section" aria-label="Пополнение кошелька">
    <div className="market-section-head"><div><h2>Пополнение кошелька</h2><p>Выберите страну аккаунта и номинал</p></div></div>
    <div className="market-service-tabs market-wallet-tabs" aria-label="Регион пополнения">
      {tabs.map(t=><button key={t.id} aria-pressed={t.id===region} onClick={()=>setRegion(t.id)}><span>{t.flag}</span>{t.label}</button>)}
    </div>
    {state==='loading'?<p className="market-service-status" role="status">Загрузка номиналов…</p>:state==='error'?<div className="market-service-status" role="status">Не удалось загрузить номиналы. <button onClick={()=>setRetry(n=>n+1)}>Повторить</button></div>:visible.length===0?<p className="market-service-status" role="status">Нет доступных номиналов для региона {selected.label}.</p>:
      <div className="market-wallet-grid">{visible.map(p=>{
        const amount=amountOf(p.title)
        const content=<><div className={'market-wallet-art market-wallet-art--'+region.toLowerCase()}><span className="market-wallet-brand">PlayStation Store</span><span className="market-wallet-flag">{selected.flag}</span><strong>{amount?amount.toLocaleString('ru-RU')+' '+selected.currency:p.title}</strong><small>Пополнение баланса</small></div><div className="market-wallet-body"><strong>{p.price_byn!=null?formatBYN(p.price_byn):'Недоступно'}</strong><span>{p.price_byn!=null?'Выбрать ›':'Нет в наличии'}</span></div></>
        return p.price_byn!=null?<Link key={p.id} to={'/product/'+p.id} className="market-wallet-card" aria-label={p.title+' '+formatBYN(p.price_byn)}>{content}</Link>:<div key={p.id} className="market-wallet-card is-unavailable">{content}</div>
      })}</div>}
  </section>
}
