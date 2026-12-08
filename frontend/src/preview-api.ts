// Isolated, browser-local demo. No request is forwarded to a live API.
import type { AxiosAdapter } from 'axios'
import { DEFAULT_PRICE_SETTINGS } from '@/utils/price'
import type { Product, CartItem } from '@/types'

const game = (id: number, title: string, platform: string, price: number, pct: number, steam: number, preorder = false): Product => ({
  id, title, platform, category_id: 1, description: 'Демонстрационная карточка для проверки нового дизайна. Цена и наличие не являются публичным предложением.',
  image_url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + steam + '/library_600x900.jpg',
  price_byn: price, price_byn_tr: price+5, price_uah: null, price_try: null, price_inr: null, price_pln: null,
  rating: 85, discount_pct: pct, discount_until: null, is_featured: true, release_date: null, product_type: 'game',
  is_preorder: preorder, genre: 'Action', requires_ps_plus: false, editions: [],
})
// All prices below are isolated demonstration values, not live offers.
const serviceCover = (title: string, color: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" rx="24" fill="'+color+'"/><path d="M510 10l120 120-120 120-120-120z" fill="#ffffff" opacity=".12"/><text x="40" y="75" font-size="25" font-family="sans-serif" fill="#fff">GAMESTORE • DEMO</text><text x="40" y="210" font-size="32" font-weight="bold" font-family="sans-serif" fill="#fff">'+title+'</text></svg>')
const wallets = [
  {code:'UA', unit:'грн', amounts:[400,600,1000,2000,3000,4000], rate:.09, color:'#174495'},
  {code:'TR', unit:'лир', amounts:[250,500,750,1000,1500,2000], rate:.1, color:'#90394c'},
  {code:'PL', unit:'PLN', amounts:[50,100,200,300], rate:1.1, color:'#674469'},
  {code:'IN', unit:'INR', amounts:[1000,2000,3000,4000], rate:.05, color:'#a85c29'},
]
const services: Product[] = wallets.flatMap((w,wi)=>w.amounts.map((amount,i)=>{
  const title='PS Store '+w.code+' '+amount+' '+w.unit
  const price=Math.ceil(amount*w.rate)
  return {...game(100+wi*20+i,title,'PS5',price,0,1091500),product_type:'topup',price_byn_tr:price,image_url:serviceCover(title,w.color)}
}))
const tiers = [
  {title:'PS Plus Essential',ua:[40,80,225],tr:[55,80,225],color:'#9c7420'},
  {title:'PS Plus Extra',ua:[50,120,260],tr:[55,140,370],color:'#405eaf'},
  {title:'PS Plus Deluxe',ua:[60,130,280],tr:[55,150,435],color:'#40365c'},
  {title:'EA Play',ua:[40,0,120],tr:[35,0,150],color:'#a33b55'},
]
const subscriptions: Product[] = tiers.flatMap((tier,i)=>[1,3,12].flatMap((period,j)=>{
  if(!tier.ua[j]) return []
  const title=tier.title+' '+period+' мес.'
  return [{...game(300+i*10+j,title,'PS5',tier.ua[j],0,1091500),product_type:'subscription',price_byn_tr:tier.tr[j],image_url:serviceCover(title,tier.color)}]
}))
const products: Product[] = [
  game(1,'Cyberpunk 2077','PS5',60,60,1091500),
  game(2,'Red Dead Redemption 2','PS4',70,50,1174180),
  game(3,'Hogwarts Legacy','PS5',65,65,990080),
  game(4,'HELLDIVERS 2','PS5',95,25,553850),
  game(5,'Forza Horizon 5','Xbox Series X',85,40,1551360),
  game(6,'Baldur’s Gate 3','Steam',110,20,1086940),
  game(7,'God of War Ragnarök','PS5',105,30,2322010),
  game(8,'Ghost of Tsushima','PS5',100,25,2215430),
  game(9,'ELDEN RING','Steam',90,40,1245620),
  ...services,
  ...subscriptions,
]
const banners = [
  {id:1,title:'Большие игры.\nБольшие скидки',subtitle:'Демонстрационные предложения',image_url:'/images/banners/big-games.jpg',link_url:'/sale',sort_order:1},
  {id:2,title:'Горячие предложения',subtitle:'Подборка игр со скидкой',image_url:'/images/banners/hot-deals.jpg',link_url:'/sale/all',sort_order:2},
]
let cart: CartItem[] = []
const favourites = new Set<number>()
export const previewAdapter: AxiosAdapter = async config => {
  const url = new URL(config.url || '/', 'https://preview.invalid')
  const path = url.pathname
  const params = config.params || {}
  const method = (config.method || 'get').toLowerCase()
  let data: unknown = []
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {}
  const match = path.match(/^\/products\/(\d+)(\/editions)?$/)
  if (method === 'get' && path === '/settings') data = DEFAULT_PRICE_SETTINGS
  else if (method === 'get' && path === '/banners') data = banners
  else if (method === 'get' && path === '/products') {
    let list = products.filter(p => !params.product_type || p.product_type === params.product_type)
    if (params.task_type === 'preorders' || params.section === 'preorder') list = []
    else if (params.task_type === 'sales' || params.sort === 'discount') list = list.filter(p=>p.discount_pct>0).sort((a,b)=>b.discount_pct-a.discount_pct)
    else if (params.task_type === 'new_games' || params.section) list = list.filter(p=>p.product_type==='game')
    if (params.search) list = list.filter(p=>p.title.toLowerCase().includes(String(params.search).toLowerCase()))
    const offset = Number(params.offset || 0)
    data = list.slice(offset,offset+Number(params.limit || 50))
  } else if (method === 'get' && match) data = match[2] ? [] : products.find(p=>p.id===Number(match[1])) || null
  else if (method === 'get' && path === '/favourites') data = products.filter(p=>favourites.has(p.id))
  else if (/^\/favourites\/\d+$/.test(path) && ['post','delete'].includes(method)) {
    const id = Number(path.split('/').pop())
    if(method==='post') favourites.add(id); else favourites.delete(id)
    data={ok:true}
  } else if (path === '/cart' && method === 'get') data = cart
  else if (path === '/cart' && method === 'post') {
    const p=products.find(p=>p.id===Number(body.product_id))
    if(p) {
      const region=body.region==='TR'?'TR':'UA'
      const item=cart.find(i=>i.product_id===p.id && i.region===region)
      if(item) item.quantity+=1
      else cart.push({id:Date.now(),product_id:p.id,quantity:1,region,title:p.title,image_url:p.image_url,price:region==='TR'?p.price_byn_tr:p.price_byn})
    }
    data={ok:true}
  } else if (/^\/cart\/\d+$/.test(path) && ['put','delete'].includes(method)) {
    const id=Number(path.split('/').pop())
    const qty=Number(params.quantity || 0)
    if(method==='delete'||qty<=0) cart=cart.filter(i=>i.id!==id)
    else cart=cart.map(i=>i.id===id?{...i,quantity:Math.min(99,qty)}:i)
    data={ok:true}
  } else if (path === '/cart' && method==='delete') { cart=[]; data={ok:true} }
  else if (method !== 'get') throw new Error('В тестовой версии отправка заказов и изменение серверных данных отключены.')
  return {data,status:200,statusText:'OK (preview)',headers:{},config}
}
