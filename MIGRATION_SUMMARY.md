# Next.js 16 + Supabase 移行作業まとめ

## 📋 目次
1. [問題の概要](#問題の概要)
2. [発生していたエラー](#発生していたエラー)
3. [根本原因](#根本原因)
4. [実施した修正](#実施した修正)
5. [修正後の状態](#修正後の状態)

---

## 問題の概要

Next.js 16 と Supabase を使用したアプリケーションで、複数のエラーが発生していました。

### 主な問題点
- TypeScript の型エラー
- Supabase の認証エラー
- RLS (Row Level Security) が有効にできない
- 非推奨の API を使用している警告

---

## 発生していたエラー

### 1. TypeScript 型エラー
```
型 'string | null | undefined' を型 'string | undefined' に割り当てることはできません。
型 'null' を型 'string | undefined' に割り当てることはできません。
```

**場所**: `src/app/[id]/page.tsx` の `video_url`

### 2. Next.js params エラー
```
Error: sourceMapURL could not be parsed
```

**原因**: Next.js 15+ では `params` が Promise になったが、await していなかった

### 3. Supabase Cookie エラー
```
Error: sourceMapURL could not be parsed (cookie access)
```

**原因**: `@supabase/auth-helpers-nextjs` が Next.js 15+ の async `cookies()` に非対応

### 4. RLS の問題
RLS を有効にすると、データが取得できなくなる

**原因**: 認証情報を持たない共有 Supabase クライアントを使用していた

---

## 根本原因

### 1. Next.js のバージョンアップによる破壊的変更
- **Next.js 15+** では `params` と `cookies()` が **Promise** になった
- 古いコードは同期的にアクセスしていたため、エラーが発生

### 2. Supabase ライブラリの非推奨化
- `@supabase/auth-helpers-nextjs` は **非推奨**
- 新しい `@supabase/ssr` への移行が必要

### 3. RLS とクライアント設定
- 共有クライアント (`createClient`) は認証情報を持たない
- RLS を有効にするには、リクエストごとに認証付きクライアントが必要

---

## 実施した修正

### 修正1: TypeScript 型エラーの解決

**ファイル**: `src/app/[id]/page.tsx`

**問題**: `video_url` が `null` の可能性があるが、`iframe` の `src` は `null` を受け付けない

**修正内容**:
```tsx
// 修正前
<iframe src={premiumContent.video_url} />

// 修正後
<iframe src={premiumContent?.video_url || ""} />
```

---

### 修正2: Next.js params の await 対応

**ファイル**: `src/app/[id]/page.tsx`

**問題**: Next.js 15+ では `params` が Promise

**修正内容**:
```tsx
// 修正前
const LessonDetailPage = async ({ params }: { params: { id: number } }) => {
  const lessons = await getDetailLessons(params.id);
  // ...
}

// 修正後
const LessonDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const lessonId = parseInt(id);
  const lessons = await getDetailLessons(lessonId);
  // ...
}
```

**変更点**:
1. `params` の型を `Promise<{ id: string }>` に変更
2. `await params` でパラメータを取得
3. `id` を文字列から数値に変換 (`parseInt`)

---

### 修正3: Supabase クライアントの移行

#### 3-1. 新しいヘルパーファイルの作成

**ファイル**: `src/lib/supabase-server.ts` (新規作成)

**目的**: Server Components 用の認証付き Supabase クライアント

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "./database.types";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          // Server Components では Cookie を設定できない
        },
      },
    }
  );
}
```

**ポイント**:
- `@supabase/ssr` を使用
- `cookies()` を `await` する
- `getAll()` / `setAll()` メソッドを実装

---

**ファイル**: `src/lib/supabase-route-handler.ts` (新規作成)

**目的**: Route Handlers 用の Supabase クライアント

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "./database.types";

export async function createRouteHandlerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}

// Service Role Key 用 (管理者権限が必要な操作)
export async function createServiceRoleClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}
```

**違い**:
- Route Handlers では `setAll()` で Cookie を設定できる
- Service Role Key を使う関数も用意

---

#### 3-2. 既存ファイルの更新

**更新したファイル一覧**:
1. `src/components/auth/AuthServerButton.tsx`
2. `src/components/auth/AuthClientButton.tsx`
3. `src/lib/PremiumContent.ts`
4. `src/lib/lessonDetail.ts`
5. `src/lib/lessons.ts`
6. `src/app/api/create-stripe-customer/route.ts`
7. `src/app/auth/callback/route.ts`

**修正例**: `src/lib/PremiumContent.ts`

```typescript
// 修正前
import { supabase } from "./supabase";

export const getPremiumContent = async (id: number) => {
  const { data: video } = await supabase
    .from("premium_content")
    .select("*")
    .eq("id", id)
    .single();
  return video;
};

// 修正後
import { createClient } from "./supabase-server";

export const getPremiumContent = async (id: number) => {
  const supabase = await createClient(); // 認証付きクライアント
  
  const { data: video } = await supabase
    .from("premium_content")
    .select("*")
    .eq("id", id)
    .single();
  
  return video;
};
```

