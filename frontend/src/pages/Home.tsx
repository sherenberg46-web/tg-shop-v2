import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '@/api'
import type { Product } from '@/types'
import { useStore } from '@/store'
import HeroBanner from '@/components/HeroBanner'
import ProductCard from '@/components/ProductCard'
import SubscriptionsSection from '@/components/SubscriptionsSection'
import TopUpSection from '@/components/TopUpSection'
import './marketplace.css'

type Platform = 'all' | 'ps' | 'xbox' | 'steam'
type View = 'home' | 'subs' | 'wallet'
type Tile = 'sale' | 'subs' | 'wallet' | 'games'
type Shelf = { items: Product[]; status: 'loading' | 'ready' | 'error' }
const emptyShelf = (): Shelf => ({ items: [], status: 'loading' })
const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'all', label: 'Все' }, { id: 'ps', label: 'PlayStation' },
  { id: 'xbox', label: 'Xbox' }, { id: 'steam', label: 'Steam' },
]

function matchesPlatform(p: Product, platform: Platform) {
  const value = (p.platform ?? '').toLowerCase()
  if (platform === 'all') return true
  if (platform === 'ps') return /playstation|ps[345]|ps vr|psvr/.test(value)
  if (platform === 'xbox') return /xbox/.test(value)
  return /steam/.test(value)
}

function PlatformMark({ platform }: { platform: Platform }) {
  if (platform === 'all') return null
  return (
    <svg className="market-platform-mark" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      {platform === 'ps' && <><path d="M10 2v17l4 2V7c0-1.4.4-1.7 1-1.4 1.6.7 1.1 4.2 1.1 5.8 4.5 1.7 5.5-4.8 1.8-7L10 2Z"/><path d="M8 13 2 15.4c-2.5 1.1-1.8 2.8 1 3.7L8 21v-3l-3.4-1.1L8 15.6V13Zm8 2.6 4-1.3c3.3-1 5.8 1.7 2 3.1l-6 2.2v-2.7l3.8-1.3-3.8.8z"/></>}
      {platform === 'xbox' && <><circle cx="12" cy="12" r="10"/><path d="M5 5c3.7 0 5.7 2 7 3.5C13.5 7 15.6 5 19 5M5 19c.2-4.3 3.2-7.8 7-10.5C15.8 11.2 18.8 14.7 19 19" fill="none" stroke="#182235" strokeWidth="2.5" strokeLinecap="round"/></>}
      {platform === 'steam' && <><circle cx="12" cy="12" r="10"/><path d="m3 13 6 3 6-7 3 3-7 6-6-2" fill="none" stroke="#182235" strokeWidth="2.2"/><circle cx="16.5" cy="8.5" r="4" fill="#182235"/><circle cx="16.5" cy="8.5" r="2.6" fill="currentColor"/><circle cx="9" cy="16.4" r="2.9" fill="#182235"/><circle cx="9" cy="16.4" r="1.7" fill="currentColor"/></>}
    </svg>
  )
}

