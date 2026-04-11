import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    status: "ok",
    mode: "mock",
    message: "AI prep plan endpoint stub",
  });
}
