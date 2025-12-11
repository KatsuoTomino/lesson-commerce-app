"use client";

import { Session, User } from "@supabase/supabase-js";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

const AuthClientButton = ({ user }: { user: User | null }) => {
  const router = useRouter();
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleSignIn = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${location.origin}/auth/callback`,
      },
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  return (
    <>
      {user ? (
        <Button onClick={handleSignOut}>ログアウト</Button>
      ) : (
        <Button onClick={handleSignIn}>サインイン</Button>
      )}
    </>
  );
};

export default AuthClientButton;
