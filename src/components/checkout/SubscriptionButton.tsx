'use client'

import { Button } from "@/components/ui/button"

const SubscriptionButton = ({planId}: {planId: string}) => {
  const processSubscription = async () => {
    try {
      const response = await fetch(`/api/subscription/${planId}`);
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error("Failed to create session:", data.error);
        alert("エラーが発生しました: " + (data.error || "不明なエラー"));
      }
    } catch (error) {
       console.error("Error:", error);
       alert("通信エラーが発生しました");
    }
  };

  return (
    <Button onClick={processSubscription}>サブスクリプションを契約する</Button>
  )
}

export default SubscriptionButton