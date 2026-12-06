import { NextResponse } from "next/server";
import pkg from "@/package.json";
import { verifyDataDirWritable } from "@/lib/server/consultation-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const version = typeof pkg.version === "string" ? pkg.version : "0.1.0";
  const writable = verifyDataDirWritable();

  if (!writable) {
    return NextResponse.json(
      { status: "unavailable", version },
      { status: 503 }
    );
  }

  return NextResponse.json(
    { status: "ok", version },
    { status: 200 }
  );
}
