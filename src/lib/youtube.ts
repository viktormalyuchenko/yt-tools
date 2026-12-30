export type Subscription = {
  id: string;
  snippet: {
    channelId: string;
    title: string;
    publishedAt: string;
    thumbnails?: { default?: { url: string } };
    resourceId: { channelId: string };
  };
};

export class YouTubeError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(method: string, params: Record<string, string>) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new YouTubeError("API_KEY_MISSING", 503);
  const query = new URLSearchParams({ ...params, key });
  const res = await fetch("https://www.googleapis.com/youtube/v3/" + method + "?" + query, {
    cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const data = await res.json();
  if (!res.ok) {
    const reason = data.error?.errors?.[0]?.reason;
    if (["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded", "userRateLimitExceeded"].includes(reason) || res.status === 429)
      throw new YouTubeError("LIMIT_REACHED", 429);
    if (method === "subscriptions" && reason === "subscriptionForbidden")
      throw new YouTubeError("SUBS_PRIVATE", 403);
    if (res.status === 404 || ["accountClosed", "accountSuspended", "invalidCriteria"].includes(reason))
      throw new YouTubeError("CHANNEL_NOT_FOUND", 404);
    throw new YouTubeError("API_ERROR", 502);
  }
  return data as { items?: T[]; nextPageToken?: string };
}

export async function getChannelIdFromInput(input: string) {
  let value = input.trim().split(/[?#]/)[0].replace(/\/+$/, "");
  const path = value.match(/^(?:https?:\/\/)?(?:(?:www|m|music)\.)?youtube\.com\/([^/]+)(?:\/([^/]+))?/i);
  const notFound = new YouTubeError("CHANNEL_NOT_FOUND", 404);
  let legacyUser = false;
  if (path) {
    const [, kind, name] = path;
    if (kind === "channel") {
      if (/^UC[\w-]{22}$/.test(name)) return name;
      throw notFound;
    }
    legacyUser = kind === "user";
    if ((legacyUser || kind === "c") && name) value = name;
    else if (kind.startsWith("@")) value = kind;
    else throw notFound;
    try { value = decodeURIComponent(value); } catch { throw notFound; }
  }
  if (/^UC[\w-]{22}$/.test(value)) return value;
  if (!value || value === "@" || /[/:]/.test(value)) throw notFound;
  if (legacyUser || !/\s/.test(value)) {
    const channels = await request<{ id: string }>("channels", {
      part: "id", ...(legacyUser ? { forUsername: value } : { forHandle: value }),
    });
    if (channels.items?.[0]) return channels.items[0].id;
    if (value.startsWith("@")) throw notFound;
  }
  const matches = await request<{ id: { channelId: string } }>("search", {
    part: "id", type: "channel", maxResults: "1", q: value,
  });
  const id = matches.items?.[0]?.id.channelId;
  if (!id) throw notFound;
  return id;
}

export async function getSubscriptions(channelId: string) {
  const subs = new Map<string, Subscription>();
  let pageToken = "";
  do {
    const data = await request<Subscription>("subscriptions", {
      part: "snippet", channelId, maxResults: "50", pageToken,
      fields: "nextPageToken,items(id,snippet(channelId,title,publishedAt,thumbnails/default/url,resourceId/channelId))",
    });
    for (const sub of data.items ?? []) subs.set(sub.snippet.resourceId.channelId, sub);
    pageToken = data.nextPageToken ?? "";
  } while (pageToken);
  return [...subs.values()].sort((a, b) =>
    Date.parse(a.snippet.publishedAt) - Date.parse(b.snippet.publishedAt));
}
