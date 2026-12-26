/**
 * The three original Figma-exported images share the same 1920×819 canvas
 * and contain real alpha transparency. Compose them in their resting positions
 * rather than using the black-backed flattened intro artwork.
 */
export default function BrandLogo() {
  return <span className="brand-logo" aria-hidden="true">
    <img src="/media/parking/fixed.webp" alt="" width={1920} height={819} fetchPriority="high"/>
    <img src="/media/parking/car.webp" alt="" width={1920} height={819} fetchPriority="high"/>
    <img src="/media/parking/underline.webp" alt="" width={1920} height={819} fetchPriority="high"/>
  </span>;
}
