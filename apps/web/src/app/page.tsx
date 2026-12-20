import React from "react";
import { fetchLiveLatest } from "@/lib/live-sources";
import { HomeFeed } from "@/components/HomeFeed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { items, errors } = await fetchLiveLatest("all", 1);
  return <HomeFeed initialItems={items} initialErrors={errors} />;
}
