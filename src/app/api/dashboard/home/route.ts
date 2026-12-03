import { NextResponse } from "next/server";
import { getWellnessSession } from "@/wellness/security/session";
import { loadDashboardHomePayload } from "@/wellness/services/dashboard-loader";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getWellnessSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  try {
    const payload = await loadDashboardHomePayload(session);
    return NextResponse.json(
      { success: true, ...payload },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("Failed to load dashboard home payload:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load home wellness data." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
