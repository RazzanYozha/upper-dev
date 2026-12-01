import type { Metadata } from "next";
import { RewardManager } from "@/components/admin/reward-manager";
import { DashboardHeader } from "@/components/layout/dashboard-shell";
import { getAllRewards } from "@/lib/data/admin";
import { requireAdmin } from "@/lib/data/auth";

export const metadata: Metadata = { title: "Rewards" };

export default async function AdminRewardsPage() {
  await requireAdmin();
  const rewards = await getAllRewards();
  return (
    <>
      <DashboardHeader eyebrow="Admin" title="Rewards" description="Rewards members can redeem with points. Redemption must also be enabled in Settings." />
      <RewardManager rewards={rewards} />
    </>
  );
}
