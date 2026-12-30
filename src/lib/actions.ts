type Goal = "analysis_start" | "analysis_success" | "subscriptions_private" |
  "analysis_error" | "search_subscription" | "share_results" | "donate_click" |
  "analysis_empty" | "filter_year" | "open_story" | "save_image" | "export_csv" | "view_demo";

export function goal(name: Goal, params: Record<string, string> = {}) {
  if (process.env.NODE_ENV !== "production") return;
  const w = window as Window & { ym?: (id: number, method: string, goal: Goal, params: object) => void };
  try {
    w.ym?.(106248663, "reachGoal", name, params);
  } catch {
    // Analytics must not prevent a channel lookup or a download.
  }
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export const donate = "https://www.donationalerts.com/r/viktoor_ru";
