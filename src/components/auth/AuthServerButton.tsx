import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import AuthClientButton from "./AuthClientButton";

import { Database } from "@/lib/database.types";

export const AuthServerButton = async () => {
  const cookieStore = await cookies();

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          // Server Components cannot set cookies
          // This will be handled by middleware or server actions
        },
      },
    }
  );

  // getUser() でユーザーを検証
  const { data: { user } } = await supabase.auth.getUser();

  return <AuthClientButton user={user} />;
};
