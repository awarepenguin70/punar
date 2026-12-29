import { check, ok, sql, hash, reserve } from "./common.mjs";
import { reviewed, languages } from "./generated.mjs";
import { locale } from "../backend/sarvam_proxy/worker/client.mjs";
export async function resources(env, url) {
  const lang = url.searchParams.get("lang"),
    demo = url.searchParams.get("demo"),
    q = url.searchParams.get("q") || "";
  locale(lang);
  if (!env.YOUTUBE_API_KEY || q.length > 500 || !q) return ok([]);
  const preset = Object.hasOwn(reviewed, demo);
  const cache = preset ? "catalog" : await hash(lang + ":" + q);
  const db = env.DB;
  let items;
  const hit = await sql(
    db,
    "SELECT items FROM videos WHERE id=? AND expires>?",
    cache,
    Date.now(),
  ).first();
  if (hit) items = JSON.parse(hit.items);
  else {
    const youtube = async (route, params) => {
      const response = await fetch(
        "https://www.googleapis.com/youtube/v3/" +
          route +
          "?" +
          new URLSearchParams(params),
        {
          headers: { "X-Goog-Api-Key": env.YOUTUBE_API_KEY },
          signal: AbortSignal.timeout(7000),
          redirect: "manual",
        },
      );
      check(response.ok, 503);
      return (await response.json()).items;
    };
    let ids;
    if (preset) ids = [...new Set(Object.values(reviewed).flat())];
    else {
      await reserve(
        db,
        "yt-search-" + Math.floor(Date.now() / 86400000),
        1,
        12,
      );
      ids = (
        await youtube("search", {
          part: "id",
          q: q.slice(0, 140) + " " + languages[lang],
          type: "video",
          videoEmbeddable: "true",
          videoSyndicated: "true",
          safeSearch: "strict",
          relevanceLanguage: lang,
          maxResults: 15,
        })
      ).map((x) => x.id.videoId);
    }
    if (!ids.length) return ok([]);
    await reserve(db, "yt-meta-" + Math.floor(Date.now() / 86400000), 1, 50);
    items = (
      await youtube("videos", {
        id: ids.join(","),
        part: "snippet,status",
        fields:
          "items(id,status/embeddable,snippet(title,defaultAudioLanguage,categoryId))",
      })
    )
      .filter((v) => v.status.embeddable)
      .map((v) => ({
        video: v.id,
        title: v.snippet.title,
        lang: v.snippet.defaultAudioLanguage?.split("-")[0],
        cat: v.snippet.categoryId,
      }));
    await sql(
      db,
      "INSERT OR REPLACE INTO videos VALUES(?,?,?)",
      cache,
      Date.now() + 86400000,
      JSON.stringify(items),
    ).run();
  }
  const matches = items.filter(
    (v) =>
      v.lang === lang &&
      (preset
        ? reviewed[demo].includes(v.video)
        : ["22", "26", "27", "28"].includes(v.cat)),
  );
  if (preset)
    matches.sort(
      (a, b) =>
        reviewed[demo].indexOf(a.video) - reviewed[demo].indexOf(b.video),
    );
  return ok(
    matches.slice(0, 3).map(({ title, video }) => ({ title, video, query: q })),
  );
}
