
import { Button } from "@/components/ui/button"
import Stripe from "stripe";
import { createClient } from "@/lib/supabase-server";
import { getProfileData } from '@/lib/getProfileData';
import SubscriptionButton from "@/components/checkout/SubscriptionButton";
import AuthClientButton from "@/components/auth/AuthClientButton";
import Link from "next/link";


interface Plan {
  id: string;
  name: string;
  price: number | null;
  interval: string | null;
  currency: string;
}

const getAllPlans = async (): Promise<Plan[]> => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const { data: plansList } = await stripe.prices.list();
  
  const plans = await Promise.all(plansList.map(async (plan) => {
    const product = await stripe.products.retrieve(plan.product as string);
    return {
      id: plan.id,
      name: product.name,
      price: plan.unit_amount,
      interval: plan.recurring?.interval || null,
      currency: plan.currency,
    };
  }));

  // 安い順にソート
  return plans.sort((a, b) => (a.price || 0) - (b.price || 0));
};

const PricingPage = async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const profile = await getProfileData(supabase);
  console.log("PricingPage Debug:", { user: !!user, profile });

  const plans = await getAllPlans();
  const showSubscribeButton = !!user && !profile?.is_subscribed;
  const showCreateAccountButton = !user;
  const showManageSubscriptionButton = !!user && profile?.is_subscribed;


  const formatPrice = (amount: number | null, currency: string) => {
    if (amount === null) return '無料';
    return new Intl.NumberFormat('ja-JP', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatInterval = (interval: string | null | undefined) => {
    if (interval === 'month') return '月';
    if (interval === 'year') return '年';
    return interval;
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-center mb-8">料金プラン</h1>
      
      <div className="grid md:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <div key={plan.id} className="border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{plan.name}</h2>
              <div className="text-right">
                <span className="text-2xl font-bold">
                  {formatPrice(plan.price, plan.currency)}
                </span>
                {plan.interval && (
                  <span className="text-sm text-gray-500">
                    /{formatInterval(plan.interval)}
                  </span>
                )}
              </div>
            </div>
            
            <p className="text-gray-600 mb-4">
              {plan.interval === 'month' ? '手軽に始められるプラン' : 'お得な長期プラン'}
            </p>

            <ul className="list-disc list-inside mb-6 space-y-2 text-sm text-gray-700">
              <li>すべてのレッスンが見放題</li>
              <li>コミュニティへのアクセス</li>
              {plan.interval === 'year' && <li>優先サポート付き</li>}
            </ul>

            <div className="mt-4">
              {showCreateAccountButton && <AuthClientButton user={null} />}
              {showSubscribeButton && <SubscriptionButton planId={plan.id}/>}
              {showManageSubscriptionButton && 
                <Link href="/dashboard"><Button className="w-full">サブスクリプションを管理する</Button></Link>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default PricingPage