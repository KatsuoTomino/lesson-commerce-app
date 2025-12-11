import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@/lib/supabase-route-handler";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const error = requestUrl.searchParams.get("error");
  const errorCode = requestUrl.searchParams.get("error_code");
  const errorDescription = requestUrl.searchParams.get("error_description");

  if (error) {
    console.error(`Auth Error: ${error} Code: ${errorCode} Desc: ${errorDescription}`);
    // エラーがある場合はホームにリダイレクトし、エラー情報をクエリパラメータとして付与する（必要に応じて）
    return NextResponse.redirect(`${requestUrl.origin}/auth/auth-error?error=${error}&error_code=${errorCode}&error_description=${errorDescription}`);
  }

  if (code) {
    const supabase = await createRouteHandlerClient();
    const { error: sessionError } = await supabase.auth.exchangeCodeForSession(code);

    if (sessionError) {
      console.error("Exchange Session Error:", sessionError);
      return NextResponse.redirect(`${requestUrl.origin}/auth/auth-error?error=exchange_failed`);
    }
  }

  return NextResponse.redirect(requestUrl.origin);
}
