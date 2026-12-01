/* eslint-disable @next/next/no-img-element */
// ============================================================
// Het logo van Wasplek
// ------------------------------------------------------------
// De afbeeldingen komen uit het aangeleverde logo en worden gemaakt door
// `node scripts/beelden/logo.mjs`. De grootte volgt de lettergrootte van de
// plek waar het logo staat.
//
//   <WasplekLogo className="text-2xl" />                 zwart, op licht
//   <WasplekLogo variant="licht" className="text-2xl" /> wit, op donker
//   <WasplekMark className="h-16 w-16" />                de W in een donker vlak
//   <WasplekMark variant="licht" ... />                  de W in een wit vlak
//   <WasplekMark kaal variant="licht" ... />             alleen de W, wit
// ============================================================

type Variant = 'donker' | 'licht';

const LOGO = { donker: '/wasplek-logo-zwart.png', licht: '/wasplek-logo-wit.png' };
const MERK = { zwart: '/wasplek-beeldmerk-zwart.png', wit: '/wasplek-beeldmerk-wit.png' };
const INKT = '#111827';

/**
 * De W. Standaard in een afgerond vlak (donker vlak met witte W; `licht` geeft
 * een wit vlak met zwarte W). Met `kaal` alleen de W zelf: zwart, of wit bij `licht`.
 */
export function WasplekMark({ variant = 'donker', kaal = false, className = '' }: { variant?: Variant; kaal?: boolean; className?: string }) {
  if (kaal) {
    return <img src={variant === 'licht' ? MERK.wit : MERK.zwart} alt="Wasplek" className={`object-contain ${className}`} />;
  }
  return (
    <span
      role="img"
      aria-label="Wasplek"
      className={`inline-flex items-center justify-center rounded-[26%] ${className}`}
      style={{ backgroundColor: variant === 'licht' ? '#ffffff' : INKT }}
    >
      <img src={variant === 'licht' ? MERK.zwart : MERK.wit} alt="" className="w-[70%] h-auto" />
    </span>
  );
}

export default function WasplekLogo({ variant = 'donker', className = '' }: { variant?: Variant; className?: string }) {
  return (
    <img
      src={LOGO[variant]}
      alt="Wasplek"
      width={1200}
      height={257}
      className={`h-[1.35em] w-auto select-none ${className}`}
      draggable={false}
    />
  );
}
