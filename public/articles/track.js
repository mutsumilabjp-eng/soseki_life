(() => {
  // 記事を読んだ回数と、相談メモへのボタンを押した回数だけを数える。読んだ内容は送らない。
  const PAGE_VERSION = "2026-12-15";
  const slug = (location.pathname.match(/^\/articles\/([a-z0-9-]{1,64})\/?$/) || [])[1];
  if (!slug) return;
  const raw = new URLSearchParams(location.search).get("utm_source") || "unknown";
  const source = /^[a-zA-Z0-9_-]{1,64}$/.test(raw) ? raw : "unknown";
  const send = (event) => {
    const body = JSON.stringify({ event, page_version: PAGE_VERSION, source, offer_id: slug });
    fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  };
  send("article_view");
  // 相談メモへ行く時も、どこから来たかを引き継ぐ。
  document.querySelectorAll('a[href^="/soudan/"]').forEach((link) => {
    if (source !== "unknown") link.href = `/soudan/?utm_source=${encodeURIComponent(source)}`;
    link.addEventListener("click", () => send("article_cta_click"));
  });
})();
