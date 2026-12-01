/**
 * Duidelijke rode streep over een kleurbolletje dat niet leverbaar is.
 * Het bolletje zelf wordt iets lichter, de streep heeft een dun wit randje
 * zodat hij op elke kleur (ook zwart en walnoot) goed te zien is.
 * Het bolletje waar dit in staat moet `relative` zijn.
 */
export default function SoldOutStripe({ thickness = 3 }: { thickness?: number }) {
  return (
    <span aria-hidden="true" className="absolute inset-0 rounded-full overflow-hidden pointer-events-none">
      <span className="absolute inset-0 bg-white/45" />
      <span
        className="absolute left-1/2 top-1/2 block"
        style={{
          width: '140%',
          height: thickness,
          background: '#e10600',
          borderRadius: 2,
          boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.95)',
          transform: 'translate(-50%, -50%) rotate(-45deg)',
        }}
      />
    </span>
  );
}
