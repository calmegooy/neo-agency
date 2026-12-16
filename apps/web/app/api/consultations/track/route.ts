import { trackConsultation } from "@/lib/server/track-consultation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return trackConsultation(body?.ref, body?.email);
}
