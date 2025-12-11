import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createServiceRoleClient } from "@/lib/supabase-route-handler";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { record, type, table, schema } = body;

    console.log("Webhook received:", { type, table, schema, id: record?.id });

    // Supabase Auth Webhook（auth.usersで設定されている場合）
    // または public.profile の Database Webhook（そちらでトリガーする場合）
    // ユーザーのSQLトリガーは public.profile にインサートします。
    // public.profile の INSERT にフックすれば、IDを取得できます。
    
    // auth.users の Webhook は権限やペイロード構造が少し特殊な場合があるため、
    // public.profile の INSERT でトリガーされると仮定してみます。
    // しかし、Stripeの顧客を作成するにはメールアドレスが必要です。
    // public.profile には ID しか入っていない可能性があります（auth.users にはメールアドレスがあります）。
    
    // もし Webhook が auth.users で設定されていれば：
    // record には id や email などが含まれています。
    
    if (!record || !record.id || !record.email) {
      // If triggered on profile, we might need to fetch email from auth.users using service role
      if (table === 'profile' && record.id) {
         // Fetch email logic here if needed, but let's assume auth.users for now as it's cleaner for "User Creation"
      } else {
        return NextResponse.json({ error: "Invalid payload: missing id or email" }, { status: 400 });
      }
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const supabase = await createServiceRoleClient();

    // 1. Check if customer already exists (optional, but good for idempotency)
    const { data: existingProfile } = await supabase
      .from("profile")
      .select("stripe_customer")
      .eq("id", record.id)
      .maybeSingle();

    if (existingProfile?.stripe_customer) {
      return NextResponse.json({ message: "Customer already exists" });
    }

    // 2. Create Stripe Customer
    const customer = await stripe.customers.create({
      email: record.email,
      metadata: {
        supabase_user_id: record.id,
      },
    });

    // 3. Update Profile
    const { error: updateError } = await supabase
      .from("profile")
      .update({ stripe_customer: customer.id })
      .eq("id", record.id);

    if (updateError) {
      console.error("Error updating profile:", updateError);
      return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
    }

    return NextResponse.json({ message: "Stripe customer created", customerId: customer.id });
  } catch (error: any) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
