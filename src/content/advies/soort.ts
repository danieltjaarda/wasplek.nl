import type { ComponentType } from 'react';

// ============================================================
// Wat een adviesartikel is
// ------------------------------------------------------------
// Elk artikel staat in een eigen bestand in deze map en is gericht op één
// zoekwoord. Dat zoekwoord staat in de paginatitel, de hoofdkop, het adres
// en de eerste alinea; varianten staan in tussenkoppen en lopende tekst.
// De lijst met alle artikelen staat in index.ts.
// ============================================================

export interface Artikel {
  /** Het adres: /advies/<slug>. */
  slug: string;
  /** Het zoekwoord waar dit artikel op gericht is (alleen ter documentatie). */
  zoekwoord: string;
  /** De hoofdkop (h1). */
  titel: string;
  /** De paginatitel voor zoekmachines, zonder de winkelnaam. */
  metaTitel: string;
  /** De omschrijving voor zoekmachines (hooguit 155 tekens). */
  omschrijving: string;
  /** De eerste alinea, direct onder de kop. */
  intro: string;
  /** Eén zin voor op de kaart in het overzicht. */
  kort: string;
  foto: { src: string; alt: string; width: number; height: number };
  /** Datum van plaatsing en van de laatste wijziging (jjjj-mm-dd). */
  datum: string;
  bijgewerkt: string;
  /** Leestijd in minuten. */
  leestijd: number;
  /** Kasten die onder het artikel getoond worden (het adresdeel van de productpagina). */
  kasten?: string[];
  /** De kop boven die kasten. */
  kastenKop?: string;
  /** Vragen met antwoorden onderaan; gaan ook als gestructureerde gegevens naar zoekmachines. */
  vragen?: Array<{ vraag: string; antwoord: string }>;
  /** De tekst van het artikel. */
  Inhoud: ComponentType;
}
