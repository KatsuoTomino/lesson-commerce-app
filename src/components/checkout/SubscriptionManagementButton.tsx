"use client";

import { Button } from "../ui/button"

const SubscriptionManagementButton = () => {
    const loadPortal = async () => {
        const response = await fetch('/api/portal');
        const { url } = await response.json();
        window.location.href = url;
    }
  return (
    <div>
        <Button onClick={loadPortal}>サブスクリプションを管理する</Button>
    </div>
  )
}

export default SubscriptionManagementButton