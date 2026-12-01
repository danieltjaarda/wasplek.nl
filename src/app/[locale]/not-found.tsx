import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center text-center px-4">
      <p className="text-5xl font-bold text-gray-900 mb-3">404</p>
      <p className="text-gray-900 mb-6">Deze pagina bestaat niet (meer).</p>
      <Link
        href="/"
        className="inline-flex items-center justify-center px-6 py-3 rounded-full text-white font-semibold"
        style={{ backgroundColor: '#292f3e' }}
      >
        Naar de homepage
      </Link>
    </div>
  );
}
