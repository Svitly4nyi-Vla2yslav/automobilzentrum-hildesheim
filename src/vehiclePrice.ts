// The existing database requires a numeric price. Zero is the persisted
// "price on request" sentinel, not a free vehicle or a financing quote.
export const PRICE_ON_REQUEST = 'Preis auf Anfrage';
export const hasVehiclePrice = (price: unknown): price is number =>
  typeof price === 'number' && Number.isFinite(price) && price > 0;
const formatPrice = new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2});
export const vehiclePriceLabel = (price: unknown) =>
  hasVehiclePrice(price) ? formatPrice.format(price) : PRICE_ON_REQUEST;
export function matchesVehiclePrice(price: unknown, filter: string) {
  if (!filter) return true;
  if (filter === 'on-request') return !hasVehiclePrice(price);
  return hasVehiclePrice(price) && price <= Number(filter);
}
export function compareVehiclePrices(a: unknown, b: unknown, descending = false) {
  // Unknown prices always follow known prices, including descending sorts.
  if (!hasVehiclePrice(a)) return hasVehiclePrice(b) ? 1 : 0;
  if (!hasVehiclePrice(b)) return -1;
  return descending ? b - a : a - b;
}
