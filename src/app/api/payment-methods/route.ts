import { NextResponse } from 'next/server';
import { Locale } from '@mollie/api-client';
import { getMollieClient } from '@/lib/mollie';

// Returns the list of payment methods enabled in Mollie for this account.
// Falls back to a hardcoded list if Mollie is not configured.
export async function GET() {
  try {
    try {
      const mollie = await getMollieClient();
      // Apple Pay staat alleen in de lijst als je er met includeWallets om vraagt
      const methods = (await mollie.methods.list({
        amount: { value: '50.00', currency: 'EUR' },
        locale: Locale.nl_NL,
        includeWallets: 'applepay',
      })) as any[];

      const list = methods.map((m: any) => ({
        id: m.id,
        description: m.description,
        image: m.image?.svg || m.image?.size2x || m.image?.size1x,
      }));

      return NextResponse.json({ success: true, methods: list });
    } catch (mollieErr: any) {
      console.warn('⚠️ Could not fetch Mollie methods, using fallback:', mollieErr?.message);
      const fallback = [
        { id: 'ideal', description: 'iDEAL' },
        { id: 'creditcard', description: 'Creditcard' },
        { id: 'bancontact', description: 'Bancontact' },
        { id: 'klarna', description: 'Klarna Achteraf Betalen' },
        { id: 'klarnasliceit', description: 'Klarna in 3 delen' },
        { id: 'applepay', description: 'Apple Pay' },
        { id: 'paypal', description: 'PayPal' },
      ];
      return NextResponse.json({ success: true, methods: fallback });
    }
  } catch (error: any) {
    console.error('❌ Error fetching payment methods:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
