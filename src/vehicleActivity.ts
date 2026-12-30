type ActivityDates = {createdAt?: string; updatedAt?: string; demo?: boolean};
export type VehicleActivity = 'new' | 'updated';
export const VEHICLE_ACTIVITY_BADGE_MS = 7 * 24 * 60 * 60 * 1000;

const parseDate = (value?: string): number => {
  const ms = value ? Date.parse(value) : NaN;
  return Number.isFinite(ms) ? ms : 0;
};

// Old records without an update timestamp still use their creation date.
export const vehicleActivityTime = (v: ActivityDates) =>
  Math.max(parseDate(v.createdAt), parseDate(v.updatedAt));

export function newestVehicleActivity<T extends ActivityDates>(vehicles: readonly T[]): T[] {
  return [...vehicles].sort((a,b) =>
    vehicleActivityTime(b) - vehicleActivityTime(a) ||
    parseDate(b.createdAt) - parseDate(a.createdAt));
}

export function vehicleActivityBadge(v: ActivityDates, now = Date.now()): VehicleActivity | null {
  if (v.demo) return null; // A preview is not a new real vehicle.
  const created = parseDate(v.createdAt), updated = parseDate(v.updatedAt);
  const latest = Math.max(created, updated);
  if (!latest || latest > now + 60_000 || now - latest >= VEHICLE_ACTIVITY_BADGE_MS) return null;
  return updated > created ? 'updated' : 'new';
}

export const vehicleActivityLabels: Record<VehicleActivity,string> = {new:'Neu',updated:'Aktualisiert'};