function TileArt({ kind }: { kind: Tile }) {
  return (
    <svg className="market-tile-art" viewBox="0 0 88 65" aria-hidden="true">
      <defs>
        <linearGradient id={'gold-'+kind} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#fff6a1"/><stop offset=".5" stopColor="#ffd43f"/><stop offset="1" stopColor="#d78b00"/></linearGradient>
        <linearGradient id={'blue-'+kind} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#597cae"/><stop offset=".5" stopColor="#253756"/><stop offset="1" stopColor="#121a2c"/></linearGradient>
        <linearGradient id={'white-'+kind} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff"/><stop offset=".6" stopColor="#c5dcf5"/><stop offset="1" stopColor="#6d94c2"/></linearGradient>
      </defs>
      <ellipse cx="44" cy="56" rx="31" ry="5" fill="#080d19" opacity=".65"/>
      {kind === 'sale' && <g transform="rotate(-22 44 32)">
        <path d="M24 12H53L67 26 53 49H24Q19 49 19 44V17Q19 12 24 12Z" fill="url(#gold-sale)" stroke="#ffe891" strokeWidth="1.3"/>
        <circle cx="56" cy="23" r="4" fill="#624800"/>
        <path d="M56 23C72 6 77 21 66 26" fill="none" stroke="#ffcf39" strokeWidth="3" strokeLinecap="round"/>
        <path d="m31 39 15-15" stroke="#533700" strokeWidth="3.5" strokeLinecap="round"/><circle cx="32" cy="27" r="3.8" fill="none" stroke="#533700" strokeWidth="2.7"/><circle cx="45" cy="37" r="3.8" fill="none" stroke="#533700" strokeWidth="2.7"/>
      </g>}
      {kind === 'subs' && <g transform="rotate(-10 44 32)">
        <rect x="12" y="12" width="64" height="44" rx="7" fill="#bb820d"/>
        <rect x="12" y="9" width="64" height="44" rx="7" fill="url(#blue-subs)" stroke="#7196c8" strokeWidth="1.2"/>
        <path d="M37 14H51V26H63V40H51V52H37V40H25V26H37Z" transform="translate(0 -2)" fill="url(#gold-subs)" stroke="#fff1a2" strokeWidth=".7"/>
        <path d="M41 20 47 20 44 15Z M29 29H35V35H29Z M53 29a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M41 41l6 6m0-6-6 6" stroke="#936700" strokeWidth="1.1" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </g>}
      {kind === 'wallet' && <g>
        <rect x="19" y="10" width="47" height="30" rx="5" transform="rotate(-12 43 25)" fill="url(#white-wallet)" stroke="#83a8d5"/>
        <rect x="25" y="13" width="43" height="31" rx="5" transform="rotate(8 46 28)" fill="url(#gold-wallet)" stroke="#ffe891"/>
        <rect x="12" y="24" width="63" height="31" rx="8" fill="url(#blue-wallet)" stroke="#7693ba" strokeWidth="1.2"/>
        <path d="M16 29H68M16 50H68" stroke="#9cafd0" strokeOpacity=".4"/>
        <rect x="51" y="33" width="25" height="14" rx="5" fill="#263651" stroke="#8aa4c9"/><circle cx="58" cy="40" r="3" fill="url(#gold-wallet)"/>
      </g>}
      {kind === 'games' && <g>
        <path d="M24 13c8-3 15 0 20 0s12-3 20 0c8 3 12 15 15 27 4 15-3 17-10 11L55 39H33L19 51C12 57 5 55 9 40c3-12 7-24 15-27Z" fill="url(#white-games)" stroke="#e3efff"/>
        <path d="M35 15H53L57 32 50 41H38L31 32Z" fill="#25334b"/>
        <path d="M37 18H51L53 26H35Z" fill="#6aabff"/><path d="M25 23v12m-6-6h12" stroke="#314661" strokeWidth="4" strokeLinecap="round"/>
        <circle cx="62" cy="23" r="2.2" fill="#344b6a"/><circle cx="68" cy="29" r="2.2" fill="#344b6a"/><circle cx="56" cy="29" r="2.2" fill="#344b6a"/><circle cx="62" cy="35" r="2.2" fill="#344b6a"/>
        <circle cx="35" cy="38" r="5.5" fill="#15263d" stroke="#6084ae"/><circle cx="53" cy="38" r="5.5" fill="#15263d" stroke="#6084ae"/>
      </g>}
    </svg>
  )
}

