import { getChannelIdFromInput, getSubscriptions, YouTubeError } from "@/lib/youtube";

export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("url")?.trim();
  if (!input || input.length > 1024)
    return Response.json({ error: "CHANNEL_NOT_FOUND" }, { status: 400 });

  try {
    const channelId = await getChannelIdFromInput(input);
    return Response.json(await getSubscriptions(channelId), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof YouTubeError)
      return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "API_ERROR" }, { status: 502 });
  }
}
