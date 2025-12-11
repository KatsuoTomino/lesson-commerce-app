import React from "react";
import { getDetailLessons } from "@/lib/lessonDetail";
import { getPremiumContent } from "@/lib/premiumContent";
import { YouTubeEmbed } from "@next/third-parties/google";
import { createClient } from "@/lib/supabase-server";
import { getProfileData } from "@/lib/getProfileData";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const extractVideoId = (url: string): string => {
  const match = url.match(/v=([^&]+)/);
  return match ? match[1] : "";
};

const LessonDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const lessonId = parseInt(id);
  
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 並列処理でデータを取得(パフォーマンス向上)
  const [lessons, video, profile] = await Promise.all([
    getDetailLessons(lessonId),
    getPremiumContent(lessonId),
    getProfileData(supabase)
  ]);

  const hasAccess = !!profile?.is_subscribed;

  return (
    <div className="w-full max-w-3xl mx-auto py-10 px-8">
      <h1 className="text-3xl mb-6">{lessons?.title}</h1>
      <p className="mb-8">{lessons?.description}</p>
      {video?.video_url && (
        <div className="mb-8">
          {hasAccess ? (
            <YouTubeEmbed height={400} videoid={extractVideoId(video.video_url)} />
          ) : (
            <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-8 text-center border-2 border-dashed border-gray-300 dark:border-gray-700">
              <h3 className="text-xl font-bold mb-4">この動画はプレミアムコンテンツです</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                動画を視聴するにはサブスクリプション登録が必要です。
              </p>
              <Link href="/pricing">
                <Button size="lg" className="font-bold">
                  プランを確認する
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LessonDetailPage;