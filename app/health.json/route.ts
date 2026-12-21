import { health } from "@/lib/public-data";
export const dynamic = "force-static";
export function GET() {
  return Response.json(health);
}
