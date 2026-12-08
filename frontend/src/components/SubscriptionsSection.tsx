import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api'
import type { Product } from '@/types'
import { useStore } from '@/store'
import { formatBYN } from '@/utils/price'

const plans = [
  { id: 'essential', title: 'Essential', detail: 'Онлайн-игра и ежемесячные игры' },
  { id: 'extra', title: 'Extra', detail: 'Каталог игр и все преимущества Essential' },
  { id: 'deluxe', title: 'Deluxe', detail: 'Классика и пробные версии игр' },
  { id: 'eaplay', title: 'EA Play', detail: 'Коллекция EA и бонусы' },
] as const

function periodOf(title: string) {
  const t = title.toLowerCase()
  if (/год|year|annual/.test(t)) return 12
  const m = t.match(/(?:^|\D)(12|3|1)\s*(?:мес|month|mo\b|m\b)/)
  return m ? Number(m[1]) : null
}
function matchesPlan(title: string, plan: string) {
  const t = title.toLowerCase()
  return plan === 'eaplay' ? /ea\s*play/.test(t) : t.includes(plan) && /ps\s*plus|playstation\s*plus|ps\+/.test(t)
}

export default function SubscriptionsSection() {
  const region = useStore(s => s.region)
  const [period, setPeriod] = useState(12)
  const [items, setItems] = useState<Product[]>([])
  const [state, setState] = useState<'loading'|'ready'|'error'>('loading')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState('loading')
    api.get<Product[]>('/products', { params: { product_type: 'subscription', region, limit: 100 }, signal: controller.signal })
      .then(r => { if (!controller.signal.aborted) { setItems(Array.isArray(r.data) ? r.data : []); setState('ready') } })
      .catch(() => { if (!controller.signal.aborted) setState('error') })
    return () => controller.abort()
  }, [region, retry])
  return <section className="market-service-section" aria-label="Подписки PS Plus">
    <div className="market-section-head"><div><h2>Подписки PS Plus</h2><p>Больше возможностей для игры</p></div><span className="market-service-region">{region === 'UA' ? '🇺🇦 UA' : '🇹🇷 TR'}</span></div>
    <div className="market-service-tabs" aria-label="Срок подписки">
      {[1,3,12].map(p => <button key={p} aria-pressed={period===p} onClick={()=>setPeriod(p)}>{p} {p===1?'мес.':p===3?'мес.':'мес.'}</button>)}
    </div>
    {state === 'loading' ? <p className="market-service-status" role="status">Загрузка подписок…</p> : state === 'error' ? <div className="market-service-status" role="status">Не удалось загрузить подписки. <button onClick={()=>setRetry(n=>n+1)}>Повторить</button></div> :
      <div className="market-plan-grid">{plans.filter(plan=>plan.id!=='eaplay'||period!==3).map(plan=>{
        const candidates=items.filter(p=>matchesPlan(p.title,plan.id)&&periodOf(p.title)===period)
        const p=candidates.find(p=>region==='TR'?/\bTR\b|турци/i.test(p.title):/\bUA\b|украин/i.test(p.title))??candidates.find(p=>!(/\b(?:UA|TR)\b|турци|украин/i.test(p.title)))
        const price=p?(region==='TR'?(p.price_byn_tr??p.price_byn):p.price_byn):null
        const content=<><div className={'market-plan-art market-plan-art--'+plan.id}>
          {plan.id==='eaplay'?<span className="market-ea-mark">EA<span> PLAY</span></span>:<><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 3h14v14h14v14H31v14H17V31H3V17h14z" fill="currentColor"/><path d="M20 12h8l-4-6zM8 21h7v7H8zM35 24a4 4 0 1 0 8 0 4 4 0 1 0-8 0M21 35l6 6m0-6-6 6" fill="none" stroke="#17202a" strokeWidth="1.5"/></svg><span>PlayStation Plus</span></>}
          <strong>{plan.title}</strong>
        </div><div className="market-plan-body"><p>{plan.detail}</p><div className="market-plan-bottom"><strong>{price!=null?formatBYN(price):'Недоступно'}</strong><span>{p&&price!=null?'Выбрать ›':'Нет в наличии'}</span></div></div></>
        return p&&price!=null?<Link className="market-plan-card" key={plan.id} to={'/product/'+p.id} aria-label={plan.title+' '+period+' мес. '+formatBYN(price)}>{content}</Link>:<div className="market-plan-card is-unavailable" key={plan.id}>{content}</div>
      })}</div>}
  </section>
}
