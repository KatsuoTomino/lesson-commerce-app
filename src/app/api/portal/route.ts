import { NextResponse, NextRequest } from "next/server";
import { createRouteHandlerClient } from "@/lib/supabase-route-handler";
import Stripe from "stripe";

export async function GET(req: NextRequest) {
  // 1. Supabaseクライアントの作成
  const supabase = await createRouteHandlerClient();
  
  // 2. ユーザー認証
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Auth Error:", authError);
    return NextResponse.json({ error: "Unauthorized", details: authError }, { status: 401 });
  }

  // 3. プロフィールからStripe顧客IDを取得
  const { data: profile } = await supabase
    .from('profile')
    .select('stripe_customer')
    .eq('id', user.id)
    .single();

  if (!profile?.stripe_customer) {
    return NextResponse.json(
      { error: "No Stripe customer ID found" },
      { status: 400 }
    );
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  // 4. Stripe Billing Portal Sessionの作成
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer,
      return_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/dashboard`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error("Stripe Portal Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}