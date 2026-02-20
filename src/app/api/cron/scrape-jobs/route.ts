import { NextRequest, NextResponse } from "next/server";
import { runAllScrapers } from "@/lib/scrapers/runner";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // Verify request comes from Vercel Cron or is a dev request
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (
    cronSecret &&
    cronSecret !== "dev-secret-change-in-production" &&
    authHeader !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    console.log("Starting scraper run...");
    const result = await runAllScrapers();
    console.log("Scraper run complete:", JSON.stringify(result));

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (error) {
    console.error("Scraper cron failed:", error);
    return NextResponse.json(
      { error: "Scraper failed", message: String(error) },
      { status: 500 }
    );
  }
}
