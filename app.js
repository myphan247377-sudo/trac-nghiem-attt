/* ============================================================
   TRẮC NGHIỆM AN TOÀN THÔNG TIN — APPLICATION LOGIC
   Zero-dependency vanilla JS (works on file://, http://, https://)
   ============================================================ */

(function (root) {
  "use strict";

  const STORAGE_KEYS = {
    SESSION_TOKEN: "attt_session_token_v2",
    THEME: "attt_theme_v1",
  };

  const SUPABASE_CONFIG = {
    url: "https://ahqlccqulxwpgppgsxhd.supabase.co",
    publishableKey: "sb_publishable_q5c9ZY4ZD7_R8MnE-dNoyg_S-QcLh17",
  };

  const DISPLAY_LETTERS = ["A", "B", "C", "D"];
  const ORIG_LETTERS = ["A", "B", "C", "D"];

  const DEFAULT_ADMIN_USERNAME = "my";
  const DEFAULT_ADMIN_SALT = "attt_admin_my_salt_2026";
  const USERNAME_RE = /^[a-z0-9_-]{2,24}$/;

  /* ==================== PURE-JS SHA-256 (works on file://) ==================== */

  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    const utf8 = unescape(encodeURIComponent(str));
    const out = [];
    for (let i = 0; i < utf8.length; i += 1) {
      out.push(utf8.charCodeAt(i));
    }
    return out;
  }

  function sha256(message) {
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    const lengthProperty = "length";
    let result = "";

    const words = [];
    const bytes = utf8ToBytes(String(message));
    const bitLength = bytes[lengthProperty] * 8;

    let hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate += 1) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        primeCounter += 1;
      }
    }

    hash = hash.slice(0, 8);

    bytes.push(0x80);
    while ((bytes[lengthProperty] % 64) !== 56) {
      bytes.push(0);
    }

    for (let i = 0; i < bytes[lengthProperty]; i += 1) {
      words[i >> 2] |= bytes[i] << (((3 - i) % 4) * 8);
    }
    words[words[lengthProperty]] = (bitLength / maxWord) | 0;
    words[words[lengthProperty]] = bitLength | 0;

    for (let j = 0; j < words[lengthProperty]; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);

      for (let i = 0; i < 64; i += 1) {
        if (i >= 16) {
          const w15 = w[i - 15];
          const w2 = w[i - 2];
          w[i] =
            (w[i - 16] +
              (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
              w[i - 7] +
              (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
            0;
        }

        const a = hash[0];
        const e = hash[4];
        const temp1 =
          (hash[7] +
            (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
            ((e & hash[5]) ^ (~e & hash[6])) +
            k[i] +
            w[i]) |
          0;
        const temp2 =
          ((rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
            ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]))) |
          0;

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }

      for (let i = 0; i < 8; i += 1) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    for (let i = 0; i < 8; i += 1) {
      for (let j = 3; j + 1; j -= 1) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  function hashPassword(password, salt) {
    return sha256(`${salt}::attt_v1::${password}`);
  }

  function randomHex(byteCount) {
    const size = byteCount || 8;
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const buf = new Uint8Array(size);
      crypto.getRandomValues(buf);
      return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    let out = "";
    for (let i = 0; i < size; i += 1) {
      out += Math.floor(Math.random() * 256).toString(16).padStart(2, "0");
    }
    return out;
  }

  /* ==================== SHUFFLING & QUIZ BUILDERS (PURE) ==================== */

  function randomInt(maxExclusive) {
    if (maxExclusive <= 1) return 0;
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const buf = new Uint32Array(1);
      const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
      let val;
      do {
        crypto.getRandomValues(buf);
        val = buf[0];
      } while (val >= limit);
      return val % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  function shuffleArray(input) {
    const arr = input.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function arraysEqual(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function buildQuizSession(poolQuestions, requestedCount, config, prevQuestionIds) {
    if (!Array.isArray(poolQuestions) || poolQuestions.length === 0) {
      return null;
    }

    const total =
      requestedCount === "all" || !requestedCount
        ? poolQuestions.length
        : Math.min(Number(requestedCount), poolQuestions.length);

    let picked = shuffleArray(poolQuestions).slice(0, total);
    if (
      picked.length > 1 &&
      Array.isArray(prevQuestionIds) &&
      arraysEqual(
        picked.map((q) => q.id),
        prevQuestionIds
      )
    ) {
      // Re-shuffle so "Làm lại" visibly changes question order
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const candidate = shuffleArray(poolQuestions).slice(0, total);
        if (
          !arraysEqual(
            candidate.map((q) => q.id),
            prevQuestionIds
          )
        ) {
          picked = candidate;
          break;
        }
      }
    }

    const items = picked.map((q) => {
      const optionOrder = shuffleArray(ORIG_LETTERS);
      const correctDisplayIndex = optionOrder.indexOf(q.answer);
      return {
        qId: q.id,
        part: q.part,
        partLabel: q.partLabel,
        chapter: q.chapter,
        question: q.question,
        options: q.options,
        optionOrder,
        correctOrigKey: q.answer,
        correctDisplayIndex,
      };
    });

    return {
      sessionId: `ses_${Date.now()}_${randomHex(4)}`,
      scopeKey: config.scopeKey,
      scopeLabel: config.scopeLabel,
      mode: "exam",
      requestedCount: requestedCount,
      poolIds: poolQuestions.map((q) => q.id),
      items,
      answers: {},
      currentIndex: 0,
      startedAt: Date.now(),
      durationSec: 0,
      finished: false,
      saved: false,
    };
  }

  function computeScores(items, answers) {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    for (let i = 0; i < items.length; i += 1) {
      const chosen = answers[i];
      if (!chosen) {
        unanswered += 1;
      } else if (chosen === items[i].correctOrigKey) {
        correct += 1;
      } else {
        wrong += 1;
      }
    }

    const total = items.length;
    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, wrong, unanswered, total, answered: correct + wrong, percent };
  }

  function createAttemptRecord(session) {
    const scores = computeScores(session.items, session.answers);
    return {
      id: `att_${Date.now()}_${randomHex(4)}`,
      timestamp: Date.now(),
      scopeKey: session.scopeKey,
      scopeLabel: session.scopeLabel,
      mode: session.mode,
      correct: scores.correct,
      total: scores.total,
      wrong: scores.wrong,
      unanswered: scores.unanswered,
      percent: scores.percent,
      durationSec: session.durationSec,
      items: session.items.map((item, idx) => {
        const chosenOrigKey = session.answers[idx] || null;
        return {
          qId: item.qId,
          optionOrder: item.optionOrder.slice(),
          chosenOrigKey,
          correctOrigKey: item.correctOrigKey,
          isCorrect: chosenOrigKey === item.correctOrigKey,
        };
      }),
    };
  }

  function reconstructReviewItem(record, questionMap) {
    const base = questionMap[record.qId];
    if (!base) return null;
    const optionOrder = Array.isArray(record.optionOrder) && record.optionOrder.length === 4
      ? record.optionOrder
      : ORIG_LETTERS.slice();
    return {
      qId: base.id,
      part: base.part,
      partLabel: base.partLabel,
      chapter: base.chapter,
      question: base.question,
      options: base.options,
      optionOrder,
      chosenOrigKey: record.chosenOrigKey || null,
      correctOrigKey: record.correctOrigKey || base.answer,
      isCorrect: record.chosenOrigKey === (record.correctOrigKey || base.answer),
    };
  }

  function collectWrongQuestionIds(attempts) {
    // Track each question's most recent outcome across chronological attempts (oldest -> newest)
    const latestStatus = {};
    const ordered = (attempts || []).slice().sort((a, b) => a.timestamp - b.timestamp);
    for (let i = 0; i < ordered.length; i += 1) {
      const items = ordered[i].items || [];
      for (let j = 0; j < items.length; j += 1) {
        const it = items[j];
        if (it.chosenOrigKey === null || it.chosenOrigKey === undefined) continue;
        latestStatus[it.qId] = Boolean(it.isCorrect);
      }
    }
    return Object.keys(latestStatus)
      .filter((id) => latestStatus[id] === false)
      .map((id) => Number(id));
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
  }

  function formatDateTime(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDate(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  /* ==================== ACCOUNT & ADMIN HELPERS (PURE) ==================== */

  const DEFAULT_ADMIN_HASH = hashPassword("123321", DEFAULT_ADMIN_SALT);

  function validateUsername(raw) {
    return USERNAME_RE.test(String(raw || ""));
  }

  function ensureDefaultAdminMap(accountsMap) {
    const accounts = accountsMap && typeof accountsMap === "object" ? accountsMap : {};
    let changed = false;

    const existingAdmin = accounts[DEFAULT_ADMIN_USERNAME];
    if (!existingAdmin || !existingAdmin.seededV2) {
      accounts[DEFAULT_ADMIN_USERNAME] = {
        username: DEFAULT_ADMIN_USERNAME,
        displayName: (existingAdmin && existingAdmin.displayName) || "Admin",
        role: "admin",
        salt: DEFAULT_ADMIN_SALT,
        passwordHash: DEFAULT_ADMIN_HASH,
        createdAt: (existingAdmin && existingAdmin.createdAt) || Date.now(),
        seededV2: true,
      };
      changed = true;
    } else if (existingAdmin.role !== "admin") {
      existingAdmin.role = "admin";
      changed = true;
    }

    Object.keys(accounts).forEach((key) => {
      const acc = accounts[key];
      if (acc && !acc.role) {
        acc.role = key === DEFAULT_ADMIN_USERNAME ? "admin" : "user";
        changed = true;
      }
    });

    return { accounts, changed };
  }

  function createAccountRecord(accountsMap, payload) {
    const username = String((payload && payload.username) || "").trim().toLowerCase();
    const displayName = String((payload && payload.displayName) || "").trim();
    const password = String((payload && payload.password) || "");
    const role = payload && payload.role === "admin" ? "admin" : "user";

    if (!validateUsername(username)) {
      return {
        ok: false,
        error: "Tên đăng nhập phải dài 2–24 ký tự, chỉ gồm chữ thường không dấu, số, dấu _ hoặc -.",
      };
    }
    if (password.length < 3) {
      return { ok: false, error: "Mật khẩu cần tối thiểu 3 ký tự." };
    }
    if (accountsMap[username]) {
      return { ok: false, error: `Tài khoản "@${username}" đã tồn tại.` };
    }

    const salt = randomHex(12);
    const account = {
      username,
      displayName: displayName || username,
      role,
      salt,
      passwordHash: hashPassword(password, salt),
      createdAt: Date.now(),
    };
    accountsMap[username] = account;
    return { ok: true, error: "", account };
  }

  function updateAccountRecord(accountsMap, targetUsername, payload, actingUsername) {
    const key = String(targetUsername || "").trim().toLowerCase();
    const acc = accountsMap[key];
    if (!acc) {
      return { ok: false, error: "Không tìm thấy tài khoản cần sửa." };
    }

    const displayName = String((payload && payload.displayName) || "").trim();
    const password = String((payload && payload.password) || "");
    const role = payload && payload.role === "admin" ? "admin" : "user";

    if (password && password.length < 3) {
      return { ok: false, error: "Mật khẩu mới cần tối thiểu 3 ký tự." };
    }
    if (key === DEFAULT_ADMIN_USERNAME && role !== "admin") {
      return { ok: false, error: `Không thể gỡ quyền Admin của tài khoản gốc "@${DEFAULT_ADMIN_USERNAME}".` };
    }
    if (key === actingUsername && role !== "admin") {
      return { ok: false, error: "Không thể tự gỡ quyền Admin của tài khoản đang đăng nhập." };
    }

    acc.displayName = displayName || acc.username;
    acc.role = role;
    if (password) {
      const salt = randomHex(12);
      acc.salt = salt;
      acc.passwordHash = hashPassword(password, salt);
    }
    if (key === DEFAULT_ADMIN_USERNAME) {
      acc.seededV2 = true;
    }
    return { ok: true, error: "", account: acc };
  }

  function deleteAccountRecord(accountsMap, historyMap, targetUsername, actingUsername) {
    const key = String(targetUsername || "").trim().toLowerCase();
    if (!accountsMap[key]) {
      return { ok: false, error: "Không tìm thấy tài khoản cần xóa." };
    }
    if (key === DEFAULT_ADMIN_USERNAME) {
      return { ok: false, error: `Không thể xóa tài khoản Admin gốc "@${DEFAULT_ADMIN_USERNAME}".` };
    }
    if (key === actingUsername) {
      return { ok: false, error: "Không thể xóa chính tài khoản đang đăng nhập." };
    }

    delete accountsMap[key];
    if (historyMap && Object.prototype.hasOwnProperty.call(historyMap, key)) {
      delete historyMap[key];
    }
    return { ok: true, error: "" };
  }

  /* ==================== EXPORT PURE HELPERS FOR NODE TESTS ==================== */

  const exportedHelpers = {
    sha256,
    hashPassword,
    shuffleArray,
    buildQuizSession,
    computeScores,
    createAttemptRecord,
    reconstructReviewItem,
    collectWrongQuestionIds,
    formatDuration,
    validateUsername,
    ensureDefaultAdminMap,
    createAccountRecord,
    updateAccountRecord,
    deleteAccountRecord,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exportedHelpers;
  }

  if (typeof document === "undefined") {
    return;
  }

  /* ==================== BROWSER APPLICATION ==================== */

  const QUESTION_BANK = Array.isArray(root.QUESTION_BANK) ? root.QUESTION_BANK : [];
  const QUESTION_MAP = {};
  QUESTION_BANK.forEach((q) => {
    QUESTION_MAP[q.id] = q;
  });

  // App state (synced with Supabase PostgreSQL via RPC)
  const state = {
    sessionToken: null,
    currentUser: null,
    currentUserObj: null,
    myAttempts: [],
    adminUsers: [],
    selectedCount: "20",
    selectedMode: "exam",
    session: null,
    lastAttempt: null,
    lastSessionIds: [],
    resultFilter: "all",
    timerInterval: null,
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function showEl(el) {
    if (el) el.classList.remove("hidden");
  }

  function hideEl(el) {
    if (el) el.classList.add("hidden");
  }

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  /* ==================== SUPABASE RPC CLIENT ==================== */

  function saveSessionToken(token) {
    state.sessionToken = token || null;
    try {
      if (token) {
        localStorage.setItem(STORAGE_KEYS.SESSION_TOKEN, token);
      } else {
        localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
      }
    } catch (_err) {
      // ignore storage errors
    }
  }

  function loadSessionToken() {
    try {
      return localStorage.getItem(STORAGE_KEYS.SESSION_TOKEN) || null;
    } catch (_err) {
      return null;
    }
  }

  async function callRpc(fnName, params) {
    const endpoint = `${SUPABASE_CONFIG.url}/rest/v1/rpc/${fnName}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_CONFIG.publishableKey,
        Authorization: `Bearer ${SUPABASE_CONFIG.publishableKey}`,
      },
      body: JSON.stringify(params || {}),
    });

    let data = null;
    try {
      data = await res.json();
    } catch (_err) {
      data = null;
    }

    if (!res.ok) {
      const msg =
        (data && (data.message || data.error || data.hint)) ||
        `Lỗi kết nối máy chủ (${res.status})`;
      throw new Error(msg);
    }

    return data || { ok: false, error: "Phản hồi không hợp lệ từ máy chủ." };
  }

  function handleUnauthorized() {
    stopTimer();
    saveSessionToken(null);
    state.currentUser = null;
    state.currentUserObj = null;
    state.myAttempts = [];
    state.adminUsers = [];
    state.session = null;
    state.lastAttempt = null;
    setAuthAlert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    switchView("auth");
  }

  function getAccounts() {
    const map = {};
    if (state.currentUserObj) {
      map[state.currentUserObj.username] = state.currentUserObj;
    }
    state.adminUsers.forEach((u) => {
      map[u.username] = u;
    });
    return map;
  }

  function isCurrentUserAdmin() {
    return Boolean(state.currentUserObj && state.currentUserObj.role === "admin");
  }

  function getUserHistory(_username) {
    return Array.isArray(state.myAttempts) ? state.myAttempts : [];
  }

  async function refreshMyAttempts() {
    if (!state.sessionToken) return [];
    const res = await callRpc("rpc_get_my_attempts", { p_token: state.sessionToken });
    if (res && res.error === "UNAUTHORIZED") {
      handleUnauthorized();
      return [];
    }
    if (res && res.ok && Array.isArray(res.attempts)) {
      state.myAttempts = res.attempts;
      updateHistoryBadge();
    }
    return state.myAttempts;
  }

  async function refreshAdminUsers() {
    if (!state.sessionToken || !isCurrentUserAdmin()) return [];
    const res = await callRpc("rpc_admin_list_users", { p_token: state.sessionToken });
    if (res && res.error === "UNAUTHORIZED") {
      handleUnauthorized();
      return [];
    }
    if (res && res.ok && Array.isArray(res.users)) {
      state.adminUsers = res.users;
    } else if (res && res.error) {
      setAdminAlert(res.error === "FORBIDDEN" ? "Bạn không có quyền quản trị." : res.error);
    }
    return state.adminUsers;
  }

  /* ==================== THEME ==================== */

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    $("theme-label").textContent = next === "dark" ? "Sáng" : "Tối";
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, next);
    } catch (_err) {
      // ignore storage errors
    }
  }

  function initTheme() {
    let saved = "light";
    try {
      saved = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
    } catch (_err) {
      saved = "light";
    }
    applyTheme(saved);
  }

  /* ==================== VIEW SWITCHING ==================== */

  const VIEWS = ["auth", "setup", "quiz", "result", "history", "admin"];

  function switchView(viewName) {
    let target = viewName;
    if (target === "admin" && !isCurrentUserAdmin()) {
      target = state.currentUser ? "setup" : "auth";
    }

    VIEWS.forEach((name) => {
      const node = $(`view-${name}`);
      if (name === target) {
        showEl(node);
      } else {
        hideEl(node);
      }
    });

    if (target !== "quiz") {
      stopTimer();
    }

    const isAuthed = Boolean(state.currentUser) && target !== "auth";
    const footer = $("site-footer");
    if (isAuthed) {
      showEl($("header-nav"));
      showEl($("user-chip"));
      if (footer) showEl(footer);
      if (isCurrentUserAdmin()) {
        showEl($("nav-admin"));
      } else {
        hideEl($("nav-admin"));
      }
      const accounts = getAccounts();
      const acc = accounts[state.currentUser];
      $("header-username").textContent = `@${acc ? acc.username : state.currentUser}`;
      updateHistoryBadge();
    } else {
      hideEl($("header-nav"));
      hideEl($("user-chip"));
      hideEl($("nav-admin"));
      if (footer) hideEl(footer);
    }

    $("nav-setup").classList.toggle("active", target === "setup" || target === "quiz" || target === "result");
    $("nav-history").classList.toggle("active", target === "history");
    $("nav-admin").classList.toggle("active", target === "admin");

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updateHistoryBadge() {
    const count = state.currentUser ? getUserHistory(state.currentUser).length : 0;
    $("nav-history-count").textContent = String(count);
  }

  /* ==================== AUTH FLOW (LOGIN ONLY) ==================== */

  function setAuthAlert(message) {
    const alert = $("auth-alert");
    if (!message) {
      hideEl(alert);
      alert.textContent = "";
      return;
    }
    alert.textContent = message;
    showEl(alert);
  }

  async function enterAccount(userObj) {
    state.currentUser = userObj.username;
    state.currentUserObj = userObj;
    await refreshMyAttempts();
    renderSetupView();
    switchView("setup");
  }

  async function handleLogin(e) {
    e.preventDefault();
    const rawUser = $("login-username").value.trim().toLowerCase();
    const password = $("login-password").value;

    if (!rawUser || !password) {
      setAuthAlert("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }

    const submitBtn = $("form-login").querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Đang đăng nhập...";
    }
    setAuthAlert("");

    try {
      const res = await callRpc("rpc_login", {
        p_username: rawUser,
        p_password: password,
      });

      if (!res || !res.ok || !res.token || !res.user) {
        setAuthAlert((res && res.error) || "Đăng nhập thất bại. Vui lòng thử lại.");
        return;
      }

      saveSessionToken(res.token);
      $("login-password").value = "";
      await enterAccount(res.user);
    } catch (err) {
      setAuthAlert(`Không thể kết nối cơ sở dữ liệu Supabase: ${err.message || "Lỗi mạng"}`);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  }

  async function handleLogout() {
    if (state.session && !state.session.finished) {
      const ok = window.confirm("Bạn đang làm bài dở. Đăng xuất sẽ hủy lượt làm hiện tại. Tiếp tục?");
      if (!ok) return;
    }
    const token = state.sessionToken;
    stopTimer();
    saveSessionToken(null);
    state.session = null;
    state.lastAttempt = null;
    state.currentUser = null;
    state.currentUserObj = null;
    state.myAttempts = [];
    state.adminUsers = [];
    setAuthAlert("");
    switchView("auth");

    if (token) {
      try {
        await callRpc("rpc_logout", { p_token: token });
      } catch (_err) {
        // ignore logout network errors
      }
    }
  }

  /* ==================== SCOPE CATALOG ==================== */

  function getScopeOptions() {
    const options = [];
    options.push({
      key: "all",
      label: `Tất cả ngân hàng câu hỏi (${QUESTION_BANK.length} câu)`,
      shortLabel: "Tất cả ngân hàng (273 câu)",
      questions: QUESTION_BANK.slice(),
      group: "Chung",
    });

    const parts = [1, 2, 3];
    parts.forEach((p) => {
      const qs = QUESTION_BANK.filter((q) => q.part === p);
      if (qs.length > 0) {
        options.push({
          key: `part:${p}`,
          label: `${qs[0].partLabel} (${qs.length} câu)`,
          shortLabel: qs[0].partLabel,
          questions: qs,
          group: "Theo phần",
        });
      }
    });

    // Chapters for Parts 1 & 2
    [1, 2].forEach((p) => {
      const partQs = QUESTION_BANK.filter((q) => q.part === p);
      const seen = new Set();
      partQs.forEach((q) => {
        if (seen.has(q.chapter)) return;
        seen.add(q.chapter);
        const chapQs = partQs.filter((x) => x.chapter === q.chapter);
        options.push({
          key: `chapter:${p}:${q.chapter}`,
          label: `P${p} · ${q.chapter} (${chapQs.length} câu)`,
          shortLabel: `Phần ${p} — ${q.chapter}`,
          questions: chapQs,
          group: `Theo chương (Phần ${p})`,
        });
      });
    });

    // Dynamic wrong questions pool for logged-in user
    const attempts = state.currentUser ? getUserHistory(state.currentUser) : [];
    const wrongIds = collectWrongQuestionIds(attempts);
    const wrongQs = wrongIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
    options.push({
      key: "wrong_pool",
      label: `Ôn lại câu đã làm sai (${wrongQs.length} câu)`,
      shortLabel: "Ôn lại câu đã làm sai",
      questions: wrongQs,
      group: "Ôn tập cá nhân",
      disabled: wrongQs.length === 0,
    });

    return options;
  }

  function findScopeByKey(key) {
    const all = getScopeOptions();
    return all.find((s) => s.key === key) || all[0];
  }

  /* ==================== SETUP VIEW ==================== */

  function computeAccountStats(attempts) {
    const totalAttempts = attempts.length;
    if (totalAttempts === 0) {
      return { totalAttempts: 0, avgPercent: null, bestLabel: null, totalAnswered: 0 };
    }
    let sumPercent = 0;
    let bestAttempt = attempts[0];
    let totalAnswered = 0;
    attempts.forEach((a) => {
      sumPercent += a.percent;
      if (
        a.percent > bestAttempt.percent ||
        (a.percent === bestAttempt.percent && a.correct > bestAttempt.correct)
      ) {
        bestAttempt = a;
      }
      totalAnswered += a.total - (a.unanswered || 0);
    });
    return {
      totalAttempts,
      avgPercent: Math.round(sumPercent / totalAttempts),
      bestLabel: `${bestAttempt.correct}/${bestAttempt.total}`,
      totalAnswered,
    };
  }

  function renderSetupView() {
    const accounts = getAccounts();
    const acc = accounts[state.currentUser];
    const displayName = acc ? acc.displayName : state.currentUser;
    $("setup-greeting").textContent = `Xin chào, ${displayName}`;

    const attempts = getUserHistory(state.currentUser);
    const stats = computeAccountStats(attempts);
    $("kpi-attempts").textContent = String(stats.totalAttempts);
    $("kpi-avg").textContent = stats.avgPercent !== null ? `${stats.avgPercent}%` : "—";
    $("kpi-best").textContent = stats.bestLabel !== null ? stats.bestLabel : "—";
    $("kpi-answered").textContent = String(stats.totalAnswered);

    // Populate scope select
    const select = $("setup-scope");
    const prevKey = select.value || "all";
    clearEl(select);

    const scopes = getScopeOptions();
    const groups = new Map();
    scopes.forEach((sc) => {
      if (!groups.has(sc.group)) groups.set(sc.group, []);
      groups.get(sc.group).push(sc);
    });

    groups.forEach((items, groupName) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = groupName;
      items.forEach((sc) => {
        const opt = document.createElement("option");
        opt.value = sc.key;
        opt.textContent = sc.label;
        opt.disabled = Boolean(sc.disabled);
        optgroup.appendChild(opt);
      });
      select.appendChild(optgroup);
    });

    const stillValid = scopes.find((s) => s.key === prevKey && !s.disabled);
    select.value = stillValid ? prevKey : "all";

    syncSetupCountButtons();
    updateHistoryBadge();
  }

  function syncSetupCountButtons() {
    const scope = findScopeByKey($("setup-scope").value);
    const poolSize = scope.questions.length;
    $("setup-pool-badge").textContent = `${poolSize} câu khả dụng`;

    const buttons = document.querySelectorAll("#setup-count-group .pill-btn");
    let activeStillValid = false;

    buttons.forEach((btn) => {
      const val = btn.dataset.count;
      const num = val === "all" ? poolSize : Number(val);
      const isDisabled = val !== "all" && num > poolSize;
      btn.disabled = isDisabled;
      if (val === state.selectedCount && !isDisabled) {
        activeStillValid = true;
      }
      btn.classList.toggle("active", val === state.selectedCount && !isDisabled);
    });

    if (!activeStillValid) {
      state.selectedCount = "all";
      buttons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.count === "all");
      });
    }

    $("btn-start-quiz").disabled = poolSize === 0;
  }

  function startQuizFromPool(poolQuestions, requestedCount, config, prevIds) {
    const session = buildQuizSession(poolQuestions, requestedCount, config, prevIds);
    if (!session) return;
    state.session = session;
    state.lastAttempt = null;
    state.lastSessionIds = session.items.map((it) => it.qId);
    renderQuizView();
    switchView("quiz");
    startTimer();
  }

  function handleSetupSubmit(e) {
    e.preventDefault();
    const scope = findScopeByKey($("setup-scope").value);
    if (scope.questions.length === 0) return;

    state.selectedMode = "exam";

    startQuizFromPool(
      scope.questions,
      state.selectedCount,
      {
        scopeKey: scope.key,
        scopeLabel: scope.shortLabel,
        mode: "exam",
      },
      null
    );
  }

  /* ==================== TIMER ==================== */

  function startTimer() {
    stopTimer();
    const updateTick = () => {
      if (!state.session || state.session.finished) return;
      const elapsed = Math.floor((Date.now() - state.session.startedAt) / 1000);
      state.session.durationSec = elapsed;
      $("quiz-timer").textContent = formatDuration(elapsed);
    };
    updateTick();
    state.timerInterval = window.setInterval(updateTick, 1000);
  }

  function stopTimer() {
    if (state.timerInterval !== null) {
      window.clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  /* ==================== QUIZ VIEW ==================== */

  function renderQuizView() {
    if (!state.session) return;
    renderQuizToolbar();
    renderCurrentQuestion();
    renderQuestionMap();
    renderMapLegend();
  }

  function renderQuizToolbar() {
    const ses = state.session;
    const scores = computeScores(ses.items, ses.answers);

    if (ses.mode === "practice") {
      $("quiz-score-label").textContent = "Đúng:";
      $("quiz-score-value").textContent = `${scores.correct} / ${scores.total}`;
    } else {
      $("quiz-score-label").textContent = "Đã chọn:";
      $("quiz-score-value").textContent = `${scores.answered} / ${scores.total}`;
    }

    const pct = scores.total > 0 ? Math.round((scores.answered / scores.total) * 100) : 0;
    $("quiz-progress-fill").style.width = `${pct}%`;
    $("map-answered-text").textContent = `${scores.answered}/${scores.total}`;
    $("quiz-timer").textContent = formatDuration(ses.durationSec);
  }

  function renderCurrentQuestion() {
    const ses = state.session;
    const idx = ses.currentIndex;
    const item = ses.items[idx];
    const total = ses.items.length;
    const chosen = ses.answers[idx] || null;
    const isPractice = ses.mode === "practice";
    const isRevealed = isPractice && chosen !== null;

    $("q-counter").textContent = `CÂU ${String(idx + 1).padStart(2, "0")} / ${total}`;
    $("q-chapter").textContent = `P${item.part} · ${item.chapter}`;
    $("q-orig-id").textContent = `#${item.qId}`;
    $("q-text").textContent = item.question;

    const optionsWrap = $("q-options");
    clearEl(optionsWrap);

    item.optionOrder.forEach((origKey, optIdx) => {
      const displayLetter = DISPLAY_LETTERS[optIdx];
      const text = item.options[origKey];

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";

      let badgeText = "";
      if (isRevealed) {
        btn.disabled = true;
        const isCorrectOpt = origKey === item.correctOrigKey;
        const isChosenOpt = origKey === chosen;
        if (isChosenOpt && isCorrectOpt) {
          btn.classList.add("state-correct");
          badgeText = "✓ ĐÚNG";
        } else if (isChosenOpt && !isCorrectOpt) {
          btn.classList.add("state-wrong");
          badgeText = "✕ SAI";
        } else if (!isChosenOpt && isCorrectOpt) {
          btn.classList.add("state-reveal-correct");
          badgeText = "✓ ĐÁP ÁN ĐÚNG";
        }
      } else if (chosen === origKey) {
        btn.classList.add("state-selected");
      }

      const letterEl = document.createElement("span");
      letterEl.className = "opt-letter";
      letterEl.textContent = displayLetter;

      const textEl = document.createElement("span");
      textEl.className = "opt-text";
      textEl.textContent = text;

      btn.appendChild(letterEl);
      btn.appendChild(textEl);

      if (badgeText) {
        const badgeEl = document.createElement("span");
        badgeEl.className = "opt-badge";
        badgeEl.textContent = badgeText;
        btn.appendChild(badgeEl);
      }

      btn.addEventListener("click", () => handleSelectOption(origKey));
      optionsWrap.appendChild(btn);
    });

    // Feedback strip (practice mode only)
    const fb = $("q-feedback");
    if (isRevealed) {
      const correctLetter = DISPLAY_LETTERS[item.correctDisplayIndex];
      const isRight = chosen === item.correctOrigKey;
      fb.className = `feedback-strip ${isRight ? "is-correct" : "is-wrong"}`;
      fb.textContent = isRight
        ? `✓ Chính xác! Đáp án đúng là ${correctLetter}.`
        : `✕ Chưa đúng — Đáp án đúng là ${correctLetter}.`;
      showEl(fb);
    } else {
      hideEl(fb);
      fb.textContent = "";
    }

    // Navigation buttons
    $("btn-prev-q").disabled = idx === 0;
    if (idx === total - 1) {
      $("btn-next-q").textContent = "Hoàn thành & Nộp bài →";
    } else {
      $("btn-next-q").textContent = "Câu tiếp theo →";
    }
  }

  function renderQuestionMap() {
    const ses = state.session;
    const grid = $("q-map-grid");
    clearEl(grid);

    ses.items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-cell";
      btn.textContent = String(idx + 1);
      btn.setAttribute("aria-label", `Chuyển đến câu ${idx + 1}`);

      const chosen = ses.answers[idx] || null;
      if (chosen !== null) {
        if (ses.mode === "practice") {
          btn.classList.add(chosen === item.correctOrigKey ? "is-correct" : "is-wrong");
        } else {
          btn.classList.add("is-answered");
        }
      }
      if (idx === ses.currentIndex) {
        btn.classList.add("is-current");
      }

      btn.addEventListener("click", () => {
        ses.currentIndex = idx;
        renderCurrentQuestion();
        renderQuestionMap();
      });
      grid.appendChild(btn);
    });
  }

  function renderMapLegend() {
    const legend = $("map-legend");
    clearEl(legend);
    const items =
      state.session.mode === "practice"
        ? [
            { cls: "", text: "Chưa làm" },
            { cls: "sw-correct", text: "Đúng" },
            { cls: "sw-wrong", text: "Sai" },
          ]
        : [
            { cls: "", text: "Chưa chọn" },
            { cls: "sw-answered", text: "Đã chọn" },
          ];
    items.forEach((it) => {
      const span = document.createElement("span");
      span.className = "legend-item";
      const sw = document.createElement("span");
      sw.className = `legend-swatch ${it.cls}`;
      span.appendChild(sw);
      span.appendChild(document.createTextNode(it.text));
      legend.appendChild(span);
    });
  }

  function handleSelectOption(origKey) {
    const ses = state.session;
    if (!ses || ses.finished) return;
    const idx = ses.currentIndex;

    if (ses.mode === "practice" && ses.answers[idx] !== undefined) {
      // Lock choice in practice mode after revealing answer
      return;
    }

    ses.answers[idx] = origKey;
    renderQuizToolbar();
    renderCurrentQuestion();
    renderQuestionMap();
  }

  function handleRetryCurrentSession() {
    if (!state.session) return;
    const ses = state.session;
    const scores = computeScores(ses.items, ses.answers);
    if (!ses.finished && scores.answered > 0) {
      const ok = window.confirm("Làm lại sẽ hủy lượt hiện tại và trộn ngẫu nhiên lại toàn bộ câu hỏi & đáp án. Tiếp tục?");
      if (!ok) return;
    }

    const poolQuestions = ses.poolIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
    startQuizFromPool(
      poolQuestions,
      ses.requestedCount,
      {
        scopeKey: ses.scopeKey,
        scopeLabel: ses.scopeLabel,
        mode: ses.mode,
      },
      state.lastSessionIds
    );
  }

  async function handleSubmitQuiz() {
    const ses = state.session;
    if (!ses || ses.finished) return;
    const scores = computeScores(ses.items, ses.answers);

    if (scores.unanswered > 0) {
      const ok = window.confirm(
        `Bạn còn ${scores.unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài và chấm điểm?`
      );
      if (!ok) return;
    }

    ses.durationSec = Math.floor((Date.now() - ses.startedAt) / 1000);
    ses.finished = true;
    stopTimer();

    if (!ses.saved) {
      const attempt = createAttemptRecord(ses);
      ses.saved = true;
      state.lastAttempt = attempt;
      state.myAttempts.unshift(attempt);
      updateHistoryBadge();

      try {
        const res = await callRpc("rpc_save_attempt", {
          p_token: state.sessionToken,
          p_attempt: attempt,
        });
        if (res && res.error === "UNAUTHORIZED") {
          handleUnauthorized();
          return;
        }
        if (res && !res.ok) {
          console.error("Save attempt failed:", res.error);
        }
      } catch (err) {
        console.error("Save attempt network error:", err);
      }
    }

    state.resultFilter = "all";
    renderResultView();
    switchView("result");
  }

  function handleExitQuiz() {
    const ses = state.session;
    if (ses && !ses.finished) {
      const scores = computeScores(ses.items, ses.answers);
      if (scores.answered > 0) {
        const ok = window.confirm("Thoát sẽ hủy tiến trình bài làm hiện tại. Bạn có chắc muốn thoát?");
        if (!ok) return;
      }
    }
    stopTimer();
    state.session = null;
    renderSetupView();
    switchView("setup");
  }

  /* ==================== RESULT VIEW ==================== */

  function renderResultView() {
    const attempt = state.lastAttempt;
    if (!attempt) return;

    const modeLabel = attempt.mode === "practice" ? "Luyện tập" : "Thi thử";
    $("res-scope-label").textContent = `${attempt.scopeLabel} · ${modeLabel}`;
    $("res-fraction").textContent = `${attempt.correct} / ${attempt.total}`;
    $("res-percent").textContent = `${attempt.percent}%`;
    $("res-wrong").textContent = String(attempt.wrong);
    $("res-unanswered").textContent = String(attempt.unanswered);
    $("res-duration").textContent = formatDuration(attempt.durationSec);
    $("res-saved-note").textContent = `✓ Đã lưu kết quả vào lịch sử tài khoản @${state.currentUser}`;

    const wrongCount = attempt.wrong + attempt.unanswered;
    const reviewWrongBtn = $("btn-res-review-wrong");
    if (wrongCount > 0) {
      reviewWrongBtn.textContent = `Ôn lại các câu sai / bỏ trống (${wrongCount} câu)`;
      showEl(reviewWrongBtn);
    } else {
      hideEl(reviewWrongBtn);
    }

    $("res-tab-all").textContent = `Tất cả (${attempt.total})`;
    $("res-tab-wrong").textContent = `Câu sai / Bỏ trống (${wrongCount})`;
    $("res-tab-correct").textContent = `Câu đúng (${attempt.correct})`;

    document.querySelectorAll("#res-filter-tabs .filter-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === state.resultFilter);
    });

    renderReviewCards($("res-review-list"), attempt.items, state.resultFilter);
  }

  function renderReviewCards(container, recordItems, filter) {
    clearEl(container);
    let shown = 0;

    recordItems.forEach((rec, idx) => {
      const review = reconstructReviewItem(rec, QUESTION_MAP);
      if (!review) return;

      if (filter === "wrong" && review.isCorrect) return;
      if (filter === "correct" && !review.isCorrect) return;
      shown += 1;

      const card = document.createElement("div");
      card.className = "card review-item";

      const head = document.createElement("div");
      head.className = "review-item-head";

      const leftMeta = document.createElement("div");
      leftMeta.className = "question-tags";
      const numTag = document.createElement("span");
      numTag.className = "meta-tag meta-id";
      numTag.textContent = `CÂU ${idx + 1} · #${review.qId}`;
      const chapTag = document.createElement("span");
      chapTag.className = "meta-tag";
      chapTag.textContent = `P${review.part} · ${review.chapter}`;
      leftMeta.appendChild(numTag);
      leftMeta.appendChild(chapTag);

      const status = document.createElement("span");
      status.className = `review-status-badge ${review.isCorrect ? "is-correct" : "is-wrong"}`;
      if (review.isCorrect) {
        status.textContent = "✓ ĐÚNG";
      } else if (review.chosenOrigKey === null) {
        status.textContent = "— CHƯA TRẢ LỜI";
      } else {
        status.textContent = "✕ SAI";
      }

      head.appendChild(leftMeta);
      head.appendChild(status);

      const qTitle = document.createElement("p");
      qTitle.className = "review-item-q";
      qTitle.textContent = review.question;

      const optsWrap = document.createElement("div");
      optsWrap.className = "review-options";

      review.optionOrder.forEach((origKey, optIdx) => {
        const displayLetter = DISPLAY_LETTERS[optIdx];
        const optBtn = document.createElement("div");
        optBtn.className = "option-btn";

        const isCorrectOpt = origKey === review.correctOrigKey;
        const isChosenOpt = origKey === review.chosenOrigKey;
        let badge = "";

        if (isChosenOpt && isCorrectOpt) {
          optBtn.classList.add("state-correct");
          badge = "✓ BẠN CHỌN ĐÚNG";
        } else if (isChosenOpt && !isCorrectOpt) {
          optBtn.classList.add("state-wrong");
          badge = "✕ BẠN CHỌN";
        } else if (!isChosenOpt && isCorrectOpt) {
          optBtn.classList.add("state-reveal-correct");
          badge = "✓ ĐÁP ÁN ĐÚNG";
        }

        const lSpan = document.createElement("span");
        lSpan.className = "opt-letter";
        lSpan.textContent = displayLetter;

        const tSpan = document.createElement("span");
        tSpan.className = "opt-text";
        tSpan.textContent = review.options[origKey];

        optBtn.appendChild(lSpan);
        optBtn.appendChild(tSpan);

        if (badge) {
          const bSpan = document.createElement("span");
          bSpan.className = "opt-badge";
          bSpan.textContent = badge;
          optBtn.appendChild(bSpan);
        }
        optsWrap.appendChild(optBtn);
      });

      card.appendChild(head);
      card.appendChild(qTitle);
      card.appendChild(optsWrap);
      container.appendChild(card);
    });

    if (shown === 0) {
      const empty = document.createElement("div");
      empty.className = "card empty-state";
      empty.textContent = "Không có câu hỏi nào trong mục lọc này.";
      container.appendChild(empty);
    }
  }

  function handleRetryWrongFromResult() {
    const attempt = state.lastAttempt;
    if (!attempt) return;
    const wrongIds = attempt.items
      .filter((it) => !it.isCorrect)
      .map((it) => it.qId);
    const pool = wrongIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
    if (pool.length === 0) return;

    startQuizFromPool(
      pool,
      "all",
      {
        scopeKey: "wrong_from_attempt",
        scopeLabel: `Ôn câu sai (${pool.length} câu)`,
        mode: "exam",
      },
      null
    );
  }

  /* ==================== HISTORY VIEW ==================== */

  function setHistAlert(msg) {
    const alert = $("hist-alert");
    if (!msg) {
      hideEl(alert);
      alert.textContent = "";
      return;
    }
    alert.textContent = msg;
    showEl(alert);
  }

  function renderHistoryView() {
    const attempts = getUserHistory(state.currentUser);
    const stats = computeAccountStats(attempts);
    const wrongPoolIds = collectWrongQuestionIds(attempts);

    $("hist-title").textContent = `Lịch sử tài khoản @${state.currentUser}`;
    $("hist-kpi-attempts").textContent = String(stats.totalAttempts);
    $("hist-kpi-avg").textContent = stats.avgPercent !== null ? `${stats.avgPercent}%` : "—";
    $("hist-kpi-best").textContent = stats.bestLabel !== null ? stats.bestLabel : "—";
    $("hist-kpi-wrong-pool").textContent = String(wrongPoolIds.length);
    $("btn-hist-clear").disabled = attempts.length === 0;
    $("btn-hist-export").disabled = attempts.length === 0;

    updateHistoryBadge();

    if (attempts.length === 0) {
      hideEl($("hist-table-wrap"));
      showEl($("hist-empty"));
      return;
    }

    showEl($("hist-table-wrap"));
    hideEl($("hist-empty"));

    const tbody = $("hist-tbody");
    clearEl(tbody);

    attempts.forEach((att) => {
      const tr = document.createElement("tr");

      // Time
      const tdTime = document.createElement("td");
      tdTime.className = "hist-mono";
      tdTime.textContent = formatDateTime(att.timestamp);

      // Scope & Mode
      const tdScope = document.createElement("td");
      const scopeTitle = document.createElement("div");
      scopeTitle.className = "hist-scope-title";
      scopeTitle.textContent = att.scopeLabel || "Bài trắc nghiệm";
      const modeBadge = document.createElement("span");
      modeBadge.className = "hist-mode-badge";
      modeBadge.textContent = att.mode === "practice" ? "LUYỆN TẬP" : "THI THỬ";
      tdScope.appendChild(scopeTitle);
      tdScope.appendChild(modeBadge);

      // Score X / N
      const tdScore = document.createElement("td");
      tdScore.className = "hist-score";
      tdScore.textContent = `${att.correct} / ${att.total}`;

      // Percent
      const tdPct = document.createElement("td");
      tdPct.className = "hist-mono";
      tdPct.textContent = `${att.percent}%`;

      // Duration
      const tdDur = document.createElement("td");
      tdDur.className = "hist-mono";
      tdDur.textContent = formatDuration(att.durationSec);

      // Actions
      const tdAct = document.createElement("td");
      tdAct.className = "col-actions";
      const actWrap = document.createElement("div");
      actWrap.className = "row-actions";

      const btnView = document.createElement("button");
      btnView.type = "button";
      btnView.className = "btn btn-outline btn-sm";
      btnView.textContent = "Chi tiết";
      btnView.addEventListener("click", () => openHistoryModal(att));

      const btnRedo = document.createElement("button");
      btnRedo.type = "button";
      btnRedo.className = "btn btn-primary btn-sm";
      btnRedo.textContent = "↻ Làm lại";
      btnRedo.addEventListener("click", () => redoHistoryAttempt(att));

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-ghost btn-sm";
      btnDel.textContent = "Xóa";
      btnDel.addEventListener("click", async () => {
        if (!window.confirm("Xóa lượt làm bài này khỏi lịch sử?")) return;
        try {
          const res = await callRpc("rpc_delete_my_attempt", {
            p_token: state.sessionToken,
            p_attempt_id: att.id,
          });
          if (res && res.error === "UNAUTHORIZED") {
            handleUnauthorized();
            return;
          }
          state.myAttempts = state.myAttempts.filter((a) => a.id !== att.id);
          renderHistoryView();
        } catch (err) {
          setHistAlert(`Không thể xóa lượt làm bài: ${err.message}`);
        }
      });

      actWrap.appendChild(btnView);
      actWrap.appendChild(btnRedo);
      actWrap.appendChild(btnDel);
      tdAct.appendChild(actWrap);

      tr.appendChild(tdTime);
      tr.appendChild(tdScope);
      tr.appendChild(tdScore);
      tr.appendChild(tdPct);
      tr.appendChild(tdDur);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  function redoHistoryAttempt(att) {
    const ids = (att.items || []).map((it) => it.qId);
    const pool = ids.map((id) => QUESTION_MAP[id]).filter(Boolean);
    if (pool.length === 0) return;

    startQuizFromPool(
      pool,
      "all",
      {
        scopeKey: att.scopeKey || "history_redo",
        scopeLabel: att.scopeLabel || "Làm lại từ lịch sử",
        mode: "exam",
      },
      ids
    );
  }

  function openHistoryModal(att) {
    const modeLabel = att.mode === "practice" ? "Luyện tập" : "Thi thử";
    $("modal-detail-meta").textContent = `${formatDateTime(att.timestamp)} · ${att.scopeLabel} · ${modeLabel} · ${formatDuration(att.durationSec)}`;
    $("modal-detail-title").textContent = `${att.correct} / ${att.total} câu đúng (${att.percent}%)`;
    renderReviewCards($("modal-detail-body"), att.items || [], "all");
    showEl($("modal-detail"));
  }

  function closeHistoryModal() {
    hideEl($("modal-detail"));
    clearEl($("modal-detail-body"));
  }

  function handleExportHistory() {
    const attempts = getUserHistory(state.currentUser);
    const payload = {
      app: "trac-nghiem-attt",
      version: 1,
      username: state.currentUser,
      exportedAt: new Date().toISOString(),
      attempts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `lich-su-attt-${state.currentUser}-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setHistAlert(`Đã xuất ${attempts.length} lượt làm bài của @${state.currentUser}.`);
  }

  function handleImportHistory(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(String(reader.result || ""));
        const incoming = Array.isArray(data)
          ? data
          : Array.isArray(data.attempts)
          ? data.attempts
          : null;

        if (!incoming) {
          setHistAlert("File JSON không hợp lệ. Vui lòng chọn đúng file sao lưu được xuất từ trang này.");
          return;
        }

        const res = await callRpc("rpc_import_my_attempts", {
          p_token: state.sessionToken,
          p_attempts: incoming,
        });
        if (res && res.error === "UNAUTHORIZED") {
          handleUnauthorized();
          return;
        }
        if (!res || !res.ok) {
          setHistAlert((res && res.error) || "Không thể nhập sao lưu lên Supabase.");
          return;
        }

        await refreshMyAttempts();
        renderHistoryView();
        setHistAlert(`Nhập sao lưu thành công: đã thêm ${res.added || 0} lượt làm bài mới vào tài khoản @${state.currentUser}.`);
      } catch (_err) {
        setHistAlert("Không thể đọc file JSON hoặc kết nối Supabase. Hãy kiểm tra lại.");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  async function handleClearHistory() {
    const attempts = getUserHistory(state.currentUser);
    if (attempts.length === 0) return;
    if (!window.confirm(`Xóa toàn bộ ${attempts.length} lượt làm bài của tài khoản @${state.currentUser}? Hành động này không thể hoàn tác.`)) {
      return;
    }
    try {
      const res = await callRpc("rpc_clear_my_attempts", { p_token: state.sessionToken });
      if (res && res.error === "UNAUTHORIZED") {
        handleUnauthorized();
        return;
      }
      state.myAttempts = [];
      setHistAlert("Đã xóa toàn bộ lịch sử làm bài.");
      renderHistoryView();
    } catch (err) {
      setHistAlert(`Không thể xóa lịch sử: ${err.message}`);
    }
  }

  /* ==================== ADMIN VIEW ==================== */

  function setAdminAlert(msg) {
    const alert = $("admin-alert");
    if (!msg) {
      hideEl(alert);
      alert.textContent = "";
      return;
    }
    alert.textContent = msg;
    showEl(alert);
  }

  function setUserFormAlert(msg) {
    const alert = $("user-form-alert");
    if (!msg) {
      hideEl(alert);
      alert.textContent = "";
      return;
    }
    alert.textContent = msg;
    showEl(alert);
  }

  function setCpAlert(msg) {
    const alert = $("cp-alert");
    if (!msg) {
      hideEl(alert);
      alert.textContent = "";
      return;
    }
    alert.textContent = msg;
    showEl(alert);
  }

  function createPasswordCell(passwordText) {
    const wrap = document.createElement("div");
    wrap.className = "pw-cell";

    const val = document.createElement("span");
    val.className = "pw-value";
    const hasPw = typeof passwordText === "string" && passwordText.length > 0;
    val.textContent = hasPw ? "••••••" : "—";
    wrap.appendChild(val);

    if (hasPw) {
      let revealed = false;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline btn-xs";
      btn.textContent = "Hiện";
      btn.addEventListener("click", () => {
        revealed = !revealed;
        val.textContent = revealed ? passwordText : "••••••";
        btn.textContent = revealed ? "Ẩn" : "Hiện";
      });
      wrap.appendChild(btn);
    }

    return wrap;
  }

  function openChangePasswordModal() {
    setCpAlert("");
    $("cp-old-password").value = "";
    $("cp-new-password").value = "";
    $("cp-confirm-password").value = "";
    $("modal-cp-meta").textContent = `TÀI KHOẢN @${state.currentUser || ""}`;
    showEl($("modal-change-password"));
    $("cp-old-password").focus();
  }

  function closeChangePasswordModal() {
    hideEl($("modal-change-password"));
    setCpAlert("");
    $("cp-old-password").value = "";
    $("cp-new-password").value = "";
    $("cp-confirm-password").value = "";
  }

  async function handleChangePasswordSubmit(e) {
    e.preventDefault();
    const oldPassword = $("cp-old-password").value;
    const newPassword = $("cp-new-password").value;
    const confirmPassword = $("cp-confirm-password").value;

    if (!oldPassword || !newPassword || !confirmPassword) {
      setCpAlert("Vui lòng nhập đầy đủ cả 3 ô mật khẩu.");
      return;
    }
    if (newPassword.length < 3) {
      setCpAlert("Mật khẩu mới cần tối thiểu 3 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setCpAlert("Mật khẩu xác nhận không khớp.");
      return;
    }

    const btn = $("btn-cp-submit");
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Đang lưu...";
    setCpAlert("");

    try {
      const res = await callRpc("rpc_change_my_password", {
        p_token: state.sessionToken,
        p_old_password: oldPassword,
        p_new_password: newPassword,
      });

      if (res && res.error === "UNAUTHORIZED") {
        closeChangePasswordModal();
        handleUnauthorized();
        return;
      }
      if (!res || !res.ok) {
        setCpAlert((res && res.error) || "Không thể đổi mật khẩu.");
        return;
      }

      $("cp-old-password").value = "";
      $("cp-new-password").value = "";
      $("cp-confirm-password").value = "";
      setCpAlert("✓ Đổi mật khẩu thành công!");

      if (isCurrentUserAdmin() && !$("view-admin").classList.contains("hidden")) {
        await refreshAdminUsers();
        renderAdminView();
      }
    } catch (err) {
      setCpAlert(`Lỗi kết nối máy chủ: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function renderAdminView() {
    const query = ($("admin-search").value || "").trim().toLowerCase();
    const allList = state.adminUsers.slice();

    $("admin-total-badge").textContent = `${allList.length} tài khoản`;

    const filtered = allList.filter((acc) => {
      if (!query) return true;
      return (
        acc.username.toLowerCase().includes(query) ||
        String(acc.displayName || "").toLowerCase().includes(query)
      );
    });

    const tbody = $("admin-users-tbody");
    clearEl(tbody);

    if (filtered.length === 0) {
      hideEl($("admin-table-wrap"));
      showEl($("admin-empty"));
      return;
    }

    showEl($("admin-table-wrap"));
    hideEl($("admin-empty"));

    filtered.forEach((acc) => {
      const totalAttempts = Number(acc.totalAttempts || 0);
      const isRootAdmin = acc.username === DEFAULT_ADMIN_USERNAME;
      const isSelf = acc.username === state.currentUser;

      const tr = document.createElement("tr");

      const tdUser = document.createElement("td");
      tdUser.className = "hist-mono";
      tdUser.textContent = `@${acc.username}`;

      const tdName = document.createElement("td");
      tdName.style.fontWeight = "600";
      tdName.textContent = acc.displayName || acc.username;

      const tdPw = document.createElement("td");
      tdPw.appendChild(createPasswordCell(acc.password));

      const tdRole = document.createElement("td");
      const roleBadge = document.createElement("span");
      roleBadge.className = `role-badge ${acc.role === "admin" ? "role-admin" : "role-user"}`;
      roleBadge.textContent = acc.role === "admin" ? "ADMIN" : "THÀNH VIÊN";
      tdRole.appendChild(roleBadge);

      const tdDate = document.createElement("td");
      tdDate.className = "hist-mono";
      tdDate.textContent = formatDate(acc.createdAt);

      const tdStats = document.createElement("td");
      tdStats.className = "hist-mono";
      tdStats.textContent =
        totalAttempts > 0
          ? `${totalAttempts} lượt · TB ${acc.avgPercent}%`
          : "Chưa làm bài";

      const tdAct = document.createElement("td");
      tdAct.className = "col-actions";
      const actWrap = document.createElement("div");
      actWrap.className = "row-actions";

      const btnView = document.createElement("button");
      btnView.type = "button";
      btnView.className = "btn btn-outline btn-sm";
      btnView.textContent = "Xem";
      btnView.addEventListener("click", () => openUserInfoModal(acc.username));

      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.className = "btn btn-outline btn-sm";
      btnEdit.textContent = "Sửa";
      btnEdit.addEventListener("click", () => openUserFormModal("edit", acc));

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-ghost btn-sm";
      btnDel.textContent = "Xóa";
      btnDel.disabled = isRootAdmin || isSelf;
      if (isRootAdmin || isSelf) {
        btnDel.title = isRootAdmin
          ? "Không thể xóa tài khoản Admin gốc"
          : "Không thể tự xóa tài khoản đang đăng nhập";
      }
      btnDel.addEventListener("click", () => handleAdminDeleteUser(acc.username));

      actWrap.appendChild(btnView);
      actWrap.appendChild(btnEdit);
      actWrap.appendChild(btnDel);
      tdAct.appendChild(actWrap);

      tr.appendChild(tdUser);
      tr.appendChild(tdName);
      tr.appendChild(tdPw);
      tr.appendChild(tdRole);
      tr.appendChild(tdDate);
      tr.appendChild(tdStats);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  function openUserFormModal(mode, account) {
    setUserFormAlert("");
    const isEdit = mode === "edit" && account;
    $("uf-mode").value = isEdit ? "edit" : "add";
    $("modal-user-form-title").textContent = isEdit
      ? `Chỉnh sửa @${account.username}`
      : "Thêm tài khoản mới";
    $("uf-username").value = isEdit ? account.username : "";
    $("uf-username").disabled = Boolean(isEdit);
    $("uf-display").value = isEdit ? (account.displayName || account.username) : "";
    $("uf-password").value = "";
    $("uf-password-label").textContent = isEdit
      ? "Mật khẩu mới (để trống nếu giữ nguyên)"
      : "Mật khẩu (tối thiểu 3 ký tự)";
    $("uf-role").value = isEdit && account.role === "admin" ? "admin" : "user";
    const lockRole =
      Boolean(isEdit) &&
      (account.username === DEFAULT_ADMIN_USERNAME || account.username === state.currentUser);
    $("uf-role").disabled = lockRole;
    $("btn-uf-submit").textContent = isEdit ? "Cập nhật" : "Thêm tài khoản";
    showEl($("modal-user-form"));
    if (isEdit) {
      $("uf-display").focus();
    } else {
      $("uf-username").focus();
    }
  }

  function closeUserFormModal() {
    hideEl($("modal-user-form"));
    setUserFormAlert("");
  }

  async function handleUserFormSubmit(e) {
    e.preventDefault();
    const mode = $("uf-mode").value;
    const username = $("uf-username").value.trim().toLowerCase();
    const displayName = $("uf-display").value.trim();
    const password = $("uf-password").value;
    const role = $("uf-role").value;

    const btn = $("btn-uf-submit");
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Đang lưu...";
    setUserFormAlert("");

    try {
      const rpcName = mode === "edit" ? "rpc_admin_update_user" : "rpc_admin_create_user";
      const res = await callRpc(rpcName, {
        p_token: state.sessionToken,
        p_username: username,
        p_display_name: displayName,
        p_password: password,
        p_role: role,
      });

      if (res && res.error === "UNAUTHORIZED") {
        closeUserFormModal();
        handleUnauthorized();
        return;
      }
      if (!res || !res.ok || !res.user) {
        setUserFormAlert((res && res.error) || "Không thể lưu tài khoản.");
        return;
      }

      if (res.user.username === state.currentUser) {
        state.currentUserObj = res.user;
      }

      closeUserFormModal();
      setAdminAlert(
        mode === "edit"
          ? `Đã cập nhật tài khoản "@${res.user.username}".`
          : `Đã thêm tài khoản mới "@${res.user.username}".`
      );
      await refreshAdminUsers();
      renderAdminView();
    } catch (err) {
      setUserFormAlert(`Lỗi kết nối máy chủ: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  async function handleAdminDeleteUser(username) {
    if (!window.confirm(`Xóa tài khoản "@${username}" cùng toàn bộ lịch sử làm bài của họ?`)) {
      return;
    }
    try {
      const res = await callRpc("rpc_admin_delete_user", {
        p_token: state.sessionToken,
        p_username: username,
      });
      if (res && res.error === "UNAUTHORIZED") {
        handleUnauthorized();
        return;
      }
      if (!res || !res.ok) {
        setAdminAlert((res && res.error) || "Không thể xóa tài khoản.");
        return;
      }
      setAdminAlert(`Đã xóa tài khoản "@${username}".`);
      await refreshAdminUsers();
      renderAdminView();
    } catch (err) {
      setAdminAlert(`Lỗi kết nối máy chủ: ${err.message}`);
    }
  }

  async function openUserInfoModal(username) {
    try {
      const res = await callRpc("rpc_admin_get_user_attempts", {
        p_token: state.sessionToken,
        p_username: username,
      });
      if (res && res.error === "UNAUTHORIZED") {
        handleUnauthorized();
        return;
      }
      if (!res || !res.ok || !res.user) {
        setAdminAlert((res && res.error) || "Không thể tải thông tin tài khoản.");
        return;
      }

      const acc = res.user;
      const attempts = Array.isArray(res.attempts) ? res.attempts : [];
      const stats = computeAccountStats(attempts);

      $("modal-user-info-meta").textContent =
        acc.role === "admin" ? "THÔNG TIN QUẢN TRỊ VIÊN" : "THÔNG TIN THÀNH VIÊN";
      $("modal-user-info-title").textContent = `@${acc.username}`;

      const profileEl = $("user-info-profile");
      clearEl(profileEl);
      const fields = [
        { label: "Tên đăng nhập", value: `@${acc.username}` },
        { label: "Tên hiển thị", value: acc.displayName || acc.username },
        { label: "Mật khẩu", isPassword: true, value: acc.password },
        { label: "Vai trò", value: acc.role === "admin" ? "Quản trị viên (Admin)" : "Thành viên" },
        { label: "Ngày tạo", value: formatDateTime(acc.createdAt || Date.now()) },
      ];
      fields.forEach((f) => {
        const box = document.createElement("div");
        box.className = "user-info-item";
        const lbl = document.createElement("span");
        lbl.className = "user-info-label";
        lbl.textContent = f.label;
        box.appendChild(lbl);
        if (f.isPassword) {
          box.appendChild(createPasswordCell(f.value));
        } else {
          const val = document.createElement("span");
          val.className = "user-info-value";
          val.textContent = f.value;
          box.appendChild(val);
        }
        profileEl.appendChild(box);
      });

      $("ui-kpi-attempts").textContent = String(stats.totalAttempts);
      $("ui-kpi-avg").textContent = stats.avgPercent !== null ? `${stats.avgPercent}%` : "—";
      $("ui-kpi-best").textContent = stats.bestLabel !== null ? stats.bestLabel : "—";
      $("ui-kpi-answered").textContent = String(stats.totalAnswered);

      const tbody = $("ui-history-tbody");
      clearEl(tbody);

      if (attempts.length === 0) {
        hideEl($("ui-history-wrap"));
        showEl($("ui-history-empty"));
      } else {
        showEl($("ui-history-wrap"));
        hideEl($("ui-history-empty"));
        attempts.forEach((att) => {
          const tr = document.createElement("tr");

          const tdTime = document.createElement("td");
          tdTime.className = "hist-mono";
          tdTime.textContent = formatDateTime(att.timestamp);

          const tdScope = document.createElement("td");
          const scopeTitle = document.createElement("div");
          scopeTitle.className = "hist-scope-title";
          scopeTitle.textContent = att.scopeLabel || "Bài trắc nghiệm";
          const modeBadge = document.createElement("span");
          modeBadge.className = "hist-mode-badge";
          modeBadge.textContent = att.mode === "practice" ? "LUYỆN TẬP" : "THI THỬ";
          tdScope.appendChild(scopeTitle);
          tdScope.appendChild(modeBadge);

          const tdScore = document.createElement("td");
          tdScore.className = "hist-score";
          tdScore.textContent = `${att.correct} / ${att.total}`;

          const tdPct = document.createElement("td");
          tdPct.className = "hist-mono";
          tdPct.textContent = `${att.percent}%`;

          const tdDur = document.createElement("td");
          tdDur.className = "hist-mono";
          tdDur.textContent = formatDuration(att.durationSec);

          const tdView = document.createElement("td");
          tdView.className = "col-actions";
          const btnView = document.createElement("button");
          btnView.type = "button";
          btnView.className = "btn btn-outline btn-sm";
          btnView.textContent = "Chi tiết";
          btnView.addEventListener("click", () => openHistoryModal(att));
          tdView.appendChild(btnView);

          tr.appendChild(tdTime);
          tr.appendChild(tdScope);
          tr.appendChild(tdScore);
          tr.appendChild(tdPct);
          tr.appendChild(tdDur);
          tr.appendChild(tdView);
          tbody.appendChild(tr);
        });
      }

      showEl($("modal-user-info"));
    } catch (err) {
      setAdminAlert(`Lỗi tải thông tin tài khoản: ${err.message}`);
    }
  }

  function closeUserInfoModal() {
    hideEl($("modal-user-info"));
    clearEl($("user-info-profile"));
    clearEl($("ui-history-tbody"));
  }

  async function handleAdminExportAll() {
    try {
      const res = await callRpc("rpc_admin_export_all", { p_token: state.sessionToken });
      if (res && res.error === "UNAUTHORIZED") {
        handleUnauthorized();
        return;
      }
      if (!res || !res.ok) {
        setAdminAlert((res && res.error) || "Không thể xuất sao lưu.");
        return;
      }
      const payload = {
        app: "trac-nghiem-attt-admin",
        version: 2,
        exportedAt: new Date().toISOString(),
        accounts: res.accounts || {},
        history: res.history || {},
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
      const a = document.createElement("a");
      a.href = url;
      a.download = `quan-ly-attt-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setAdminAlert(`Đã xuất sao lưu ${Object.keys(payload.accounts).length} tài khoản và toàn bộ lịch sử từ Supabase.`);
    } catch (err) {
      setAdminAlert(`Lỗi xuất sao lưu: ${err.message}`);
    }
  }

  /* ==================== KEYBOARD SHORTCUTS ==================== */

  function handleKeyDown(e) {
    // Escape closes topmost open modal
    if (e.key === "Escape") {
      if (!$("modal-detail").classList.contains("hidden")) {
        closeHistoryModal();
        return;
      }
      if (!$("modal-user-info").classList.contains("hidden")) {
        closeUserInfoModal();
        return;
      }
      if (!$("modal-user-form").classList.contains("hidden")) {
        closeUserFormModal();
        return;
      }
      if (!$("modal-change-password").classList.contains("hidden")) {
        closeChangePasswordModal();
        return;
      }
    }

    // Quiz shortcuts only when quiz view is visible
    if ($("view-quiz").classList.contains("hidden") || !state.session || state.session.finished) {
      return;
    }

    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      return;
    }

    const key = e.key.toUpperCase();
    const keyMap = { A: 0, B: 1, C: 2, D: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
    if (Object.prototype.hasOwnProperty.call(keyMap, key)) {
      const optIdx = keyMap[key];
      const item = state.session.items[state.session.currentIndex];
      if (item && item.optionOrder[optIdx]) {
        e.preventDefault();
        handleSelectOption(item.optionOrder[optIdx]);
      }
      return;
    }

    if (e.key === "ArrowLeft") {
      if (state.session.currentIndex > 0) {
        e.preventDefault();
        state.session.currentIndex -= 1;
        renderCurrentQuestion();
        renderQuestionMap();
      }
      return;
    }

    if (e.key === "ArrowRight") {
      if (state.session.currentIndex < state.session.items.length - 1) {
        e.preventDefault();
        state.session.currentIndex += 1;
        renderCurrentQuestion();
        renderQuestionMap();
      }
      return;
    }

    if (e.key === "Enter") {
      const answered = state.session.answers[state.session.currentIndex] !== undefined;
      if (answered) {
        e.preventDefault();
        if (state.session.currentIndex < state.session.items.length - 1) {
          state.session.currentIndex += 1;
          renderCurrentQuestion();
          renderQuestionMap();
        } else {
          handleSubmitQuiz();
        }
      }
    }
  }

  /* ==================== INIT & EVENT BINDING ==================== */

  function bindEvents() {
    // Theme toggle
    $("btn-theme-toggle").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Header navigation
    $("btn-brand").addEventListener("click", () => {
      if (!state.currentUser) return;
      if (!$("view-quiz").classList.contains("hidden")) {
        handleExitQuiz();
      } else {
        renderSetupView();
        switchView("setup");
      }
    });

    $("nav-setup").addEventListener("click", () => {
      if (!state.currentUser) return;
      if (!$("view-quiz").classList.contains("hidden")) {
        handleExitQuiz();
      } else {
        renderSetupView();
        switchView("setup");
      }
    });

    $("nav-history").addEventListener("click", async () => {
      if (!state.currentUser) return;
      if (!$("view-quiz").classList.contains("hidden") && state.session && !state.session.finished) {
        const ok = window.confirm("Rời bài làm hiện tại để xem lịch sử? Tiến trình bài đang làm sẽ bị hủy.");
        if (!ok) return;
        stopTimer();
        state.session = null;
      }
      setHistAlert("");
      await refreshMyAttempts();
      renderHistoryView();
      switchView("history");
    });

    $("nav-admin").addEventListener("click", async () => {
      if (!state.currentUser || !isCurrentUserAdmin()) return;
      if (!$("view-quiz").classList.contains("hidden") && state.session && !state.session.finished) {
        const ok = window.confirm("Rời bài làm hiện tại để mở Quản lý mọi người? Tiến trình bài đang làm sẽ bị hủy.");
        if (!ok) return;
        stopTimer();
        state.session = null;
      }
      setAdminAlert("");
      await refreshAdminUsers();
      renderAdminView();
      switchView("admin");
    });

    $("btn-logout").addEventListener("click", handleLogout);

    // Auth (login only)
    $("form-login").addEventListener("submit", handleLogin);

    // Setup
    $("btn-setup-history").addEventListener("click", async () => {
      setHistAlert("");
      await refreshMyAttempts();
      renderHistoryView();
      switchView("history");
    });

    $("setup-scope").addEventListener("change", syncSetupCountButtons);

    document.querySelectorAll("#setup-count-group .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.selectedCount = btn.dataset.count;
        syncSetupCountButtons();
      });
    });

    document.querySelectorAll(".mode-option").forEach((label) => {
      label.addEventListener("click", () => {
        const mode = label.dataset.mode;
        state.selectedMode = mode;
        document.querySelectorAll(".mode-option").forEach((el) => {
          el.classList.toggle("active", el.dataset.mode === mode);
        });
        const radio = label.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
      });
    });

    $("form-setup").addEventListener("submit", handleSetupSubmit);

    // Quiz
    $("btn-quiz-retry").addEventListener("click", handleRetryCurrentSession);
    $("btn-quiz-submit").addEventListener("click", handleSubmitQuiz);
    $("btn-quiz-exit").addEventListener("click", handleExitQuiz);

    $("btn-prev-q").addEventListener("click", () => {
      if (!state.session || state.session.currentIndex === 0) return;
      state.session.currentIndex -= 1;
      renderCurrentQuestion();
      renderQuestionMap();
    });

    $("btn-next-q").addEventListener("click", () => {
      if (!state.session) return;
      if (state.session.currentIndex < state.session.items.length - 1) {
        state.session.currentIndex += 1;
        renderCurrentQuestion();
        renderQuestionMap();
      } else {
        handleSubmitQuiz();
      }
    });

    // Result
    $("btn-res-retry").addEventListener("click", handleRetryCurrentSession);
    $("btn-res-review-wrong").addEventListener("click", handleRetryWrongFromResult);
    $("btn-res-setup").addEventListener("click", () => {
      renderSetupView();
      switchView("setup");
    });
    $("btn-res-history").addEventListener("click", async () => {
      setHistAlert("");
      await refreshMyAttempts();
      renderHistoryView();
      switchView("history");
    });

    document.querySelectorAll("#res-filter-tabs .filter-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.resultFilter = btn.dataset.filter;
        document.querySelectorAll("#res-filter-tabs .filter-tab").forEach((el) => {
          el.classList.toggle("active", el.dataset.filter === state.resultFilter);
        });
        if (state.lastAttempt) {
          renderReviewCards($("res-review-list"), state.lastAttempt.items, state.resultFilter);
        }
      });
    });

    // History
    $("btn-hist-export").addEventListener("click", handleExportHistory);
    $("hist-import-input").addEventListener("change", handleImportHistory);
    $("btn-hist-clear").addEventListener("click", handleClearHistory);
    $("btn-hist-start").addEventListener("click", () => {
      renderSetupView();
      switchView("setup");
    });

    // Admin
    $("btn-admin-add").addEventListener("click", () => openUserFormModal("add", null));
    $("btn-admin-export").addEventListener("click", handleAdminExportAll);
    $("admin-search").addEventListener("input", renderAdminView);

    $("form-user-manage").addEventListener("submit", handleUserFormSubmit);
    $("btn-uf-close").addEventListener("click", closeUserFormModal);
    $("btn-uf-cancel").addEventListener("click", closeUserFormModal);
    $("modal-user-form").addEventListener("click", (e) => {
      if (e.target === $("modal-user-form")) closeUserFormModal();
    });

    $("btn-ui-close").addEventListener("click", closeUserInfoModal);
    $("modal-user-info").addEventListener("click", (e) => {
      if (e.target === $("modal-user-info")) closeUserInfoModal();
    });

    // Change password (all users)
    $("btn-change-password").addEventListener("click", openChangePasswordModal);
    $("btn-cp-close").addEventListener("click", closeChangePasswordModal);
    $("btn-cp-cancel").addEventListener("click", closeChangePasswordModal);
    $("form-change-password").addEventListener("submit", handleChangePasswordSubmit);
    $("modal-change-password").addEventListener("click", (e) => {
      if (e.target === $("modal-change-password")) closeChangePasswordModal();
    });

    // Modal
    $("btn-modal-close").addEventListener("click", closeHistoryModal);
    $("modal-detail").addEventListener("click", (e) => {
      if (e.target === $("modal-detail")) {
        closeHistoryModal();
      }
    });

    // Keyboard
    document.addEventListener("keydown", handleKeyDown);
  }

  async function init() {
    initTheme();
    bindEvents();

    const savedToken = loadSessionToken();
    if (!savedToken) {
      switchView("auth");
      return;
    }

    state.sessionToken = savedToken;
    try {
      const res = await callRpc("rpc_get_me", { p_token: savedToken });
      if (res && res.ok && res.user) {
        await enterAccount(res.user);
      } else {
        saveSessionToken(null);
        switchView("auth");
      }
    } catch (_err) {
      switchView("auth");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