export default function Home() {
  const nav = useNavigate()
  const region = useStore(s => s.region)
  const [platform, setPlatform] = useState<Platform>('all')
  const [params, setParams] = useSearchParams()
  const view: View = params.get('section') === 'subs' ? 'subs' : params.get('section') === 'wallet' ? 'wallet' : 'home'
  const setView = (next: View) => setParams(next === 'home' ? {} : { section: next })
  const [deals, setDeals] = useState<Shelf>(emptyShelf)
  const [newGames, setNewGames] = useState<Shelf>(emptyShelf)
  const [preorders, setPreorders] = useState<Shelf>(emptyShelf)
  const [top, setTop] = useState<Shelf>(emptyShelf)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const load = (params: Record<string, string | number>, set: (s: Shelf) => void) => {
      set(emptyShelf())
      api.get<Product[]>('/products', { params: { region, product_type: 'game', limit: 12, ...params }, signal: controller.signal })
        .then(r => { if (!controller.signal.aborted) set({ items: Array.isArray(r.data) ? r.data : [], status: 'ready' }) })
        .catch(() => { if (!controller.signal.aborted) set({ items: [], status: 'error' }) })
    }
    load({ task_type: 'sales' }, setDeals)
    load({ task_type: 'new_games' }, setNewGames)
    load({ task_type: 'preorders' }, setPreorders)
    load({ section: 'top15' }, setTop)
    return () => controller.abort()
  }, [region, retry])

  const discounted = deals.items.filter(p => p.discount_pct > 0 && !p.is_preorder)
  const filtered = (items: Product[]) => items.filter(p => matchesPlatform(p, platform))
  const anyItems = [discounted, newGames.items, top.items, preorders.items].some(items => filtered(items).length > 0)
  const loading = [deals, newGames, top, preorders].some(s => s.status === 'loading')
  const failed = [deals, newGames, top, preorders].some(s => s.status === 'error')

  const scrollTop = () => { window.scrollTo({ top: 0, behavior: 'auto' }); document.body.scrollTo({ top: 0, behavior: 'auto' }) }
  const openView = (next: View) => { setView(next); scrollTop() }
  const selectPlatform = (next: Platform) => { setPlatform(next); setView('home'); scrollTop() }
  const tiles: { kind: Tile; label: string; action: () => void }[] = [
    { kind: 'sale', label: 'Акции', action: () => nav('/sale') },
    { kind: 'subs', label: 'Подписки', action: () => openView('subs') },
    { kind: 'wallet', label: 'Пополнение', action: () => openView('wallet') },
    { kind: 'games', label: 'Все игры', action: () => nav('/all-games') },
  ]
  const shelf = (title: string, subtitle: string, data: Shelf, path: string, items = data.items) => {
    const visible = filtered(items)
    if (data.status === 'ready' && !visible.length) return null
    if (data.status === 'error') return null
    return <section className="market-shelf" aria-label={title}>
      <div className="market-section-head">
        <div><h2>{title}</h2><p>{subtitle}</p></div>
        {platform === 'all' && <button className="market-more" onClick={() => nav(path)}>Все <span aria-hidden="true">›</span></button>}
      </div>
      <div className="h-scroll market-shelf-track">
        {data.status === 'loading'
          ? Array.from({ length: 3 }, (_, i) => <div key={i} className="market-card-skeleton" aria-hidden="true" />)
          : visible.slice(0, 10).map(p => <ProductCard key={p.id} product={p} marketplace />)}
      </div>
    </section>
  }

  return (
    <main className="page marketplace-home">
      <div className="market-platforms" aria-label="Платформа">
        {PLATFORMS.map(p => <button key={p.id} className={'market-platform' + (platform === p.id && view === 'home' ? ' is-active' : '')} aria-pressed={platform === p.id && view === 'home'} onClick={() => selectPlatform(p.id)}><PlatformMark platform={p.id}/>{p.label}</button>)}
      </div>

      {view === 'home' && platform === 'all' && <>
        <HeroBanner products={discounted} loading={deals.status === 'loading'} />
        <div className="market-quick-grid" aria-label="Разделы магазина">
          {tiles.map(tile => <button className={'market-quick market-quick--'+tile.kind} key={tile.kind} onClick={tile.action}><TileArt kind={tile.kind}/><span>{tile.label}</span></button>)}
        </div>
      </>}

      {view !== 'home' ? <>
        <button className="market-back" onClick={() => openView('home')}>‹ На главную</button>
        {view === 'subs' ? <SubscriptionsSection/> : <TopUpSection/>}
      </> : <>
        {shelf('Горячие предложения', 'Выгодные игры прямо сейчас', deals, '/sale/all', discounted)}
        {shelf('Новинки', 'Свежие релизы', newGames, '/new-games')}
        {shelf('Популярные игры', 'Рекомендуем обратить внимание', top, '/all-games')}
        {shelf('Предзаказы', 'Будущие релизы', preorders, '/preorders')}
        {failed && <div className="market-empty" role="status"><p>Не все подборки загрузились.</p><button onClick={() => setRetry(n => n + 1)}>Повторить</button></div>}
        {!loading && !anyItems && !failed && <div className="market-empty" role="status"><h2>Пока нет товаров в этой подборке</h2><p>Посмотрите другие платформы или общий каталог.</p><button onClick={() => selectPlatform('all')}>Все предложения</button></div>}
        {platform === 'all' && <><SubscriptionsSection/><TopUpSection/></>}
      </>}
    </main>
  )
}
