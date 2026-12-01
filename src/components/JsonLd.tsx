// Zet gestructureerde gegevens voor zoekmachines in de pagina (zie src/lib/seo.ts).
// Het teken "<" wordt omgezet, zodat tekst uit de productgegevens de pagina niet kan breken.
export default function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