**変更点**:
- 共有クライアント → リクエストごとの認証付きクライアント
- これにより RLS が有効でもデータ取得可能

---

**修正例**: `src/components/auth/AuthServerButton.tsx`

```typescript
// 修正前
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export const AuthServerButton = async () => {
  const supabase = createServerComponentClient({ cookies });
  const { data: user } = await supabase.auth.getSession();
  const session = user.session;
  return <AuthClientButton session={session} />;
};

// 修正後
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const AuthServerButton = async () => {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          // Server Components では空実装
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  
  let session = null;
  if (user) {
    const { data } = await supabase.auth.getSession();
    session = data.session;
  }

  return <AuthClientButton session={session} />;
};
```

**変更点**:
1. `@supabase/auth-helpers-nextjs` → `@supabase/ssr`
2. `cookies()` を `await` する
3. `getAll()` / `setAll()` メソッドを実装
4. セキュリティのため `getUser()` でユーザー検証

---

**修正例**: `src/components/auth/AuthClientButton.tsx`

```typescript
// 修正前
import { createClientComponentClient, Session } from "@supabase/auth-helpers-nextjs";

const AuthClientButton = ({ session }: { session: Session | null }) => {
  const supabase = createClientComponentClient();
  // ...
};

// 修正後
import { Session } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";

const AuthClientButton = ({ session }: { session: Session | null }) => {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  // ...
};
```

**変更点**:
1. `createClientComponentClient` → `createBrowserClient`
2. `Session` 型を `@supabase/supabase-js` からインポート

---

### 修正4: database.types.ts の更新

**ファイル**: `src/lib/database.types.ts`

**問題**: `profile` テーブルの型定義が不足

**追加内容**:
```typescript
profile: {
  Row: {
    id: string;
    stripe_customer: string | null;
  };
  Insert: {
    id: string;
    stripe_customer?: string | null;
  };
  Update: {
    id?: string;
    stripe_customer?: string | null;
  };
  Relationships: [];
};
```

---

## 修正後の状態

### ✅ 解決した問題

1. **TypeScript エラー**: すべて解消
2. **Next.js 15+ 対応**: `params` と `cookies()` を正しく await
3. **Supabase 移行**: `@supabase/ssr` に完全移行
4. **RLS 対応**: 認証付きクライアントで RLS が有効でも動作
5. **非推奨警告**: すべて解消

### 🎯 技術的な改善点

#### Before (修正前)
```
❌ 共有 Supabase クライアント (認証情報なし)
❌ 同期的な params アクセス
❌ 同期的な cookies() アクセス
❌ 非推奨ライブラリ使用
❌ RLS 無効でしか動作しない
```

#### After (修正後)
```
✅ リクエストごとの認証付きクライアント
✅ async/await で params を取得
✅ async/await で cookies を取得
✅ 最新の @supabase/ssr 使用
✅ RLS 有効でも正常動作
✅ セキュアな認証フロー
```

---

## 📚 参考情報

### Next.js 15+ の変更点
- `params` が Promise になった
- `cookies()` が Promise になった

### Supabase の推奨パターン
- Server Components: `createServerClient` with `getAll/setAll`
- Client Components: `createBrowserClient`
- Route Handlers: `createServerClient` with full cookie support

### RLS (Row Level Security)
- データベースレベルでアクセス制御
- 認証付きクライアントが必要
- セキュリティ向上のため必須

---

## 🔐 セキュリティのベストプラクティス

### 実装済み
1. ✅ Server Components で `getUser()` を使用してユーザー検証
2. ✅ Service Role Key は環境変数で管理
3. ✅ RLS ポリシーでデータアクセスを制限
4. ✅ リクエストごとに認証付きクライアントを作成

### 推奨される RLS ポリシー

```sql
-- lesson テーブル: 全員が読み取り可能
CREATE POLICY "Anyone can read lessons"
ON lesson FOR SELECT
TO authenticated, anon
USING (true);

-- premium_content テーブル: 認証済みユーザーのみ
CREATE POLICY "Authenticated users can read premium content"
ON premium_content FOR SELECT
TO authenticated
USING (true);

-- profile テーブル: 自分のプロフィールのみ
CREATE POLICY "Users can read own profile"
ON profile FOR SELECT
TO authenticated
USING (auth.uid() = id);
```

---

## 📝 今後の注意点

1. **新しいテーブルを追加したら**:
   - `npm run db:types` で型定義を再生成
   - RLS ポリシーを設定

2. **新しい Server Component を作成したら**:
   - `createClient()` from `supabase-server.ts` を使用

3. **新しい Route Handler を作成したら**:
   - `createRouteHandlerClient()` from `supabase-route-handler.ts` を使用

4. **Client Component で Supabase を使う場合**:
   - `createBrowserClient()` from `@supabase/ssr` を使用

---

## 🎉 まとめ

この移行作業により、アプリケーションは:
- **Next.js 16** に完全対応
- **Supabase** の最新ベストプラクティスに準拠
- **セキュリティ** が大幅に向上
- **RLS** を有効にして本番環境で安全に運用可能

すべてのエラーが解消され、安定して動作するようになりました!
