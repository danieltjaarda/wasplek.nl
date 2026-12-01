# Wasplek

De webshop van Wasplek (wasplek.nl): wasmachinekasten voor wasmachine en droger.
Gebouwd met Next.js. Live via Vercel; een push naar `main` zet de site opnieuw live.

## Lokaal draaien

```bash
npm install
npm run dev -- -p 3700
```

Zonder instellingen draait de winkel met de catalogus uit `src/data/kasten.json`.
Bestellingen worden dan niet bewaard.

## Instellingen (omgevingsvariabelen)

Vul deze in bij het project in Vercel. Zet nooit een sleutel in de code: deze opslagplaats is openbaar.

| Naam | Waarvoor | Nodig |
|---|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | opslag van bestellingen, voorraad en kortingscodes (Upstash Redis) | ja, zonder kan er niet besteld worden |
| `MOLLIE_API_KEY` | online betalen | ja |
| `ADMIN_SECRET` | wachtwoord van het beheer (`/admin`); zonder is het beheer op slot | ja |
| `CRM_MOLLIE_WEBHOOK_URL` | bestellingen doorsturen naar het CRM | als je het CRM gebruikt |
| `KLAVIYO_PRIVATE_API_KEY`, `KLAVIYO_NEWSLETTER_LIST_ID` | pop-up met kortingscode voor de nieuwsbrief; zonder blijft hij weg | nee |
| `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_ADS_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_CLARITY_ID` | meten (alleen na toestemming van de bezoeker) | nee |
| `META_PIXEL_ID`, `META_CAPI_ACCESS_TOKEN` | aankopen doorgeven aan Meta vanaf de server | nee |
| `NEXT_PUBLIC_SITE_URL` | het adres van de site; standaard https://wasplek.nl | nee |

## Controles

```bash
node scripts/seo-controle.mjs     # titels, omschrijvingen, links en afbeeldingen
node scripts/seo-inhoud.mjs       # koppen en dubbele tekst
node scripts/kleur-controle.mjs   # geen grijze of slecht leesbare tekst
node scripts/feed-controle.mjs    # de productfeed voor Google (/api/google-feed)
```

Sitemap: `/sitemap.xml`. Productfeed voor Google Merchant Center: `/api/google-feed`.
