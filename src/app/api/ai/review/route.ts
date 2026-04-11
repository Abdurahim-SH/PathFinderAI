import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    status: "ok",
    mode: "mock",
    message: "Essay review endpoint stub",
  });
}
