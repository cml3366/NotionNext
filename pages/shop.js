import { PageMeta, SectionIntro } from '@/components/culture/Shell'
import { productTemplates } from '@/lib/culture/catalog'
export default function Shop() {
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta title='文化商店' />
      <SectionIntro
        eyebrow='OBJECTS WITH CULTURAL SOUL'
        title='文化，走进日常。'
        description='一间正在准备中的文化商店。将思想、审美与日常之用，放在一起。'
      />
      <div className='cw-products'>
        {productTemplates.map(p => (
          <article className='cw-product' key={p.id}>
            <div className={`cw-product-art cw-product-art-${p.id}`}>
              <span aria-hidden='true'>{p.mark}</span>
              <span className='cw-badge'>即将推出</span>
            </div>
            <div className='cw-product-copy'>
              <span className='cw-eyebrow'>{p.category}</span>
              <h2>{p.name}</h2>
              <p>{p.description}</p>
              <button disabled className='cw-button cw-button-muted'>
                敬请期待
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className='cw-shop-notice'>
        <h3>好物值得等待。</h3>
        <p>
          商品正在筹备中，当前没有在售商品，也不会收取费用。上架后将公布实物图片、规格、价格与售后说明。
        </p>
      </div>
    </div>
  )
}
Shop.culture = true
