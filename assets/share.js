/* 계산 결과 공유: 입력값을 링크에 담아 공유하고, 그 링크로 들어오면 같은 값으로 계산해서 보여 줘요. */
(function () {
  const main = document.querySelector("main");
  const result = main && main.querySelector('[aria-live="polite"]');
  if (!main || !result) return;

  // 영어 페이지(<html lang="en">)에서는 영어 문구를 써요
  const EN = (document.documentElement.lang || "").startsWith("en");
  const T = EN
    ? { btn: "Share result", copied: "Link copied. Paste it into any chat or message.", prompt: "Copy this link to share" }
    : { btn: "결과 공유하기", copied: "결과 링크를 복사했어요. 카톡이나 메시지에 붙여넣으세요.", prompt: "이 링크를 복사해서 보내세요" };

  // 공유할 입력칸: id가 있는 입력·선택·체크박스, 그리고 +/- 버튼의 숫자
  const fields = () => [
    ...main.querySelectorAll("input[id]:not([type=search]), select[id]"),
    ...main.querySelectorAll(".stepper output[id]"),
  ];
  // 상환 방식·공제 방식·탭처럼 눌린 버튼으로 고르는 값
  const SKIP_DATA = ["set", "d", "target"];
  const kebab = (k) => k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

  function collect() {
    const p = new URLSearchParams();
    for (const el of fields()) {
      if (el.type === "checkbox") p.set(el.id, el.checked ? "1" : "0");
      else if (el.value !== "") p.set(el.id, String(el.value).replace(/,/g, ""));
    }
    // 눌려 있는 선택 버튼(계절·주택 수·탭 등)을 모두 담아요: _속성이름=값
    for (const b of main.querySelectorAll('button[aria-pressed="true"], button[aria-selected="true"]')) {
      const k = Object.keys(b.dataset).find((x) => !SKIP_DATA.includes(x));
      if (k && !p.has("_" + k)) p.set("_" + k, b.dataset[k]);
    }
    return p;
  }

  function restore() {
    const p = new URLSearchParams(location.search);
    // 이 페이지의 입력칸·선택 버튼에 해당하는 값이 하나도 없으면(광고 추적 문구 등) 아무것도 하지 않아요
    const known = (k) => k.startsWith("_") || !!document.getElementById(k);
    if (![...p.keys()].some(known)) return;
    // 1) +/- 숫자
    for (const el of main.querySelectorAll(".stepper output[id]")) {
      if (p.has(el.id)) el.value = p.get(el.id);
    }
    // 2) 버튼으로 고르는 값
    for (const [k, v] of p) {
      if (!k.startsWith("_") || !/^_[a-zA-Z]+$/.test(k)) continue;
      const b = main.querySelector(`button[data-${kebab(k.slice(1))}="${CSS.escape(v)}"]`);
      if (b) b.click();
    }
    // 3) 입력칸 (입력 이벤트로 다시 계산)
    for (const el of main.querySelectorAll("input[id]:not([type=search]), select[id]")) {
      if (!p.has(el.id)) continue;
      const v = p.get(el.id);
      if (el.type === "checkbox") {
        el.checked = v === "1";
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        el.value = /^\d+$/.test(v) && Number(v) >= 10000 && el.inputMode === "numeric" ? Number(v).toLocaleString(EN ? "en-US" : "ko-KR") : v;
        el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
      }
    }
    if (typeof window.render === "function") window.render();
    // 공유받은 링크로 들어왔다는 안내 (내 숫자로 바꿔 보도록)
    const note = document.createElement("p");
    note.className = "shared-note";
    note.textContent = EN ? "This is a result someone shared with you. Change the numbers above to calculate your own." : "공유받은 계산 결과예요. 위 숫자를 내 상황으로 바꿔서 다시 계산해 보세요.";
    note.style.cssText = "margin:0 0 12px;padding:10px 12px;border-radius:10px;background:var(--seg);color:var(--sub);font-size:13.5px;line-height:1.5";
    result.insertBefore(note, result.firstChild);
  }

  function summary() {
    const title = (main.querySelector("h1") || {}).textContent || document.title;
    const head = result.querySelector(".result-head");
    const big = result.querySelector(".big");
    const line = big ? `${head ? head.textContent.trim() + " " : ""}${big.textContent.trim()}` : "";
    return { title: title.trim(), text: line ? `[${title.trim()}] ${line}` : title.trim() };
  }

  function toast(msg) {
    let t = document.getElementById("shareToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "shareToast";
      t.className = "share-toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 1800);
  }

  async function share() {
    const url = `${location.origin}${location.pathname}?${collect().toString()}`;
    const { title, text } = summary();
    if (window.gtag) gtag("event", "share", { method: navigator.share ? "native" : "copy", content_type: location.pathname });
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast(T.copied);
    } catch (e) {
      window.prompt(T.prompt, url);
    }
  }

  // 결과 영역 맨 아래에 버튼 추가
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "share-btn";
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/></svg>' + T.btn;
  btn.addEventListener("click", share);
  result.appendChild(btn);

  restore();
})();
