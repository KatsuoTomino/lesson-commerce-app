import { NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function GET() {
  try {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      return NextResponse.json({ error: 'STRIPE_SECRET_KEY is missing' }, { status: 500 });
    }

    const stripe = new Stripe(key);
    // 自身の（キーに紐付いた）アカウント情報を取得
    const account = await stripe.accounts.retrieve();

    console.log('=== DEBUG STRIPE ACCOUNT ===');
    console.log('API Key Prefix:', key.substring(0, 10) + '...');
    console.log('Account ID:', account.id);
    console.log('Account Email:', account.email);
    console.log('============================');

    return NextResponse.json({
      accountId: account.id,
      email: account.email ? account.email : 'No email found (Sandbox/Test mode)',
      keyPrefix: key.substring(0, 10) + '...',
      environment: key.startsWith('sk_test') ? 'Test' : 'Live'
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
