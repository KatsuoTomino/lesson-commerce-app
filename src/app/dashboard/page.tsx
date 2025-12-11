import { createClient } from '@/lib/supabase-server';
import { getProfileData } from '@/lib/getProfileData';
import SubscriptionManagementButton from '@/components/checkout/SubscriptionManagementButton';

const Dashboard = async () => {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const profile = await getProfileData(supabase);
  return (

    <div className="w-full max-w-3xl mx-auto py-8 px-4">
        <h1 className="text-2xl font-bold mb-4">ユーザー管理ダッシュボード</h1>
        <div>
            {profile?.is_subscribed ? `プラン契約中：${profile.interval}` : "プラン未加入"}
        </div>
        <div>{profile?.is_subscribed ? "有料会員" : "無料会員"}</div>
        <SubscriptionManagementButton />
    </div>
  )
}

export default Dashboard