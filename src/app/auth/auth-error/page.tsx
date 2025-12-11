import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; error_code?: string; error_description?: string }>;
}) {
  const { error, error_code, error_description } = await searchParams;

  let errorMessage = "認証中にエラーが発生しました。";
  if (error === "server_error") {
    errorMessage = "サーバー側でエラーが発生しました。";
  } else if (error === "exchange_failed") {
    errorMessage = "認証コードの交換に失敗しました。もう一度サインインしてください。";
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center">
        <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
          認証エラー
        </h2>
        <div className="mt-2 text-sm text-gray-600 space-y-2">
          <p>{errorMessage}</p>
          {error_description && (
            <p className="text-red-500 font-mono text-xs p-2 bg-red-50 rounded">
              詳細: {error_description}
            </p>
          )}
          {error_code && (
            <p className="text-xs text-gray-400">Code: {error_code}</p>
          )}
        </div>
        <div className="mt-5">
          <Link href="/">
            <Button>ホームに戻る</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
