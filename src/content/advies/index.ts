import type { Artikel } from './soort';
import ikeaWasmachinekast from './ikea-wasmachinekast';
import wasmachinekastPraxis from './wasmachinekast-praxis';
import stapelkit from './stapelkit-wasmachine-droger';
import bijkeukenKasten from './bijkeuken-kasten';
import afmetingenWasmachine from './afmetingen-wasmachine';
import lekbakWasmachine from './lekbak-wasmachine';
import wasmachineAansluiten from './wasmachine-aansluiten';
import opEenGroep from './wasmachine-en-droger-op-1-groep';

// ============================================================
// Alle adviesartikelen
// ------------------------------------------------------------
// De volgorde hier is de volgorde op /advies. Een nieuw artikel: een bestand
// in deze map maken (zie soort.ts voor de velden) en het hier toevoegen. De
// pagina, de sitemap en de links elders op de site volgen dan vanzelf.
// ============================================================

export const ARTIKELEN: Artikel[] = [
  ikeaWasmachinekast,
  afmetingenWasmachine,
  stapelkit,
  bijkeukenKasten,
  wasmachineAansluiten,
  lekbakWasmachine,
  opEenGroep,
  wasmachinekastPraxis,
];

export function artikelVan(slug: string): Artikel | undefined {
  return ARTIKELEN.find(artikel => artikel.slug === slug);
}

export type { Artikel } from './soort';
