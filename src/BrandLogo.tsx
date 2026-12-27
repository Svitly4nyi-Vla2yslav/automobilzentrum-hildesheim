/**
 * The three original Figma-exported images share the same 1920×819 canvas
 * and contain real alpha transparency. Compose them in their resting positions
 * rather than using the black-backed flattened intro artwork.
 */
/** Independent, transparent light field. No duplicated or clipped logo bitmap. */
export function LogoGlow({variant}:{variant:'intro'|'header'}) {
  return <span className={'logo-light-field '+(variant==='intro'?'parking-flash':'header-logo-glow')} aria-hidden="true">
    <span className="logo-light logo-light-headlight"/>
    <span className="logo-light logo-light-underline"/>
  </span>;
}

export default function BrandLogo({glow=false}:{glow?:boolean}) {
  return <span className="brand-logo" aria-hidden="true">
    <img src="/media/parking/fixed.webp" alt="" width={1920} height={819} fetchPriority="high"/>
    <img src="/media/parking/car.webp" alt="" width={1920} height={819} fetchPriority="high"/>
    <img src="/media/parking/underline.webp" alt="" width={1920} height={819} fetchPriority="high"/>
    {glow&&<LogoGlow variant="header"/>}
  </span>;
}
