import { trend, vocabulary } from "@/lib/public-data";
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return vocabulary.map((v) => ({ file: v.key + ".json" }));
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  return Response.json({ points: trend(file.slice(0, -5)) });
}
