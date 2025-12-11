-- Service roleがStripe Webhookなどのサーバー側処理でプロファイルを更新できるようにする
-- これにより、Stripe決済完了時にis_subscribedとintervalが正しく更新される

-- 既存のポリシーがあれば削除
drop policy if exists "Service role can update all profiles." on public.profile;
drop policy if exists "service_role_update_profiles" on public.profile;

-- Service roleに対するUPDATE権限を付与
create policy "service_role_update_profiles" on public.profile
  for update to service_role using (true);
