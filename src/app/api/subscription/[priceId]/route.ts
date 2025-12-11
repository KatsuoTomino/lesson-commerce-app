import { NextResponse, NextRequest } from "next/server";
import { createRouteHandlerClient } from "@/lib/supabase-route-handler";
import Stripe from "stripe";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ priceId: string }> }
) {
  // Next.js 15+ では params は Promise です
  const { priceId } = await params;

  // 1. Supabaseクライアントの作成
  const supabase = await createRouteHandlerClient();
  
  // 2. ユーザー認証
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Auth Error:", authError);
    return NextResponse.json({ error: "Unauthorized", details: authError }, { status: 401 });
  }

  // 3. プロフィールからStripe顧客IDを取得
  let { data: profile } = await supabase
    .from('profile')
    .select('stripe_customer')
    .eq('id', user.id)
    .single();

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  // 4. Stripe顧客IDがない場合は作成する（既存ユーザー対応）
  if (!profile?.stripe_customer) {
    console.log("Stripe customer not found, creating new one...");
    try {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { supabase_user_id: user.id },
      });

      // プロフィールを更新または作成（プロフィールが存在しない場合への対策）
      const { error: updateError } = await supabase
        .from('profile')
        .upsert({ 
          id: user.id, 
          stripe_customer: customer.id 
        });

      if (updateError) {
        console.error("Failed to update profile:", updateError);
        return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
      }

      profile = { stripe_customer: customer.id };
    } catch (error: any) {
      console.error("Failed to create stripe customer:", error);
      return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
    }
  }

  // 5. Stripe Checkout Sessionの作成
  try {
    const session = await stripe.checkout.sessions.create({
      customer: profile.stripe_customer!,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url:"http://localhost:3000/payment/sucsess",
      cancel_url: "http://localhost:3000/payment/cancelled",
      client_reference_id: user.id,
    });

    return NextResponse.json({ id: session.id, url: session.url });
  } catch (error: any) {
    console.error("Stripe Checkout Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}