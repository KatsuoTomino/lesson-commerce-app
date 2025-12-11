import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createServiceRoleClient } from '@/lib/supabase-route-handler';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20' as any,
});

export async function POST(req: Request) {
  console.log('!!! WEBHOOK ENDPOINT HIT !!!', new Date().toISOString());
  console.log('STRIPE_WEBHOOK_SECRET length:', process.env.STRIPE_WEBHOOK_SECRET?.length);

  const body = await req.text();
  console.log('Request body length:', body.length);
  const headersList = await headers();
  const signature = headersList.get('stripe-signature');

  if (!signature) {
    console.error('No stripe-signature header found');
    return NextResponse.json({ error: 'No signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  console.log('Received event:', event.type);

  // Supabaseクライアント(管理者権限)を作成
  const supabase = await createServiceRoleClient();

  // イベントタイプに応じて処理
  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        
        console.log('=== Checkout Session Completed ===');
        console.log('Session details:', {
          mode: session.mode,
          customer: session.customer,
          subscription: session.subscription,
          client_reference_id: session.client_reference_id,
        });
        
        if (session.mode === 'subscription') {
          const subscriptionId = session.subscription as string;
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          
          const interval = subscription.items.data[0].price.recurring?.interval || 'month';
          
          // 更新するユーザーIDを決定（client_reference_idを優先）
          const userId = session.client_reference_id;
          const customerId = session.customer as string;
          
          console.log('User identification:', {
            userId,
            customerId,
            willUpdateBy: userId ? 'user_id' : 'stripe_customer',
          });
          
          // 更新前の状態を確認
          const { data: beforeUpdate, error: selectError } = await supabase
            .from('profile')
            .select('*')
            .eq(userId ? 'id' : 'stripe_customer', userId || customerId)
            .single();
          
          if (selectError) {
            console.error('Error fetching profile before update:', selectError);
          } else {
            console.log('Profile before update:', beforeUpdate);
          }
          
          // データベース更新
          const updateData = {
            is_subscribed: true,
            interval,
            stripe_subscription_id: subscriptionId,
            stripe_customer: customerId,
          };
          
          console.log('Attempting to update with data:', updateData);
          
          const { data, error } = await supabase
            .from('profile')
            .update(updateData)
            .eq(userId ? 'id' : 'stripe_customer', userId || customerId)
            .select();

          if (error) {
            console.error('=== Database Update Error ===');
            console.error('Error details:', {
              message: error.message,
              details: error.details,
              hint: error.hint,
              code: error.code,
            });
            return NextResponse.json({ error: 'Database update failed', details: error }, { status: 500 });
          }

          if (!data || data.length === 0) {
            console.error('=== No Rows Updated ===');
            console.error('Update condition:', {
              field: userId ? 'id' : 'stripe_customer',
              value: userId || customerId,
            });
            // Try to find if user exists at all
             const { data: checkUser } = await supabase
            .from('profile')
            .select('id, stripe_customer')
            .eq(userId ? 'id' : 'stripe_customer', userId || customerId);
            
            console.log('Verification check result:', checkUser);
            
            return NextResponse.json({ error: 'No matching profile found' }, { status: 404 });
          }

          console.log('=== Update Successful ===');
          console.log('Updated rows:', data.length);
          console.log('Updated profile:', data[0]);
        } else {
          console.log('Session mode is not subscription:', session.mode);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        
        console.log('Subscription updated:', {
          subscription_id: subscription.id,
          status: subscription.status,
        });

        const { error } = await supabase
          .from('profile')
          .update({
            is_subscribed: subscription.status === 'active',
          })
          .eq('stripe_customer', subscription.customer as string);

        if (error) {
          console.error('Error updating subscription status:', error);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        
        console.log('Subscription deleted:', {
          subscription_id: subscription.id,
        });

        const { error } = await supabase
          .from('profile')
          .update({
            is_subscribed: false,
            interval: null,
            stripe_subscription_id: null,
          })
          .eq('stripe_customer', subscription.customer as string);

        if (error) {
          console.error('Error updating subscription deletion:', error);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        
        console.log('Payment failed:', {
          invoice_id: invoice.id,
          customer: invoice.customer,
        });

        // invoiceにsubscriptionプロパティがある場合のみ処理
        const invoiceWithSubscription = invoice as Stripe.Invoice & { subscription?: string };
        if (invoiceWithSubscription.subscription && typeof invoice.customer === 'string') {
          const { error } = await supabase
            .from('profile')
            .update({
              is_subscribed: false,
              interval: null,
              stripe_subscription_id: null,
            })
            .eq('stripe_customer', invoice.customer);

          if (error) {
            console.error('Error updating payment failure:', error);
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
