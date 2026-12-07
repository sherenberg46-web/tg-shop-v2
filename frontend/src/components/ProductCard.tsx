import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import api from '@/api'
import type { Product } from '@/types'
import { formatBYN } from '@/utils/price'
import { useStore } from '@/store'

interface Props { product: Product; marketplace?: boolean }

export default function ProductCard({ product, marketplace = false }: Props) {
  const nav = useNavigate()
  const region = useStore(s => s.region)
  const userId = useStore(s => s.userId)
  const isFav = useStore(s => s.favouriteIds.has(product.id))
  const toggleFavourite = useStore(s => s.toggleFavourite)
  const [favBusy, setFavBusy] = useState(false)
  const [favError, setFavError] = useState(false)
  const changeFavourite = async () => {
    if (!userId || favBusy) return
    setFavBusy(true); setFavError(false)
    try {
      if (isFav) await api.delete(`/favourites/${product.id}`)
      else await api.post(`/favourites/${product.id}`)
      toggleFavourite(product.id)
    } catch { setFavError(true) }
    finally { setFavBusy(false) }
  }
  const byn = region === 'TR'
    ? (product.price_byn_tr ?? product.price_byn)
    : product.price_byn
  const isSubscription = product.product_type === 'subscription'
  const isTopup = product.product_type === 'topup'

  const pct = product.discount_pct ?? 0
  const oldByn = (byn != null && !isSubscription && !isTopup && pct > 0 && pct < 100)
    ? Math.round(byn / (1 - pct / 100))
    : null

  const discountLabel = oldByn != null && oldByn > byn!
    ? `-${Math.round((1 - byn! / oldByn) * 100)}%`
    : null

  return (
    <article
      className="product-card"
      onClick={marketplace ? undefined : () => nav(`/product/${product.id}`)}
      role={marketplace ? undefined : "button"}
      tabIndex={marketplace ? undefined : 0}
      onKeyDown={marketplace ? undefined : e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nav(`/product/${product.id}`) } }}
    >
      {marketplace && <Link className="market-card-link" to={`/product/${product.id}`} aria-label={product.title}/>}
      <div className="product-card__img-wrap">
        <img
          className="product-card__img"
          src={product.image_url ?? ''}
          alt={product.title}
          loading="lazy"
          onError={e => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden' }}
        />
        {discountLabel && !isSubscription && !isTopup && (
          <span className="product-card__discount">{discountLabel}</span>
        )}
        {marketplace && <button type="button" className="market-favourite" aria-label={isFav ? "Убрать из избранного" : "В избранное"} aria-pressed={isFav} disabled={!userId || favBusy} onClick={changeFavourite}><svg viewBox="0 0 24 24" fill={isFav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.9 8.9 8.8-8.9a5.5 5.5 0 0 0 0-7.8Z"/></svg></button>}
        {product.is_preorder && (
          <span className="product-card__discount" style={{ background: '#f59e0b' }}>Предзаказ</span>
        )}
        {product.platform && !isSubscription && !isTopup && (
          <span className="product-card__platform">{product.platform}</span>
        )}
      </div>

      <div className="product-card__body">
        {product.genre && !isSubscription && !isTopup && (
          <p style={{
            fontSize: 10, fontWeight: 600, color: 'var(--text-hint)',
            textTransform: 'uppercase', letterSpacing: 0.5,
            marginBottom: 2, lineHeight: 1,
          }}>{product.genre.split(',')[0]}</p>
        )}
        <p className="product-card__title">{product.title}</p>
        {marketplace && favError && <p role="status" style={{fontSize: 10, color: "#ffb3b3"}}>Не удалось обновить избранное</p>}
        <div className="product-card__prices">
          {byn != null ? (
            <>
              <span className="product-card__price">{formatBYN(byn)}</span>
              {oldByn != null && oldByn > byn && (
                <span className="product-card__old">{formatBYN(oldByn)}</span>
              )}
            </>
          ) : (
            <span className="product-card__price" style={{ color: 'var(--text-hint)' }}>—</span>
          )}
        </div>
        {pct > 0 && product.discount_until && (
          <p style={{ fontSize: 10, color: '#ef4444', fontWeight: 600, marginTop: 2 }}>
            до {new Date(product.discount_until).toLocaleDateString('ru', { day: 'numeric', month: 'short' })}
          </p>
        )}
      </div>
    </article>
  )
}
