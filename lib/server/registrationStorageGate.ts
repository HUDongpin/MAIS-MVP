import { NextResponse } from "next/server";
import { getStorageReadinessSnapshot } from "@/lib/server/userStore/auth";

/** Refuses real-user registration on a deployment whose storage would not keep the account. */
export async function durableStorageRegistrationBlockResponse() {
  if (!process.env.VERCEL && !process.env.VERCEL_ENV) return null;

  const storage = await getStorageReadinessSnapshot();
  if (storage.provider === "postgres" && storage.durableReady) return null;

  return NextResponse.json({
    code: "durable-storage-required",
    error: "Real user registration requires durable Postgres storage in this deployment environment.",
    storage: {
      provider: storage.provider,
      status: storage.status,
      durableReady: storage.durableReady,
      configuredPath: storage.configuredPath,
      configuredUrl: "configuredUrl" in storage ? storage.configuredUrl : undefined,
      runtime: storage.runtime,
      usingTmpFallback: storage.usingTmpFallback
    }
  }, { status: 503 });
}
