(() => {
  // 選んだ内容は、どこにも送らない・残さない。
  // 数えるのは「ページを見た・はじめた・最後まで選んだ・コピーした・広告を見た・押した」の回数だけ。
  const PAGE_VERSION = "2026-12-15";
  const answers = { q1: "", q2: "", q3: "" };
  const emitted = new Set();

  const hitokoto = {
    kirai: "「転職するかは、まだ決めていません。会社が嫌いなわけじゃないんです。でも、来年も再来年もこのままなのかと、毎日考えてしまって」",
    okane: "「辞めたいんですが、毎月の支払いがあって、給料は下げられません。下げられない金額の話から、してもいいですか」",
    ienai: "「何が嫌なのか、自分でもうまく言えません。最近いちばん早く帰りたかった日の話から、してもいいですか」",
  };

  // 漱石は「何が嫌なのか、自分でも言えない」だけ。ほかは枠ごと出さない。
  const soseki = {
    ienai: {
      quote: "「あたかも嚢の中に詰められて出る事のできない人のような気持がするのです。」",
      source: "夏目漱石『私の個人主義』",
      note: "何をしたらいいか見当がつかなかった、若い頃の話。嚢は、ふくろ。",
    },
  };

  const questionsE = {
    ningen: [
      "一緒に働く人のことは、入る前にどこまで分かりますか？",
      "人間関係で辞めた人は、次の会社をどう選んでいますか？",
      "ここまで聞いて、私は今の会社に残ったほうがいいですか？",
    ],
    naiyou: [
      "今の経験がそのまま使える、別の仕事はありますか？",
      "未経験の仕事に移ると、給料はどのくらい変わりますか？",
      "異動を願い出てから、転職を考え直した人はいますか？",
    ],
    yasumi: [
      "求人票の残業時間は、どこまで信じていいですか？",
      "休みを増やすと、収入はどのくらい変わりますか？",
      "残業が理由で移った人は、辞める前に何を試していましたか？",
    ],
    kyuryo: [
      "今の経験だと、外ではいくらの求人に応募できますか？",
      "給料を下げずに移るとき、代わりにきつくなるのは何ですか？",
      "今の会社に残ったほうが、給料が上がりそうな人はどんな人ですか？",
    ],
    nokoranai: [
      "働きながら動くなら、最初の1週間で何をすればいいですか？",
      "辞める前に済ませておかないと、困ることは何ですか？",
      "私の場合、次が決まるまで何か月くらい見ておけばいいですか？",
    ],
  };

  const questionsF = [
    "残りたい理由と離れたい理由を、一緒に分けてもらえますか？",
    "私の経験で、外でも通じるものは何ですか？",
    "次に「もう嫌だ」と思った日、何を書き留めておけばいいですか？",
  ];

  const $ = (selector) => document.querySelector(selector);
  const screens = [...document.querySelectorAll(".screen")];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : ms));
  let moving = false;

  // 見えている子要素を、上から順に少しずつ出す。
  function prepare(screen) {
    let i = 0;
    [...screen.children].forEach((child) => {
      if (child.hidden) return;
      child.classList.add("rise");
      child.style.setProperty("--i", String(Math.min(i++, 6)));
    });
    const heading = screen.querySelector("h1, h2");
    if (heading) heading.classList.add("ink-drip");
  }

  async function show(id) {
    if (moving) return;
    moving = true;
    const current = screens.find((screen) => !screen.hidden);
    const next = document.getElementById(id);
    if (current && current !== next) {
      current.classList.add("is-leaving");
      await wait(400);
      current.hidden = true;
      current.classList.remove("is-leaving", "is-entering");
      current.querySelectorAll(".ink-drip").forEach((el) => el.classList.remove("is-visible"));
      current.querySelectorAll(".choice").forEach((el) => el.classList.remove("is-picked"));
      current.querySelectorAll(".choices").forEach((el) => el.classList.remove("is-locked"));
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    next.classList.remove("is-entering");
    prepare(next);
    next.hidden = false;
    void next.offsetWidth;
    next.classList.add("is-entering");
    const heading = next.querySelector("h1, h2");
    if (heading) {
      heading.classList.add("is-visible");
      if (id !== "screen-start") heading.focus({ preventScroll: true });
    }
    moving = false;
  }

  function source() {
    const value = new URLSearchParams(window.location.search).get("utm_source") || "unknown";
    return /^[a-zA-Z0-9_-]{1,64}$/.test(value) ? value : "unknown";
  }

  // 送るのは出来事の名前だけ。選んだ答えは入れない。
  function track(event, detail = {}) {
    const key = `${event}:${detail.offer_id || ""}:${detail.copy_type || ""}`;
    if (emitted.has(key)) return;
    emitted.add(key);
    const body = JSON.stringify({ event, page_version: PAGE_VERSION, source: source(), ...detail });
    fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  }

  function isHttpsUrl(value) { try { return new URL(value, location.href).protocol === "https:"; } catch { return false; } }

  function yumeOffer() {
    const list = Array.isArray(window.NATSUME_OFFERS) ? window.NATSUME_OFFERS : [];
    const offer = list.find((item) => item?.id === "yumecareer-agent" && item.displayEnabled === true);
    return offer && isHttpsUrl(offer.url) ? offer : null;
  }

  function list(element, items) {
    element.replaceChildren(...items.map((text) => { const li = document.createElement("li"); li.textContent = text; return li; }));
  }

  function renderResult() {
    $("#hitokoto").textContent = hitokoto[answers.q1];
    let items = answers.q3 === "yes" ? questionsE[answers.q2] : [...questionsF];
    if (answers.q3 === "no" && answers.q2 === "kyuryo") items[2] = "下げられない金額を、どう決めたらいいですか？";
    list($("#questions"), items);

    const quote = soseki[answers.q1];
    $("#soseki").hidden = !quote;
    if (quote) {
      $("#soseki-quote").textContent = quote.quote;
      $("#soseki-source").textContent = quote.source;
      $("#soseki-note").textContent = quote.note;
    }

    const offer = answers.q3 === "yes" ? yumeOffer() : null;
    $("#ad-yume").hidden = !offer;
    if (offer) {
      $("#ad-yume-link").href = offer.url;
      observe($("#ad-yume"), offer.id);
    }
    // 紹介を受けたくない人、または広告が出せない時は、国の無料相談を出す。
    $("#public-guide").hidden = Boolean(offer);

    $("#copy-status").textContent = "";
    $("#copy-fallback").hidden = true;
    show("screen-result");
    track("summary_view");
  }

  function renderRest() {
    const article = window.NATSUME_SHINRYO_ARTICLE;
    const ready = article?.displayEnabled === true && typeof article.url === "string" && article.url.startsWith("/articles/");
    $("#article-guide").hidden = !ready;
    if (ready) $("#article-link").href = article.url;
    show("screen-rest");
    track("summary_view");
  }

  function observe(element, offerId) {
    if (!window.IntersectionObserver) { track("offer_view", { offer_id: offerId }); return; }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      track("offer_view", { offer_id: offerId });
      observer.disconnect();
    }, { threshold: 0.25 });
    observer.observe(element);
  }

  $("#start-button").addEventListener("click", () => { track("worksheet_start"); show("screen-q1"); });

  document.querySelectorAll(".choice").forEach((button) => {
    button.addEventListener("click", async () => {
      if (moving || button.closest(".choices").classList.contains("is-locked")) return;
      answers[button.dataset.q] = button.dataset.value;
      // 選んだ答えに印が付くのを見せてから、次へ進む。
      button.classList.add("is-picked");
      button.closest(".choices").classList.add("is-locked");
      await wait(520);
      if (button.dataset.q === "q1") {
        if (answers.q1 === "tsukare") renderRest();
        else show("screen-q2");
      } else if (button.dataset.q === "q2") {
        show("screen-q3");
      } else {
        renderResult();
      }
    });
  });

  document.querySelectorAll("[data-back]").forEach((button) => {
    button.addEventListener("click", () => show(button.dataset.back));
  });
  document.querySelectorAll(".reset").forEach((button) => {
    button.addEventListener("click", () => { answers.q1 = answers.q2 = answers.q3 = ""; show("screen-q1"); });
  });

  $("#ad-yume-link").addEventListener("click", () => track("affiliate_click", { offer_id: "yumecareer-agent" }));

  $("#copy-button").addEventListener("click", async () => {
    const text = $("#hitokoto").textContent;
    const status = $("#copy-status");
    const fallback = $("#copy-fallback");
    fallback.hidden = true;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
      await navigator.clipboard.writeText(text);
      status.textContent = "コピーしました。";
      track("copy_success", { copy_type: "filled" });
    } catch {
      $("#copy-fallback-text").value = text;
      fallback.hidden = false;
      status.textContent = "";
      $("#copy-fallback-text").select();
    }
  });

  // はじめの画面も、開いた時にゆっくり出す。
  show("screen-start");
  track("page_view");
})();
