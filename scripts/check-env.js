#!/usr/bin/env node

/**
 * 環境変数チェックスクリプト
 * Stripe WebhookとSupabaseの統合に必要な環境変数が設定されているか確認します
 */

const requiredEnvVars = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
];

console.log('=== 環境変数チェック ===\n');

let allPresent = true;
const missingVars = [];

requiredEnvVars.forEach((varName) => {
  const value = process.env[varName];
  const isPresent = !!value;
  const status = isPresent ? '✓' : '✗';
  const displayValue = isPresent 
    ? `${value.substring(0, 10)}...` 
    : '未設定';
  
  console.log(`${status} ${varName}: ${displayValue}`);
  
  if (!isPresent) {
    allPresent = false;
    missingVars.push(varName);
  }
});

console.log('\n=== チェック結果 ===');

if (allPresent) {
  console.log('✓ すべての必要な環境変数が設定されています');
  process.exit(0);
} else {
  console.log('✗ 以下の環境変数が未設定です:');
  missingVars.forEach((varName) => {
    console.log(`  - ${varName}`);
  });
  
  console.log('\n.env.localファイルに以下を追加してください:');
  missingVars.forEach((varName) => {
    console.log(`${varName}=your_${varName.toLowerCase()}_here`);
  });
  
  console.log('\n環境変数の取得方法:');
  console.log('- STRIPE_SECRET_KEY: Stripeダッシュボード > Developers > API keys');
  console.log('- STRIPE_WEBHOOK_SECRET: `stripe listen --print-secret` コマンドで取得');
  console.log('- SUPABASE_SERVICE_ROLE_KEY: Supabaseダッシュボード > Settings > API > service_role key');
  console.log('- NEXT_PUBLIC_SUPABASE_URL: Supabaseダッシュボード > Settings > API > Project URL');
  console.log('- NEXT_PUBLIC_SUPABASE_ANON_KEY: Supabaseダッシュボード > Settings > API > anon public key');
  
  process.exit(1);
}
