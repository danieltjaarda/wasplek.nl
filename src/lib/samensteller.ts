import MODULES from '@/data/kast-modules.json';

// ============================================================
// De samensteller: een eigen combinatie bouwen uit losse onderdelen
// ------------------------------------------------------------
// Een combinatie bestaat uit kolommen naast elkaar. Elke kolom begint met een
// onderkast (soms met machine) en kan daarboven een bovenkast krijgen. De
// onderdelen en hun prijzen staan in src/data/kast-modules.json (gemaakt door
// `node scripts/modules-importeren.mjs`); de regels hieronder bepalen wat op
// wat past.
// ============================================================

export type Kleur = 'wit' | 'antraciet';
export type Greep = 'zwart' | 'zilver';

export interface ModuleUitvoering {
  id: string;
  sku: string;
  prijs: number;
  was: number | null;
  leverbaar: boolean;
  foto: string;
}

export interface KastModule {
  code: string;
  naam: string;
  uitleg: string;
  soort: 'onder' | 'boven';
  breedte: number;
  hoogte: number;
  uitvoeringen: Record<string, ModuleUitvoering>;
}

/** Een kolom: de onderkast eerst, daarna wat erbovenop staat. */
export interface Kolom {
  sleutel: string;
  modules: KastModule[];
}

export const KLEUREN: Array<{ waarde: Kleur; naam: string; tint: string }> = [
  { waarde: 'wit', naam: 'Wit', tint: '#FFFFFF' },
  { waarde: 'antraciet', naam: 'Antraciet', tint: '#3F4245' },
];

export const GREPEN: Array<{ waarde: Greep; naam: string; tint: string }> = [
  { waarde: 'zwart', naam: 'Zwart', tint: '#111827' },
  { waarde: 'zilver', naam: 'Zilver', tint: '#C9CCD1' },
];

/** De hoogte van de ruimte waarin getekend wordt, en de hoogste stapel die daarin past (cm). */
export const RUIMTE_HOOGTE = 240;
export const MAX_HOOGTE = 238;

/** Lage onderkasten: daar komt een aanrechtblad op, geen bovenkast. */
const ZONDER_BOVENKAST = ['WDSP', 'WDUS'];
/** Alleen de lage bovenkasten mogen op elkaar gestapeld worden. */
const STAPELBARE_BOVENKASTEN = ['WDA68', 'WDA50'];

export const ALLE_MODULES = MODULES as unknown as KastModule[];

export function uitvoeringVan(module: KastModule, kleur: Kleur, greep: Greep): ModuleUitvoering | undefined {
  return module.uitvoeringen[`${kleur}-${greep}`];
}

export function kolomHoogte(kolom: Kolom): number {
  return kolom.modules.reduce((som, module) => som + module.hoogte, 0);
}

/**
 * Past dit onderdeel? Zonder kolom: als begin van een nieuwe kolom (een
 * onderkast). Met kolom: als bovenkast erbovenop.
 */
export function pastErbij(module: KastModule, kolom: Kolom | null): boolean {
  if (!kolom) return module.soort === 'onder' && module.hoogte <= MAX_HOOGTE;

  const onderkast = kolom.modules[0];
  const bovenste = kolom.modules[kolom.modules.length - 1];
  if (!onderkast || ZONDER_BOVENKAST.includes(onderkast.code)) return false;
  // Eén bovenkast per kolom, behalve lage bovenkasten: die mogen op elkaar.
  const magErbovenop =
    kolom.modules.length === 1 ||
    (STAPELBARE_BOVENKASTEN.includes(bovenste.code) && STAPELBARE_BOVENKASTEN.includes(module.code));
  return (
    magErbovenop &&
    module.soort === 'boven' &&
    module.breedte === onderkast.breedte &&
    kolomHoogte(kolom) + module.hoogte <= MAX_HOOGTE
  );
}

export function keuzesVoor(kolom: Kolom | null): KastModule[] {
  return ALLE_MODULES.filter(module => pastErbij(module, kolom));
}

export interface Overzicht {
  prijs: number;
  /** Wat het zonder korting zou kosten; gelijk aan `prijs` als er geen korting is. */
  was: number;
  breedte: number;
  hoogte: number;
  aantal: number;
  /** Onwaar als een gekozen onderdeel in deze kleur en greep niet leverbaar is. */
  leverbaar: boolean;
  /** Er staat een lage onderkast in: daar hoort een aanrechtblad op. */
  metAanrecht: boolean;
}

export function overzichtVan(kolommen: Kolom[], kleur: Kleur, greep: Greep): Overzicht {
  let prijs = 0;
  let was = 0;
  let breedte = 0;
  let hoogte = 0;
  let aantal = 0;
  let leverbaar = true;
  let metAanrecht = false;
  for (const kolom of kolommen) {
    breedte += kolom.modules[0]?.breedte ?? 0;
    hoogte = Math.max(hoogte, kolomHoogte(kolom));
    for (const module of kolom.modules) {
      const uitvoering = uitvoeringVan(module, kleur, greep);
      aantal++;
      if (ZONDER_BOVENKAST.includes(module.code)) metAanrecht = true;
      if (!uitvoering || !uitvoering.leverbaar) {
        leverbaar = false;
        continue;
      }
      prijs += uitvoering.prijs;
      was += uitvoering.was ?? uitvoering.prijs;
    }
  }
  const rond = (bedrag: number) => Math.round(bedrag * 100) / 100;
  return { prijs: rond(prijs), was: rond(was), breedte, hoogte, aantal, leverbaar, metAanrecht };
}

/** Maten zonder overbodige nul: 67.5 → "67,5", 68 → "68". */
export function cm(waarde: number): string {
  return String(Math.round(waarde * 10) / 10).replace('.', ',');
}
