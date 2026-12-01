'use client';

import { useEffect } from 'react';

// ============================================================
// Laadanimatie voor foto's
// ------------------------------------------------------------
// Een vak (of een losse <img>) met de klasse `foto-laadt` toont een zachte
// glans zolang de foto er nog niet is. Dit onderdeel staat één keer in de
// opmaak van de site en houdt bij welke foto's binnen zijn:
//   - de foto krijgt `data-geladen`; kwam hij binnen terwijl je keek ("nu"),
//     dan vloeit hij zacht in beeld;
//   - het vak krijgt `data-geladen` zodra zijn eerste foto er is, en stopt
//     dan met glanzen (een tweede foto in het vak is een laag eroverheen).
// De stijl staat in globals.css onder "Foto's die nog laden".
// Zonder dit script blijven foto's gewoon zichtbaar; alleen het stoppen van de
// glans en het invloeien vervallen dan.
// ============================================================

/** Foto's die nog niet als geladen zijn aangemerkt. */
const NOG_NIET = '.foto-laadt img:not([data-geladen]), img.foto-laadt:not([data-geladen])';

function merkAan(foto: HTMLImageElement, wanneer: 'al' | 'nu') {
  foto.setAttribute('data-geladen', wanneer);
  const vak = foto.parentElement?.closest('.foto-laadt');
  if (vak && vak.querySelector('img') === foto) vak.setAttribute('data-geladen', wanneer);
}

export default function FotoLader() {
  useEffect(() => {
    // Een foto is binnen (of mislukt): de glans kan weg.
    const bijLaden = (gebeurtenis: Event) => {
      const doel = gebeurtenis.target;
      if (doel instanceof HTMLImageElement && doel.closest('.foto-laadt')) merkAan(doel, 'nu');
    };
    // Foto's die er al waren voordat dit script begon, of die uit het geheugen van de browser komen
    // zonder seintje: die staan er al, dus zonder invloeien.
    const veeg = () => {
      document.querySelectorAll<HTMLImageElement>(NOG_NIET).forEach(foto => {
        if (foto.complete && foto.naturalWidth > 0) merkAan(foto, 'al');
      });
    };

    // `load` en `error` van een foto komen niet vanzelf bij het document aan; in de vangfase wel.
    document.addEventListener('load', bijLaden, true);
    document.addEventListener('error', bijLaden, true);
    veeg();
    const timer = window.setInterval(veeg, 2000);
    return () => {
      document.removeEventListener('load', bijLaden, true);
      document.removeEventListener('error', bijLaden, true);
      window.clearInterval(timer);
    };
  }, []);

  return null;
}
