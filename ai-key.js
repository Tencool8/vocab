/* ai-key.js  v1.2.0
 * 通用 AI Key 模块：一个文件，无依赖，浏览器直接用（双击打开的 HTML 也可以）。
 *
 * 用法：
 *   <script src="ai-key.js"></script>
 *   AIKey.openSettings();                       // 弹出设置窗口：选服务商、填 Key、选模型、测试
 *   const r = await AIKey.chat("Hello!");       // r.text 是回答，r.usage 是 Token 用量
 *   const r = await AIKey.chat(
 *       [{role:"user",content:"Hi"}, {role:"assistant",content:"Hello!"}, {role:"user",content:"How are you?"}],
 *       {system:"You are an English tutor.", maxTokens:300, onDelta: t => console.log(t)});
 *
 * 界面语言：AIKey.lang = "zh"（简体）| "hk"（繁体粤语）| "en"。
 * Key 只保存在本机浏览器的 localStorage，不会发到服务商以外的任何地方。
 */
(function (root) {
  "use strict";
  var STORE = "ai-key-config-v1";

  // format: "openai" = OpenAI 兼容格式（/chat/completions）；"anthropic" = Anthropic Messages 格式；"gemini" = Google Gemini 原生格式
  var PROVIDERS = [
    { id: "openai",     name: "OpenAI",              format: "openai",    base: "https://api.openai.com/v1" },
    { id: "anthropic",  name: "Anthropic (Claude)",  format: "anthropic", base: "https://api.anthropic.com/v1" },
    { id: "gemini",     name: "Google Gemini",       format: "gemini",    base: "https://generativelanguage.googleapis.com/v1beta" },
    { id: "deepseek",   name: "DeepSeek",            format: "openai",    base: "https://api.deepseek.com" },
    { id: "openrouter", name: "OpenRouter",          format: "openai",    base: "https://openrouter.ai/api/v1" },
    { id: "custom",     name: "Custom (OpenAI)", format: "openai",    base: "" },
    { id: "custom-a",   name: "Custom (Anthropic)", format: "anthropic", base: "" }
  ];


  // ───────── 界面文字（AIKey.lang = "zh" | "hk" | "en"）─────────
  var TXT = {
    zh: { title: "AI 设置", note: "Key 只保存在这部机的浏览器里，只会发给你选的服务商。不要在别人的电脑上保存。", provider: "服务商", base: "接口地址", model: "模型",
      keyPh: "粘贴你的 API Key", modelPh: "模型名称，可按右边按钮读取", list: "读取列表", show: "显示", hide: "隐藏", test: "测试", clearKey: "清除 Key", cancel: "取消", save: "保存",
      reading: "正在读取…", readN: "读到 {n} 个模型，点模型输入框可以选。", orType: "（也可以自己输入模型名称）", testing: "正在测试…", okReply: "可以用。回复：", cleared: "已清除本机保存的设置。", fillBase: "请填这家服务商的接口地址。",
      customO: "自定义（OpenAI 兼容）", customA: "自定义（Anthropic 兼容）",
      nokey: "还没有填 API Key，请先打开 AI 设置。", nobase: "还没有填接口地址。", nomodel: "还没有填模型名称。", needBaseKey: "先填接口地址和 Key。",
      net: "连不上服务商：可能是网络问题、接口地址填错，或者这家服务商不允许网页直接连接。", eStream: "服务商返回错误：",
      e401: "Key 不正确或没有权限", e404: "接口地址或模型名称不对", e429: "请求太频繁，或者余额／额度不足", e500: "服务商那边出错，稍后再试", eOther: "请求被拒绝" },
    hk: { title: "AI 設定", note: "Key 只會存喺呢部機嘅瀏覽器，只會發畀你揀嘅服務商。唔好喺人哋部電腦保存。", provider: "服務商", base: "接口地址", model: "模型",
      keyPh: "貼上你嘅 API Key", modelPh: "模型名稱，可以撳右邊個掣讀取", list: "讀取列表", show: "顯示", hide: "隱藏", test: "測試", clearKey: "清除 Key", cancel: "取消", save: "保存",
      reading: "讀取緊…", readN: "讀到 {n} 個模型，撳模型輸入框可以揀。", orType: "（都可以自己輸入模型名稱）", testing: "測試緊…", okReply: "用得。回覆：", cleared: "已清除呢部機保存嘅設定。", fillBase: "請填呢間服務商嘅接口地址。",
      customO: "自訂（OpenAI 兼容）", customA: "自訂（Anthropic 兼容）",
      nokey: "未填 API Key，請先開 AI 設定。", nobase: "未填接口地址。", nomodel: "未填模型名稱。", needBaseKey: "請先填接口地址同 Key。",
      net: "連唔上服務商：可能係網絡問題、接口地址填錯，或者呢間服務商唔准網頁直接連。", eStream: "服務商回覆出錯：",
      e401: "Key 唔啱或者冇權限", e404: "接口地址或者模型名稱唔啱", e429: "請求太頻密，或者餘額／額度不足", e500: "服務商嗰邊出錯，遲啲再試", eOther: "請求被拒絕" },
    en: { title: "AI settings", note: "Your key is stored only in this browser and sent only to the provider you choose. Do not save it on someone else's computer.", provider: "Provider", base: "API address", model: "Model",
      keyPh: "Paste your API key", modelPh: "Model name, or load the list", list: "Load list", show: "Show", hide: "Hide", test: "Test", clearKey: "Clear key", cancel: "Cancel", save: "Save",
      reading: "Loading…", readN: "Found {n} models. Tap the model box to choose.", orType: " (you can also type the model name)", testing: "Testing…", okReply: "It works. Reply: ", cleared: "Saved settings cleared.", fillBase: "Enter this provider's API address.",
      customO: "Custom (OpenAI compatible)", customA: "Custom (Anthropic compatible)",
      nokey: "No API key yet. Open AI settings first.", nobase: "No API address yet.", nomodel: "No model name yet.", needBaseKey: "Enter the API address and key first.",
      net: "Cannot reach the provider: check the network and the API address. Some providers do not allow direct calls from a web page.", eStream: "Provider error: ",
      e401: "Wrong key or no permission", e404: "Wrong API address or model name", e429: "Too many requests, or no credit left", e500: "Provider error, try again later", eOther: "Request rejected" }
  };
  function t(k) { var l = (root.AIKey && root.AIKey.lang) || "zh"; return (TXT[l] || TXT.zh)[k] || TXT.zh[k] || k; }

  function provider(id) { for (var i = 0; i < PROVIDERS.length; i++) if (PROVIDERS[i].id === id) return PROVIDERS[i]; return PROVIDERS[0]; }
  function trimBase(u) { return String(u || "").trim().replace(/\/+$/, ""); }

  var mem = null; // 存不进 localStorage 时退回内存
  function load() {
    var c = null;
    try { c = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { c = mem; }
    c = c || mem || {};
    var p = provider(c.provider || "openai");
    var b = trimBase(c.base || p.base); if (p.format === "gemini") b = b.replace(/\/openai$/, "");
    return { provider: p.id, format: p.format, base: b, key: c.key || "", model: String(c.model || "").replace(/^models\//, "") };
  }
  function save(c) {
    var p = provider(c.provider), o = { provider: p.id, base: trimBase(c.base || p.base), key: String(c.key || "").trim(), model: String(c.model || "").trim() };
    mem = o;
    try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {}
    return load();
  }
  function clear() { mem = null; try { localStorage.removeItem(STORE); } catch (e) {} }

  function headers(c) {
    if (c.format === "anthropic")
      return { "content-type": "application/json", "x-api-key": c.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" };
    if (c.format === "gemini") return { "Content-Type": "application/json", "x-goog-api-key": c.key };
    return { "Content-Type": "application/json", "Authorization": "Bearer " + c.key };
  }

  function AIKeyError(message, status, body) { var e = new Error(message); e.name = "AIKeyError"; e.status = status || 0; e.body = body || ""; return e; }

  function explain(status, body) {
    var msg = "";
    try { var j = JSON.parse(body); msg = (j.error && (j.error.message || j.error)) || j.message || ""; if (typeof msg !== "string") msg = JSON.stringify(msg); } catch (e) { msg = String(body || "").slice(0, 200); }
    var hint = status === 401 || status === 403 ? t("e401") : status === 404 ? t("e404") : status === 429 ? t("e429") : status >= 500 ? t("e500") : t("eOther");
    return hint + " (" + status + ")" + (msg ? ": " + msg : "");
  }

  function doFetch(url, opt) {
    return fetch(url, opt).catch(function (e) {
      if (e && e.name === "AbortError") throw e;
      throw AIKeyError(t("net"), 0, String(e && e.message || e));
    });
  }

  function normalize(messages) {
    if (typeof messages === "string") return [{ role: "user", content: messages }];
    return (messages || []).map(function (m) { return { role: m.role, content: String(m.content == null ? "" : m.content) }; });
  }

  function build(c, messages, o) {
    var msgs = normalize(messages), sys = o.system || "";
    var rest = msgs.filter(function (m) { if (m.role === "system") { sys = sys ? sys + "\n" + m.content : m.content; return false; } return true; });
    var body;
    if (c.format === "gemini") {
      // Gemini 原生格式。带思考功能的模型会把思考也算进输出上限，所以上限要留多一些。
      body = { contents: rest.map(function (m) { return { role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }; }), generationConfig: { maxOutputTokens: (o.maxTokens || 1024) + 2048 } };
      if (sys) body.systemInstruction = { parts: [{ text: sys }] };
      if (typeof o.temperature === "number") body.generationConfig.temperature = o.temperature;
      if (o.extra) for (var g in o.extra) body[g] = o.extra[g];
      return { url: c.base + "/models/" + encodeURIComponent(c.model) + (o.onDelta ? ":streamGenerateContent?alt=sse" : ":generateContent"), body: body };
    }
    if (c.format === "anthropic") {
      body = { model: c.model, max_tokens: o.maxTokens || 1024, messages: rest };
      if (sys) body.system = sys;
    } else {
      body = { model: c.model, messages: (sys ? [{ role: "system", content: sys }] : []).concat(rest) };
      if (o.maxTokens) body.max_tokens = o.maxTokens;
    }
    if (typeof o.temperature === "number") body.temperature = o.temperature;
    if (o.onDelta) body.stream = true;
    if (o.extra) for (var k in o.extra) body[k] = o.extra[k];
    return { url: c.base + (c.format === "anthropic" ? "/messages" : "/chat/completions"), body: body };
  }

  function usageOf(c, u) {
    if (!u) return null;
    if (c.format === "gemini") { var gi = u.promptTokenCount || 0, gt = u.totalTokenCount || gi + (u.candidatesTokenCount || 0); return { input: gi, output: gt - gi, total: gt }; }
    var i = c.format === "anthropic" ? u.input_tokens : u.prompt_tokens, out = c.format === "anthropic" ? u.output_tokens : u.completion_tokens;
    return { input: i || 0, output: out || 0, total: (i || 0) + (out || 0) };
  }

  function gemText(j) {
    var t = "", cd = j.candidates && j.candidates[0], ps = (cd && cd.content && cd.content.parts) || [];
    ps.forEach(function (p) { if (p.text && !p.thought) t += p.text; });
    return t;
  }
  function parseFull(c, j) {
    var text = "";
    if (c.format === "gemini") return { text: gemText(j), usage: usageOf(c, j.usageMetadata), raw: j };
    if (c.format === "anthropic") (j.content || []).forEach(function (b) { if (b.type === "text") text += b.text; });
    else { var m = j.choices && j.choices[0] && j.choices[0].message; var ct = m && m.content; text = typeof ct === "string" ? ct : Array.isArray(ct) ? ct.map(function (x) { return x.text || ""; }).join("") : ""; }
    return { text: text, usage: usageOf(c, j.usage), raw: j };
  }

  function readStream(c, res, onDelta) {
    var reader = res.body.getReader(), dec = new TextDecoder(), buf = "", text = "", usage = {}, got = false;
    function handle(line) {
      if (line.indexOf("data:") !== 0) return;
      var d = line.slice(5).trim();
      if (!d || d === "[DONE]") return;
      var j; try { j = JSON.parse(d); } catch (e) { return; }
      var piece = "";
      if (c.format === "gemini") {
        piece = gemText(j); if (j.usageMetadata) { usage = j.usageMetadata; got = true; }
        if (j.error) throw AIKeyError(t("eStream") + (j.error.message || d), 0, d);
      } else if (c.format === "anthropic") {
        if (j.type === "content_block_delta" && j.delta && j.delta.type === "text_delta") piece = j.delta.text || "";
        if (j.type === "message_start" && j.message && j.message.usage) { usage.input_tokens = j.message.usage.input_tokens; got = true; }
        if (j.type === "message_delta" && j.usage) { usage.output_tokens = j.usage.output_tokens; got = true; }
        if (j.type === "error") throw AIKeyError(t("eStream") + ((j.error && j.error.message) || d), 0, d);
      } else {
        var ch = j.choices && j.choices[0];
        if (ch && ch.delta && typeof ch.delta.content === "string") piece = ch.delta.content;
        if (j.usage) { usage = j.usage; got = true; }
      }
      if (piece) { text += piece; try { onDelta(piece, text); } catch (e) {} }
    }
    function pump() {
      return reader.read().then(function (r) {
        if (r.value) buf += dec.decode(r.value, { stream: true });
        var lines = buf.split(/\r?\n/); buf = r.done ? "" : lines.pop();
        lines.forEach(handle);
        if (r.done) return { text: text, usage: got ? usageOf(c, usage) : null, raw: null };
        return pump();
      });
    }
    return pump();
  }

  /** 发送对话。messages 可以是一句话，或者 [{role:"user"|"assistant"|"system", content:"..."}]。
   *  选项：system、maxTokens、temperature、onDelta(片段, 目前全文)、signal(AbortSignal)、config(临时覆盖设置)、extra(附加到请求体) */
  function chat(messages, options) {
    var o = options || {}, c = o.config ? merge(load(), o.config) : load();
    if (!c.key) return Promise.reject(AIKeyError(t("nokey")));
    if (!c.base) return Promise.reject(AIKeyError(t("nobase")));
    if (!c.model) return Promise.reject(AIKeyError(t("nomodel")));
    var b = build(c, messages, o);
    return doFetch(b.url, { method: "POST", headers: headers(c), body: JSON.stringify(b.body), signal: o.signal }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw AIKeyError(explain(res.status, t), res.status, t); });
      if (o.onDelta && res.body && res.body.getReader) return readStream(c, res, o.onDelta);
      return res.json().then(function (j) { return parseFull(c, j); });
    });
  }

  function merge(a, b) {
    var p = provider(b.provider || a.provider), sameP = !b.provider || b.provider === a.provider;
    return { provider: p.id, format: p.format, base: trimBase(b.base || (sameP ? a.base : p.base)), key: b.key || a.key, model: b.model || (sameP ? a.model : "") };
  }

  /** 向服务商拿可用的模型名称列表（不是每家都支持） */
  function listModels(config) {
    var c = config ? merge(load(), config) : load();
    if (!c.key || !c.base) return Promise.reject(AIKeyError(t("needBaseKey")));
    return doFetch(c.base + "/models" + (c.format === "gemini" ? "?pageSize=200" : ""), { headers: headers(c) }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw AIKeyError(explain(res.status, t), res.status, t); });
      return res.json();
    }).then(function (j) {
      var arr = j.data || j.models || [];
      if (c.format === "gemini") arr = arr.filter(function (m) { return !m.supportedGenerationMethods || m.supportedGenerationMethods.indexOf("generateContent") >= 0; });
      return arr.map(function (m) { return String(m.id || m.name || "").replace(/^models\//, ""); }).filter(Boolean).sort();
    });
  }

  /** 用很短的一句话测试设置是否可用 */
  function test(config) {
    return chat("Reply with the single word: OK", { maxTokens: 20, config: config });
  }

  // ───────── 设置窗口 ─────────
  var CSS = ".aik-mask{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.5 system-ui,-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif}" +
    ".aik-box{background:#fff;color:#1f2328;border-radius:14px;max-width:440px;width:100%;max-height:92vh;overflow:auto;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.25)}" +
    ".aik-box h2{margin:0 0 4px;font-size:18px}.aik-box p{margin:0 0 12px;color:#57606a;font-size:13px}" +
    ".aik-box label{display:block;font-size:13px;color:#57606a;margin:10px 0 4px}" +
    ".aik-box input,.aik-box select{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #d0d7de;border-radius:8px;font:inherit;background:#fff;color:inherit}" +
    ".aik-row{display:flex;gap:8px}.aik-row>*:first-child{flex:1}" +
    ".aik-btn{padding:9px 14px;border-radius:8px;border:1px solid #d0d7de;background:#f6f8fa;color:#1f2328;font:inherit;cursor:pointer;white-space:nowrap}" +
    ".aik-btn.pri{background:#1f6feb;border-color:#1f6feb;color:#fff}.aik-btn:disabled{opacity:.55;cursor:default}" +
    ".aik-foot{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}" +
    ".aik-msg{margin-top:10px;font-size:13px;min-height:18px;word-break:break-word}.aik-msg.ok{color:#1a7f37}.aik-msg.err{color:#cf222e}" +
    "@media(prefers-color-scheme:dark){.aik-box{background:#1c2128;color:#e6edf3}.aik-box p,.aik-box label{color:#9da7b3}.aik-box input,.aik-box select{background:#0d1117;border-color:#444c56}.aik-btn{background:#2d333b;border-color:#444c56;color:#e6edf3}}";

  function h(tag, attrs, kids) {
    var e = document.createElement(tag), k;
    for (k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k.slice(0, 2) === "on") e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }

  /** 弹出设置窗口。返回 Promise：保存后得到设置（不含 Key），取消得到 null。 */
  function openSettings() {
    return new Promise(function (resolve) {
      if (!document.getElementById("aik-css")) document.head.appendChild(h("style", { id: "aik-css", text: CSS }));
      var c = load();
      var sel = h("select", {}, PROVIDERS.map(function (p) { var o = h("option", { value: p.id, text: p.id === "custom" ? t("customO") : p.id === "custom-a" ? t("customA") : p.name }); if (p.id === c.provider) o.selected = true; return o; }));
      var base = h("input", { type: "url", placeholder: "https://…", autocomplete: "off", spellcheck: "false" }); base.value = c.base;
      var key = h("input", { type: "password", placeholder: t("keyPh"), autocomplete: "off", spellcheck: "false" }); key.value = c.key;
      var model = h("input", { type: "text", placeholder: t("modelPh"), autocomplete: "off", spellcheck: "false", list: "aik-models" }); model.value = c.model;
      var dl = h("datalist", { id: "aik-models" });
      var msg = h("div", { "class": "aik-msg" });
      function cur() { return { provider: sel.value, base: base.value, key: key.value.trim(), model: model.value.trim() }; }
      function say(t, cls) { msg.textContent = t; msg.className = "aik-msg " + (cls || ""); }
      sel.onchange = function () { var p = provider(sel.value); base.value = p.base; model.value = ""; dl.innerHTML = ""; say(p.base ? "" : t("fillBase")); };
      var bList = h("button", { "class": "aik-btn", type: "button", text: t("list") });
      bList.onclick = function () {
        bList.disabled = true; say(t("reading"));
        listModels(cur()).then(function (a) { dl.innerHTML = ""; a.forEach(function (m) { dl.appendChild(h("option", { value: m })); }); say(t("readN").replace("{n}", a.length), "ok"); if (!model.value && a.length === 1) model.value = a[0]; })
          .catch(function (e) { say(e.message + t("orType"), "err"); }).then(function () { bList.disabled = false; });
      };
      var bShow = h("button", { "class": "aik-btn", type: "button", text: t("show") });
      bShow.onclick = function () { var s = key.type === "password"; key.type = s ? "text" : "password"; bShow.textContent = s ? t("hide") : t("show"); };
      var bTest = h("button", { "class": "aik-btn", type: "button", text: t("test") });
      bTest.onclick = function () {
        bTest.disabled = true; say(t("testing"));
        test(cur()).then(function (r) { say(t("okReply") + (r.text || "—").slice(0, 60) + (r.usage ? " (" + r.usage.total + " Token)" : ""), "ok"); })
          .catch(function (e) { say(e.message, "err"); }).then(function () { bTest.disabled = false; });
      };
      function close(v) { mask.remove(); document.removeEventListener("keydown", onKey); resolve(v); }
      function onKey(e) { if (e.key === "Escape") close(null); }
      var bDel = h("button", { "class": "aik-btn", type: "button", text: t("clearKey") });
      bDel.onclick = function () { clear(); key.value = ""; say(t("cleared"), "ok"); };
      var bCancel = h("button", { "class": "aik-btn", type: "button", text: t("cancel") }); bCancel.onclick = function () { close(null); };
      var bSave = h("button", { "class": "aik-btn pri", type: "button", text: t("save") });
      bSave.onclick = function () { var s = save(cur()); close({ provider: s.provider, base: s.base, model: s.model, ready: isReady() }); };
      var box = h("div", { "class": "aik-box", role: "dialog", "aria-label": t("title") }, [
        h("h2", { text: t("title") }),
        h("p", { text: t("note") }),
        h("label", { text: t("provider") }), sel,
        h("label", { text: t("base") }), base,
        h("label", { text: "API Key" }), h("div", { "class": "aik-row" }, [key, bShow]),
        h("label", { text: t("model") }), h("div", { "class": "aik-row" }, [model, bList]), dl,
        msg,
        h("div", { "class": "aik-foot" }, [bDel, bTest, bCancel, bSave])
      ]);
      var mask = h("div", { "class": "aik-mask" }, [box]);
      mask.onclick = function (e) { if (e.target === mask) close(null); };
      document.addEventListener("keydown", onKey);
      document.body.appendChild(mask);
      (c.key ? model : key).focus();
    });
  }

  function isReady() { var c = load(); return !!(c.key && c.base && c.model); }
  function getConfig() { var c = load(); return { provider: c.provider, format: c.format, base: c.base, model: c.model, hasKey: !!c.key }; }

  root.AIKey = {
    version: "1.2.0", lang: "zh", providers: PROVIDERS,
    chat: chat, listModels: listModels, test: test,
    openSettings: openSettings, isReady: isReady, getConfig: getConfig,
    setConfig: function (c) { var o = load(); save(merge(o, c || {})); return getConfig(); },
    clear: clear
  };
})(typeof window !== "undefined" ? window : globalThis);
