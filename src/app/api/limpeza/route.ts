import { limpeza } from "@/lib/limpeza";

// Chamada 1x por dia pelo Vercel Cron (vercel.json). Se CRON_SECRET existir, exige o cabeçalho do Vercel.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("não autorizado", { status: 401 });
  return Response.json(await limpeza());
}
