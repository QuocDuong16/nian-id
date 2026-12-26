import { createContactToken } from "@/server/services/contact-token";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = await createContactToken();
  return Response.json({ token }, { headers: { "Cache-Control": "no-store" } });
}
