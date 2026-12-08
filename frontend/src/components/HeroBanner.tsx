import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/api'
import type { Product } from '@/types'
import { useStore } from '@/store'
import { formatBYN } from '@/utils/price'

interface ApiBanner {
  id: number
  title: string
  subtitle: string
  image_url: string
  link_ua: string
  link_tr: string
  link_url: string
  gradient: string
  sort_order: number
  collection_slug: string
}
interface Slide { id: string; title: string; subtitle: string; image?: string; gradient?: string; link: string; kicker: string; cta: string }
interface Props { products?: Product[]; loading?: boolean }

export default function HeroBanner({ products = [], loading = false }: Props) {
  const nav = useNavigate()
  const region = useStore(s => s.region)
  const [banners, setBanners] = useState<ApiBanner[]>([])
  const [current, setCurrent] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const pausedUntil = useRef(0)
  useEffect(() => {
    const controller = new AbortController()
    api.get<ApiBanner[]>('/banners', { signal: controller.signal }).then(r => {
      if (!controller.signal.aborted && Array.isArray(r.data)) setBanners(r.data)
    }).catch(() => {})
    return () => controller.abort()
  }, [])
  const slides: Slide[] = [
    ...banners.slice().sort((a,b) => a.sort_order-b.sort_order).slice(0,5).map(b => ({
      id: 'banner-'+b.id, title: b.title, subtitle: b.subtitle, image: b.image_url, gradient: b.gradient,
      link: b.collection_slug ? '/collection/'+b.collection_slug : (region === 'TR' ? b.link_tr : b.link_ua) || b.link_url || '',
      kicker: 'GameStore', cta: 'Смотреть'
    })),
    ...products.filter(p => p.image_url && !p.is_preorder).slice(0,3).map(p => {
      const price = region === 'TR' ? p.price_byn_tr ?? p.price_byn : p.price_byn
      return { id: 'game-'+p.id, title: p.title, subtitle: price != null ? formatBYN(price) : 'Подробнее об игре', image: p.image_url?.replace(/library_600x900\.jpg$/, "header.jpg") ?? undefined,
        link: '/product/'+p.id, kicker: p.discount_pct > 0 ? 'Скидка до '+p.discount_pct+'%' : 'В каталоге', cta: 'Подробнее' }
    })
  ]
  if (!slides.length) slides.push({ id: 'fallback', title: 'Открой мир игр', subtitle: loading ? 'Загружаем предложения' : 'Игры, подписки и выгодные предложения', link: '/sale', kicker: 'GameStore', cta: 'Смотреть акции' })
  const goTo = (i: number, smooth = true) => {
    const el = track.current
    if (!el) return
    const item = el.children[i] as HTMLElement | undefined
    if (!item) return
    const left = item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2
    el.scrollTo({ left, behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
    setCurrent(i)
  }
  useEffect(() => {
    if (current >= slides.length) goTo(0, false)
  }, [current, slides.length])
  useEffect(() => {
    if (slides.length < 2) return
    const id = window.setInterval(() => {
      if (document.hidden || Date.now() < pausedUntil.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      goTo((current + 1) % slides.length)
    }, 5500)
    return () => window.clearInterval(id)
  }, [current, slides.length])
  const activate = (link: string) => {
    if (link.startsWith('/') && !link.startsWith('//')) nav(link)
    else if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener,noreferrer')
  }
  const updateCurrent = () => {
    const el = track.current
    if (!el) return
    const center = el.scrollLeft + el.clientWidth/2
    let best = 0, distance = Infinity
    Array.from(el.children).forEach((child,i) => {
      const item = child as HTMLElement
      const d = Math.abs(item.offsetLeft + item.offsetWidth/2 - center)
      if (d < distance) { distance = d; best = i }
    })
    setCurrent(best)
  }
  return <section className="market-hero" aria-label="Акции и предложения">
    <div ref={track} className="market-hero-track" onScroll={updateCurrent} onPointerDown={() => { pausedUntil.current = Date.now()+15000 }} onFocusCapture={() => { pausedUntil.current = Date.now()+15000 }}>
      {slides.map((s,i) => <button type="button" key={s.id} className={"market-hero-slide "+(s.id.startsWith("game-")?"market-hero-game":"market-hero-promo")} style={s.gradient ? {background: s.gradient} : undefined} onClick={() => activate(s.link)} disabled={!s.link}>
        {s.image && <img src={s.image} alt="" loading={i === 0 ? 'eager' : 'lazy'} onError={e => {e.currentTarget.style.display = 'none'}}/>}
        <span className="market-hero-shade"/>
        <span className="market-hero-copy"><span className="market-hero-kicker">{s.kicker}</span><span className="market-hero-title">{s.title}</span>{s.subtitle && <span className="market-hero-sub">{s.subtitle}</span>}{s.link && <span className="market-hero-cta">{s.cta} ›</span>}</span>
      </button>)}
    </div>
    {slides.length > 1 && <div className="market-hero-dots">{slides.map((s,i) => <button key={s.id} type="button" className="market-hero-dot" aria-label={'Баннер '+(i+1)} aria-current={i===current} onClick={() => {pausedUntil.current=Date.now()+15000;goTo(i)}}/>)}</div>}
  </section>
}
