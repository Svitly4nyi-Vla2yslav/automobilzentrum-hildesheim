import type {Vehicle} from './types';

export type VehicleStatus = Vehicle['status'];
export type EditorIssue = {step: 0 | 3; message: string};

// A listing may be saved or published without equipment or an additional
// equipment confirmation. The dealership is responsible for accurate claims.
export function vehicleSaveIssue(v: Partial<Vehicle>): EditorIssue | null {
  const validNumber = (n: unknown, min: number, max: number, integer = true) =>
    typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n));
  if (!v.make?.trim() || !v.model?.trim() || !v.fuel || !v.transmission || !v.body ||
      !validNumber(v.year, 1900, 2100) || !validNumber(v.mileage, 0, 2_000_000) || !validNumber(v.power, 0, 3000)) {
    return {step: 0, message: 'Bitte prüfen Sie Marke, Modell, Baujahr, Kilometerstand, Kraftstoff, Getriebe, Karosserie und Leistung.'};
  }
  if (!validNumber(v.price, 0, 10_000_000, false)) {
    return {step: 3, message: 'Bitte geben Sie einen gültigen Verkaufspreis ein oder wählen Sie „Preis auf Anfrage“.'};
  }
  if ((v.price ?? 0) > 0 && (!v.financeMode || v.financeMode === 'finance' || v.financeMode === 'both') &&
      (v.financeDownPct || 0) + (v.financeBalloonPct || 0) > 100) {
    return {step: 3, message: 'Anzahlung und Schlussrate dürfen zusammen nicht mehr als 100 % betragen.'};
  }
  return null;
}

export function toggleEquipment(items: readonly string[], item: string): string {
  return (items.includes(item) ? items.filter(x => x !== item) : [...items, item]).join('\n');
}

export function editorPrimaryAction(v: Partial<Vehicle>, initial: Partial<Vehicle>, demoMode: boolean) {
  const status: VehicleStatus = v.status === 'draft' || !v.status ? 'available' : v.status;
  const isPublishing = status === 'available' && initial.status !== 'available';
  const label = isPublishing
    ? v.demo && !demoMode ? 'Vorschau veröffentlichen' : 'Fahrzeug veröffentlichen'
    : status === 'available' ? 'Änderungen speichern' : 'Status speichern';
  return {status, label};
}
