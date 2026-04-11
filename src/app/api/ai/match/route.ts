import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    status: "ok",
    mode: "mock",
    matches: "Generated on client for demo",
  });
}
