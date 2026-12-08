import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api'
import type { Product } from '@/types'
import { useStore } from '@/store'
import { formatBYN } from '@/utils/price'

const groups = [
  {id:'ps',title:'Подписки PS Plus',subtitle:'Игры, онлайн и эксклюзивные преимущества',periods:[1,3,12],plans:['Essential','Extra','Deluxe']},
  {id:'ea',title:'EA Play',subtitle:'Коллекция EA и бонусы',periods:[1,12],plans:['EA Play']},
  {id:'ubi',title:'Ubisoft+ Classics',subtitle:'Коллекция игр Ubisoft',periods:[1],plans:['Ubisoft+ Classics']},
  {id:'gta',title:'GTA+',subtitle:'Преимущества для GTA Online',periods:[1],plans:['GTA+']},
]
const artwork: Record<string,string> = {'Essential':'ps-essential','Extra':'ps-extra','Deluxe':'ps-deluxe','EA Play':'ea-play-standard','Ubisoft+ Classics':'ubisoft-classics','GTA+':'gta-plus'}
const detail:Record<string,string>={'Essential':'Онлайн и ежемесячные игры','Extra':'Каталог игр и преимущества Essential','Deluxe':'Классика и пробные версии'}
function periodOf(title:string){const t=title.toLowerCase();if(/год|year|annual/.test(t))return 12;return Number(t.match(/(?:^|\D)(12|3|1)\s*(?:мес|month|mo\b|m\b)/)?.[1]??0)}
function regionOf(title:string){return /\bTR\b|турци|🇹🇷/i.test(title)?'TR':/\bUA\b|украин|🇺🇦/i.test(title)?'UA':null}

export default function SubscriptionsSection(){
  const region=useStore(s=>s.region)
  const setRegion=useStore(s=>s.setRegion)
  const [periods,setPeriods]=useState<Record<string,number>>({ps:12,ea:1,ubi:1,gta:1})
  const [items,setItems]=useState<Product[]>([])
  const [state,setState]=useState<'loading'|'ready'|'error'>('loading')
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    setState('loading');setItems([])
    api.get<Product[]>('/products',{params:{product_type:'subscription',region,limit:100},signal:controller.signal})
      .then(r=>{if(!controller.signal.aborted){setItems(Array.isArray(r.data)?r.data:[]);setState('ready')}})
      .catch(()=>{if(!controller.signal.aborted)setState('error')})
    return ()=>controller.abort()
  },[region,retry])
  const matched=(plan:string,period:number)=>items.filter(p=>p.title.toLowerCase().includes(plan.toLowerCase())&&periodOf(p.title)===period)
  return <div className="market-service-section">
    <div className="market-section-head"><div><h2>Подписки</h2><p>Выберите регион аккаунта</p></div></div>
    <div className="market-service-tabs market-region-tabs" aria-label="Регион подписок">
      {(['UA','TR'] as const).map(r=><button key={r} aria-pressed={region===r} onClick={()=>setRegion(r)}>{r==='UA'?'🇺🇦 Украина':'🇹🇷 Турция'}</button>)}
    </div>
    {state==='loading'?<p className="market-service-status" role="status">Загрузка подписок…</p>:state==='error'?<div className="market-service-status" role="status">Не удалось загрузить подписки. <button onClick={()=>setRetry(n=>n+1)}>Повторить</button></div>:
      groups.map(g=><section key={g.id} className="market-service-group" aria-label={g.title}>
        <div className="market-section-head"><div><h2>{g.title}</h2><p>{g.subtitle}</p></div></div>
        {g.periods.length>1?<div className={'market-service-tabs '+(g.periods.length===2?'market-region-tabs':'')} aria-label={'Срок '+g.title}>{g.periods.map(p=><button key={p} aria-pressed={periods[g.id]===p} onClick={()=>setPeriods(old=>({...old,[g.id]:p}))}>{p} мес.</button>)}</div>:<p className="market-service-duration">1 месяц</p>}
        <div className={'market-plan-grid '+(g.plans.length===1?'market-single-plan':'')}>{g.plans.map(plan=>{
          const period=periods[g.id]
          const candidates=matched(plan,period)
          const p=candidates.find(p=>regionOf(p.title)===region)??candidates.find(p=>regionOf(p.title)===null)
          const price=p?(regionOf(p.title)===region?p.price_byn:region==='TR'?p.price_byn_tr:p.price_byn):null
          const src='/images/'+artwork[plan]+'-store.webp'
          const content=<><div className="market-service-cover"><img src={src} alt="" width={800} height={450} loading="lazy" decoding="async"/></div><div className="market-plan-body"><strong className="market-service-title">{plan}</strong><p>{detail[plan]||g.subtitle} · {period} мес.</p><div className="market-plan-bottom"><strong>{price!=null?formatBYN(price):'Недоступно'}</strong><span>{p&&price!=null?'Выбрать ›':'Нет в наличии'}</span></div></div></>
          return p&&price!=null?<Link key={plan} to={'/product/'+p.id} className="market-plan-card" aria-label={plan+' '+period+' мес. '+formatBYN(price)}>{content}</Link>:<div key={plan} className="market-plan-card is-unavailable">{content}</div>
        })}</div>
      </section>)}
  </div>
}
