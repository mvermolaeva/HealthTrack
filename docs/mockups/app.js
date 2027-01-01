(() => {
  const TODAY = "2027-01-02";
  const YESTERDAY = "2027-01-01";
  const C = window.CATALOG;
  const $ = (id) => document.getElementById(id);

  const RULES = [
    "Новый день начинается в полночь по времени вашего телефона.",
    "Если вы забыли отметиться, это можно сделать до 12:00 следующего дня. После этого день без отметки будет считаться пропущенным.",
    "Один пропуск ничего не обнуляет. Всё, что вы уже сделали, сохранится.",
    "По правилам челленджа можно пропустить не больше двух дней подряд и не больше пяти дней за всё время. Эти правила придумали мы, чтобы помочь вам держать ритм.",
    "Если вы заболели или уехали, можно взять паузу. Она не считается пропуском. За один челлендж доступно три паузы.",
    "Если пропусков окажется больше, ваши отметки останутся на месте. Вы сможете начать заново или продолжить для себя.",
  ];

  const SCENES = [
    ["first", "Первый запуск"],
    ["today-empty", "Сегодня: челленджей пока нет"],
    ["today-none", "Сегодня: ничего не запланировано"],
    ["today-open", "Сегодня: есть неотмеченные привычки"],
    ["today-done", "Сегодня: всё выполнено"],
    ["today-yesterday", "Сегодня: можно отметить вчера"],
    ["today-soon", "Сегодня: челлендж начнётся завтра"],
    ["catalog", "Каталог"],
    ["catalog-active", "Каталог: челлендж уже идёт"],
    ["search", "Поиск: есть результаты"],
    ["search-empty", "Поиск: ничего не найдено"],
    ["habit", "Описание привычки"],
    ["custom-new", "Своя привычка: создание"],
    ["custom-error", "Своя привычка: нет названия"],
    ["custom-edit", "Своя привычка: изменение во время челленджа"],
    ["custom-archive", "Своя привычка: архив"],
    ["start", "Запуск челленджа"],
    ["start-water", "Запуск: литры и стаканы"],
    ["start-water-warn", "Запуск: большой объём воды"],
    ["start-days-wrong", "Запуск: неверное число дней"],
    ["start-few", "Запуск: мало запланированных дней"],
    ["challenge", "Челлендж без пропусков"],
    ["challenge-miss", "Челлендж: один пропуск"],
    ["challenge-limit", "Челлендж: близко к лимиту"],
    ["challenge-broken", "Правила нарушены"],
    ["challenge-self", "Продолжить для себя"],
    ["day", "День: ещё не отмечено"],
    ["day-done", "День: выполнено"],
    ["day-pause", "День: пауза"],
    ["day-miss", "День: пропущен"],
    ["day-free", "День: свободный"],
    ["day-future", "День: ещё не наступил"],
    ["day-low", "День: меньше цели"],
    ["day-nopause", "День: паузы закончились"],
    ["day-closed", "День закрыт для отметок"],
    ["result-pass", "Итог: челлендж пройден"],
    ["result-stop", "Итог: остановлен"],
    ["rules", "Правила челленджа"],
    ["history", "История с записями"],
    ["history-empty", "История пустая"],
    ["diary", "Дневник"],
    ["diary-empty", "Пустой дневник"],
    ["diary-one", "Дневник по одной привычке"],
    ["note-delete", "Удаление заметки"],
    ["backup", "Сохранение истории"],
    ["backup-empty", "Нечего сохранять"],
    ["backup-fail", "Не удалось сохранить"],
    ["import-check", "Проверка файла"],
    ["import-ready", "Что будет загружено"],
    ["import-skip", "Часть записей уже есть"],
    ["import-error", "Ошибка в файле"],
    ["import-ok", "История восстановлена"],
    ["six", "Вопрос через полгода"],
    ["six-praise", "Привычка сохранилась"],
    ["six-keep", "Привычка всё ещё важна?"],
    ["six-again", "Предложение нового срока"],
    ["six-100", "Повтор на 100 дней"],
    ["six-no", "Отказ отвечать"],
    ["remind-off", "Напоминание выключено"],
    ["remind-on", "Напоминание включено"],
    ["remind-deny", "Уведомления запрещены"],
    ["widget-none", "Виджет: нет челленджей"],
    ["widget-none-today", "Виджет: на сегодня ничего"],
    ["widget-one", "Виджет: одна привычка"],
    ["widget-many", "Виджет: несколько привычек"],
    ["widget-done", "Виджет: всё выполнено"],
    ["about", "О приложении"],
  ];

  const state = blank();

  function blank() {
    return {
      onboarded: false,
      onboardStep: 0,
      tab: "today",
      view: null,
      params: {},
      stack: [],
      toast: "",
      sheet: null,
      catalogSeen: false,
      custom: [],
      archived: [],
      challenges: [],
      history: [],
      notes: [],
      search: "",
      diaryHabit: "all",
      notify: "off",
      six: null,
      sixStep: "ask",
      importPhase: "",
      backupPhase: "",
      widget: "",
      shade: false,
      start: null,
      customForm: null,
      scene: "first",
    };
  }

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function themeName(id) { return (C.themes.find((t) => t.id === id) || {}).name || "Мои привычки"; }
  function allHabits() { return C.habits.concat(state.custom); }
  function habitById(id) { return allHabits().find((h) => h.id === id); }
  function norm(s) { return String(s || "").toLowerCase().replace(/ё/g, "е"); }
  function fmtDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const months = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
    return `${d} ${months[m - 1]} ${y}`;
  }
  function addDays(iso, n) {
    const dt = new Date(iso + "T12:00:00");
    dt.setDate(dt.getDate() + n);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  function weekday(iso) { return new Date(iso + "T12:00:00").getDay(); }
  function daysBetween(a, b) {
    return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
  }
  function glasses(liters) {
    const n = Math.round(liters / 0.2);
    const shown = String(liters).replace(".", ",");
    return `${shown} л — это ${n} стаканов по 200 мл`;
  }
  function recText(n) {
    return `Мы рекомендуем ${n} дней, но вы можете выбрать любой срок. Это подсказка: у каждого привычка закрепляется в своём темпе.`;
  }
  function daysWord(n) {
    if (n === 1) return "один день недели";
    if (n >= 2 && n <= 4) return `${n} дня недели`;
    return `${n} дней недели`;
  }
  function activeChallenge(habitId) {
    return state.challenges.find((c) => c.habitId === habitId && ["soon", "going", "broken", "self"].includes(c.status));
  }
  function challengeById(id) {
    return state.challenges.find((c) => c.id === id) || state.history.find((c) => c.id === id);
  }
  function planned(ch, iso) {
    if (iso < ch.start || iso > ch.end) return false;
    if (ch.schedule === "daily") return true;
    return (ch.weekdays || []).includes(weekday(iso));
  }
  function dayState(ch, iso) {
    if (iso > TODAY) return "future";
    if (!planned(ch, iso)) return iso >= ch.start && iso <= ch.end ? "free" : "future";
    const rec = ch.days[iso] || {};
    if (rec.mark === "done") return "done";
    if (rec.mark === "pause") return "pause";
    if (iso < YESTERDAY) return rec.mark === "done" || rec.mark === "pause" ? rec.mark : "miss";
    if (iso === YESTERDAY) return rec.closed ? (rec.mark === "done" || rec.mark === "pause" ? rec.mark : "miss") : (rec.mark || "open");
    return rec.mark || "open";
  }
  function misses(ch) {
    let total = 0, streak = 0, maxStreak = 0;
    for (let d = ch.start; d <= ch.end && d <= YESTERDAY; d = addDays(d, 1)) {
      if (!planned(ch, d)) continue;
      const st = dayState(ch, d);
      if (st === "miss") { total += 1; streak += 1; maxStreak = Math.max(maxStreak, streak); }
      else if (st === "done" || st === "pause") streak = 0;
    }
    return { total, streak, maxStreak };
  }
  function pausesUsed(ch) {
    return Object.values(ch.days).filter((d) => d.mark === "pause").length;
  }
  function doneCount(ch) {
    return Object.entries(ch.days).filter(([iso, d]) => d.mark === "done" && planned(ch, iso)).length;
  }
  function plannedCount(ch) {
    let n = 0;
    for (let d = ch.start; d <= ch.end; d = addDays(d, 1)) if (planned(ch, d)) n += 1;
    return n;
  }
  function toast(text) {
    state.toast = text;
    render();
    setTimeout(() => { if (state.toast === text) { state.toast = ""; render(); } }, 2200);
  }
  function go(view, params = {}) {
    state.stack.push({ tab: state.tab, view: state.view, params: state.params });
    state.view = view;
    state.params = params;
    state.sheet = null;
    render();
  }
  function back() {
    const prev = state.stack.pop();
    if (!prev) { state.view = null; state.params = {}; }
    else { state.tab = prev.tab; state.view = prev.view; state.params = prev.params || {}; }
    state.sheet = null;
    render();
  }
  function setTab(tab) {
    state.tab = tab;
    state.view = null;
    state.params = {};
    state.stack = [];
    state.sheet = null;
    render();
  }

  function sampleCustom() {
    return {
      id: "mine-stretch",
      custom: true,
      theme: "mine",
      name: "Растяжка вечером",
      description: "Чтобы спина меньше уставала после рабочего дня.",
      difficulty: null,
      recommended: null,
      schedule: "daily",
      daysNeeded: 0,
      volume: { unit: "минуты", unitShort: "мин", def: 10, min: 1, max: 60, step: 1 },
      keywords: ["растяжка"],
      do: "Растяжка вечером",
      why: "Чтобы спина меньше уставала после рабочего дня.",
      caution: "Если привычка связана со здоровьем, питанием или лекарствами, посоветуйтесь с врачом.",
    };
  }

  function makeChallenge(opts) {
    const start = opts.start || TODAY;
    const duration = opts.duration || 70;
    const end = addDays(start, duration - 1);
    const days = {};
    (opts.marks || []).forEach((m) => { days[m.iso] = { mark: m.mark, actual: m.actual, closed: m.closed }; });
    return {
      id: opts.id,
      habitId: opts.habitId,
      duration,
      start,
      end,
      schedule: opts.schedule || "daily",
      weekdays: opts.weekdays || [],
      volume: opts.volume,
      reminder: !!opts.reminder,
      reminderTime: opts.reminderTime || "08:00",
      status: opts.status || (start > TODAY ? "soon" : "going"),
      days,
    };
  }

  function fillNotes() {
    state.notes = [
      { id: "n1", iso: "2026-12-30", habitId: "walk", challengeId: "c-walk", text: "Прошлась после работы, без спешки. Воздух был холодный, но идти было легко." },
      { id: "n2", iso: "2026-12-28", habitId: "reading", challengeId: "c-read", text: "Дочитала главу и записала одну мысль, которую не хотелось потерять." },
    ];
  }

  function loadScene(id) {
    Object.assign(state, blank());
    state.scene = id;
    state.onboarded = id !== "first";
    const walk = () => makeChallenge({
      id: "c-walk", habitId: "walk", duration: 70, start: "2026-12-20",
      volume: 15, marks: [
        { iso: "2026-12-20", mark: "done" }, { iso: "2026-12-21", mark: "done" },
        { iso: "2026-12-22", mark: "done" }, { iso: "2026-12-23", mark: "done" },
        { iso: "2026-12-24", mark: "pause" }, { iso: "2026-12-25", mark: "done" },
        { iso: "2026-12-26", mark: "done" }, { iso: "2026-12-27", mark: "done" },
        { iso: "2026-12-28", mark: "done" }, { iso: "2026-12-29", mark: "done" },
        { iso: "2026-12-30", mark: "done" }, { iso: "2026-12-31", mark: "done" },
        { iso: "2027-01-01", mark: "done", closed: true },
      ],
    });
    const read = (todayMark) => makeChallenge({
      id: "c-read", habitId: "reading", duration: 30, start: "2026-12-20",
      volume: 5, marks: [
        { iso: "2026-12-28", mark: "done" }, { iso: "2026-12-29", mark: "done" },
        { iso: "2026-12-30", mark: "done" }, { iso: "2026-12-31", mark: "done" },
        { iso: "2027-01-01", mark: "done", closed: true },
        ...(todayMark ? [{ iso: TODAY, mark: todayMark }] : []),
      ],
    });

    if (id === "first") { render(); return; }
    if (id === "today-empty") { state.tab = "today"; render(); return; }
    if (id === "today-none") {
      state.challenges = [makeChallenge({
        id: "c-str", habitId: "strength", duration: 100, start: "2026-12-20",
        schedule: "weekly", weekdays: [2, 5], volume: 20,
        marks: [{ iso: "2026-12-22", mark: "done" }, { iso: "2026-12-25", mark: "done" }, { iso: "2026-12-29", mark: "done" }, { iso: "2027-01-01", mark: "done", closed: true }],
      })];
      render(); return;
    }
    if (id === "today-open" || id === "catalog" || id === "catalog-active" || id === "habit" || id === "challenge" || id === "day" || id === "remind-off" || id === "about" || id === "rules") {
      state.challenges = [walk(), read()];
      fillNotes();
    }
    if (id === "today-open") {
      state.six = { habitId: "walk", duration: 70 };
      state.sixStep = "ask";
    }
    if (id === "today-done") {
      const w = walk(); w.days[TODAY] = { mark: "done", actual: 15 };
      const r = read("done");
      state.challenges = [w, r];
    }
    if (id === "today-yesterday") {
      const w = walk(); delete w.days[YESTERDAY];
      state.challenges = [w, read()];
    }
    if (id === "today-soon") {
      state.challenges = [makeChallenge({ id: "c-teeth", habitId: "teeth", duration: 30, start: "2027-01-03", status: "soon" })];
    }
    if (id === "search") { state.tab = "catalog"; state.view = "search"; state.search = "книга"; }
    if (id === "search-empty") { state.tab = "catalog"; state.view = "search"; state.search = "йога"; }
    if (id === "habit") { state.view = "habit"; state.params = { id: "exercise" }; }
    if (id === "catalog") { state.tab = "catalog"; }
    if (id === "catalog-active") { state.tab = "catalog"; state.view = "theme"; state.params = { id: "health" }; state.catalogSeen = true; }
    if (id === "custom-new") { state.view = "custom"; state.customForm = emptyCustom(); }
    if (id === "custom-error") { state.view = "custom"; state.customForm = { ...emptyCustom(), tried: true }; }
    if (id === "custom-edit") {
      state.custom = [sampleCustom()];
      state.challenges = [makeChallenge({ id: "c-mine", habitId: "mine-stretch", duration: 30, start: "2026-12-28", volume: 10 })];
      state.view = "custom";
      state.customForm = { ...sampleCustom(), editing: true, volumeOn: true, unit: "минуты", goal: 10 };
    }
    if (id === "custom-archive") {
      state.custom = [sampleCustom()];
      state.view = "habit";
      state.params = { id: "mine-stretch" };
      state.sheet = { type: "archive" };
    }
    if (id.startsWith("start")) {
      const habitId = id === "start-water" || id === "start-water-warn" ? "water-day" : id === "start-days-wrong" ? "strength" : id === "start-few" ? "mine-week" : "walk";
      if (id === "start-few") {
        state.custom = [{
          id: "mine-week", custom: true, theme: "mine", name: "Позвонить маме",
          description: "", schedule: "weekly", daysNeeded: 1, volume: null, recommended: null,
          do: "Позвонить маме", why: "", caution: "Если привычка связана со здоровьем, питанием или лекарствами, посоветуйтесь с врачом.",
        }];
      }
      state.view = "start";
      state.params = { id: habitId };
      state.start = startDraft(habitById(habitId));
      if (id === "start-water-warn") state.start.volume = 3;
      if (id === "start-days-wrong") state.start.weekdays = [2];
      if (id === "start-few") { state.start.weekdays = [0]; state.start.duration = 30; }
    }
    if (id === "challenge") { state.view = "challenge"; state.params = { id: "c-walk" }; }
    if (id === "challenge-miss") {
      const w = walk(); w.days["2026-12-31"] = { mark: "miss", closed: true };
      state.challenges = [w];
      state.view = "challenge"; state.params = { id: "c-walk" };
    }
    if (id === "challenge-limit") {
      const w = walk();
      ["2026-12-22", "2026-12-26", "2026-12-28", "2026-12-30", "2027-01-01"].forEach((iso) => { w.days[iso] = { mark: "miss", closed: true }; });
      state.challenges = [w];
      state.view = "challenge"; state.params = { id: "c-walk" };
    }
    if (id === "challenge-broken" || id === "challenge-self") {
      const w = walk();
      ["2026-12-29", "2026-12-30", "2026-12-31"].forEach((iso) => { w.days[iso] = { mark: "miss", closed: true }; });
      w.status = id === "challenge-self" ? "self" : "broken";
      state.challenges = [w];
      state.view = "challenge"; state.params = { id: "c-walk" };
    }
    if (id === "day") { state.challenges = [walk(), read()]; state.view = "day"; state.params = { id: "c-walk", iso: TODAY }; }
    if (id === "day-done") {
      const w = walk(); w.days[TODAY] = { mark: "done", actual: 15 };
      state.challenges = [w]; state.view = "day"; state.params = { id: "c-walk", iso: TODAY };
    }
    if (id === "day-pause") {
      const w = walk(); w.days[TODAY] = { mark: "pause" };
      state.challenges = [w]; state.view = "day"; state.params = { id: "c-walk", iso: TODAY };
    }
    if (id === "day-miss") {
      const w = walk(); w.days["2026-12-31"] = { mark: "miss", closed: true };
      state.challenges = [w]; state.view = "day"; state.params = { id: "c-walk", iso: "2026-12-31" };
    }
    if (id === "day-free" || id === "day-future") {
      state.challenges = [makeChallenge({
        id: "c-str", habitId: "strength", duration: 100, start: "2026-12-20",
        schedule: "weekly", weekdays: [2, 5], volume: 20,
      })];
      state.view = "day";
      state.params = { id: "c-str", iso: id === "day-free" ? TODAY : "2027-01-05" };
    }
    if (id === "day-low") {
      const w = walk(); w.days[TODAY] = { mark: "", actual: 10 };
      state.challenges = [w]; state.view = "day"; state.params = { id: "c-walk", iso: TODAY, actual: 10 };
    }
    if (id === "day-nopause") {
      const w = walk();
      w.days["2026-12-21"] = { mark: "pause" };
      w.days["2026-12-23"] = { mark: "pause" };
      w.days["2026-12-27"] = { mark: "pause" };
      state.challenges = [w]; state.view = "day"; state.params = { id: "c-walk", iso: TODAY };
    }
    if (id === "day-closed") {
      const w = walk(); w.days["2026-12-30"] = { mark: "done", actual: 15, closed: true };
      state.challenges = [w]; state.view = "day"; state.params = { id: "c-walk", iso: "2026-12-30" };
    }
    if (id === "result-pass" || id === "result-stop") {
      const marks = [];
      if (id === "result-pass") {
        for (let i = 0; i < 30; i++) {
          const iso = addDays("2026-11-01", i);
          if (i !== 4 && i !== 11 && i !== 19) marks.push({ iso, mark: "done", actual: 5 });
        }
      }
      const ch = makeChallenge({
        id: "c-old", habitId: "reading", duration: 30, start: "2026-11-01", volume: 5,
        status: id === "result-pass" ? "passed" : "stopped",
        marks,
      });
      state.history = [ch];
      state.view = "result"; state.params = { id: "c-old" };
    }
    if (id === "rules") { state.view = "rules"; state.params = { weekly: false }; }
    if (id === "history") {
      state.history = [
        makeChallenge({ id: "h1", habitId: "reading", duration: 30, start: "2026-10-01", status: "passed", volume: 5 }),
        makeChallenge({ id: "h2", habitId: "clean", duration: 30, start: "2026-09-01", status: "stopped", volume: 10 }),
        makeChallenge({ id: "h3", habitId: "walk", duration: 70, start: "2026-07-01", status: "broken", volume: 15 }),
      ];
      state.tab = "more"; state.view = "history";
    }
    if (id === "history-empty") { state.tab = "more"; state.view = "history"; }
    if (id === "diary" || id === "diary-one" || id === "note-delete") {
      state.challenges = [walk(), read()];
      fillNotes();
      state.tab = "diary";
      if (id === "diary-one") state.diaryHabit = "walk";
      if (id === "note-delete") { state.view = "note"; state.params = { id: "n1" }; state.sheet = { type: "delete-note" }; }
    }
    if (id === "diary-empty") { state.tab = "diary"; }
    if (id === "backup") { state.challenges = [walk()]; fillNotes(); state.tab = "more"; state.view = "backup"; state.backupPhase = "warn"; }
    if (id === "backup-empty") { state.tab = "more"; state.view = "backup"; state.backupPhase = "empty"; }
    if (id === "backup-fail") { state.tab = "more"; state.view = "backup"; state.backupPhase = "fail"; }
    if (id.startsWith("import")) {
      state.tab = "more"; state.view = "backup";
      state.importPhase = id.replace("import-", "");
    }
    if (id.startsWith("six")) {
      state.history = [makeChallenge({ id: "h-walk", habitId: "walk", duration: id === "six-100" ? 100 : 70, start: "2026-06-01", status: "passed", volume: 15 })];
      state.six = { habitId: "walk", duration: id === "six-100" ? 100 : 70 };
      state.view = "six";
      state.sixStep = { six: "ask", "six-praise": "praise", "six-keep": "keep", "six-again": "again", "six-100": "again", "six-no": "decline" }[id];
    }
    if (id === "remind-off" || id === "remind-on" || id === "remind-deny") {
      const w = walk();
      w.reminder = id === "remind-on";
      state.challenges = [w];
      state.notify = id === "remind-deny" ? "denied" : id === "remind-on" ? "on" : "off";
      state.view = "remind"; state.params = { id: "c-walk" };
    }
    if (id.startsWith("widget")) {
      state.widget = id;
      if (id === "widget-one" || id === "widget-many" || id === "widget-done") {
        const w = walk();
        if (id === "widget-done") w.days[TODAY] = { mark: "done" };
        state.challenges = id === "widget-one" ? [w] : [w, read(id === "widget-done" ? "done" : "")];
      }
      if (id === "widget-none-today") {
        state.challenges = [makeChallenge({ id: "c-str", habitId: "strength", duration: 100, start: "2026-12-20", schedule: "weekly", weekdays: [2, 5], volume: 20 })];
      }
    }
    if (id === "about") { state.tab = "more"; state.view = "about"; }
    render();
  }

  function emptyCustom() {
    return { name: "", description: "", theme: "", freq: "daily", daysNeeded: 1, volumeOn: false, unit: "минуты", customUnit: "", goal: 10, tried: false };
  }
  function startDraft(h) {
    return {
      duration: h.custom ? 30 : h.recommended,
      volume: h.volume ? h.volume.def : null,
      weekdays: h.defaultDays ? h.defaultDays.slice() : [],
      startWhen: "today",
      reminder: false,
      reminderTime: "08:00",
      showRules: false,
    };
  }

  function searchHabits(q) {
    const nq = norm(q);
    if (!nq) return [];
    return allHabits().filter((h) => {
      if (state.archived.includes(h.id)) return false;
      const blob = [h.name, h.do, h.why, h.caution, themeName(h.theme), (h.keywords || []).join(" ")].join(" ");
      return norm(blob).includes(nq);
    });
  }

  function todayItems() {
    return state.challenges.filter((c) => ["going", "broken", "self", "soon"].includes(c.status));
  }

  function renderOnboard() {
    if (state.onboardStep === 0) {
      return `
        <div class="content">
          <div class="hero">
            <h3>Полезные привычки</h3>
            <p>Выберите привычку из каталога или создайте свою, запустите челлендж и отмечайте выполненные дни. Приложение не ставит диагнозы и не обещает, что привычка закрепится к концу срока.</p>
          </div>
          <div class="card"><p class="lead">Все отметки и заметки хранятся только на этом телефоне. Интернет для работы не нужен.</p></div>
          <button class="btn primary" data-act="onboard-next">Продолжить</button>
        </div>`;
    }
    if (state.onboardStep === 1) {
      return `
        <div class="content">
          <div class="banner warn">${C.warning}</div>
          <button class="btn primary" data-act="onboard-next">Понятно, продолжить</button>
        </div>`;
    }
    return `
      <div class="content">
        <div class="card">
          <h3>Можно восстановить историю</h3>
          <p class="lead">Если вы уже сохраняли таблицу из этого приложения, загрузите её сейчас. Если удалить приложение, отметки и заметки пропадут, поэтому историю лучше заранее сохранять в файл.</p>
        </div>
        <button class="btn primary" data-act="onboard-restore">Восстановить историю из файла</button>
        <button class="btn secondary" data-act="onboard-done">Начать без восстановления</button>
      </div>`;
  }

  function renderToday() {
    const items = todayItems();
    const six = state.six && state.sixStep === "ask";
    if (!items.length && !six) {
      return `<div class="content"><div class="empty"><h3>Челленджей пока нет</h3><p class="muted">Выберите привычку в каталоге или создайте свою, затем запустите челлендж.</p></div>
        <button class="btn primary" data-act="tab" data-tab="catalog">Открыть каталог</button></div>`;
    }
    const plannedToday = items.filter((c) => c.status !== "soon" && planned(c, TODAY));
    const unmarked = plannedToday.filter((c) => dayState(c, TODAY) === "open");
    const yesterdayOpen = items.filter((c) => planned(c, YESTERDAY) && dayState(c, YESTERDAY) === "open");
    let html = `<div class="content">`;
    if (six) {
      html += `<button class="card" data-act="open-six" style="width:100%;text-align:left;font:inherit;cursor:pointer">
        <div class="chip sage">Вопрос через полгода</div>
        <h3 style="margin-top:8px">Прогулка ежедневно</h3>
        <p class="small muted">Получается ли у вас сохранить эту привычку?</p></button>`;
    }
    if (yesterdayOpen.length) html += `<div class="banner info">Вы ещё можете отметить вчерашний день до 12:00.</div>`;
    if (items.some((c) => c.status === "soon")) html += `<div class="banner info">Челлендж начнётся завтра. Сегодня отмечать ещё нечего.</div>`;
    if (plannedToday.length && !unmarked.length) html += `<div class="banner info">На сегодня все запланированные привычки отмечены.</div>`;
    if (items.length && !plannedToday.length && !items.every((c) => c.status === "soon")) {
      html += `<div class="empty"><h3>На сегодня ничего не запланировано</h3><p class="muted">Свободный день не отмечается и не считается пропуском.</p></div>`;
    }
    yesterdayOpen.forEach((c) => {
      const h = habitById(c.habitId);
      html += habitRow(c, h, YESTERDAY, "Вчерашний день ещё открыт");
    });
    plannedToday.forEach((c) => {
      const h = habitById(c.habitId);
      html += habitRow(c, h, TODAY, statusLabel(dayState(c, TODAY)));
    });
    items.filter((c) => c.status === "soon").forEach((c) => {
      const h = habitById(c.habitId);
      html += `<button class="habit" data-act="open-challenge" data-id="${c.id}"><div class="mark">→</div><div><strong>${h.name}</strong><p class="small muted">Скоро начнётся · ${fmtDate(c.start)}</p></div></button>`;
    });
    html += `</div>`;
    return html;
  }

  function statusLabel(st) {
    return { open: "Ещё не отмечено", done: "Выполнено", pause: "Пауза", miss: "Пропущено", free: "Свободный день", future: "Ещё не наступил" }[st] || st;
  }
  function habitRow(c, h, iso, sub) {
    return `<button class="habit" data-act="open-day" data-id="${c.id}" data-iso="${iso}"><div class="mark">${dayState(c, iso) === "done" ? "✓" : "·"}</div><div><strong>${h.name}</strong><p class="small muted">${sub}${c.volume ? " · цель " + c.volume + " " + ((h.volume && h.volume.unitShort) || "") : ""}</p></div></button>`;
  }

  function renderCatalog() {
    let html = `<div class="content">`;
    if (!state.catalogSeen) html += `<div class="banner warn">${C.warning}</div><button class="btn secondary" data-act="catalog-seen">Понятно</button>`;
    html += `<button class="search" data-act="open-search" style="text-align:left;color:var(--muted)">Найти привычку</button>`;
    html += `<div class="theme-grid">`;
    C.themes.forEach((t) => {
      const count = t.id === "mine" ? state.custom.filter((h) => !state.archived.includes(h.id)).length : C.habits.filter((h) => h.theme === t.id).length;
      html += `<button class="theme-tile" data-act="open-theme" data-id="${t.id}"><strong>${t.name}</strong><span class="small muted">${count} ${count === 1 ? "привычка" : "привычек"}</span></button>`;
    });
    html += `</div><button class="btn secondary" data-act="new-custom">Создать свою привычку</button></div>`;
    return html;
  }

  function renderTheme() {
    const id = state.params.id;
    const list = id === "mine" ? state.custom.filter((h) => !state.archived.includes(h.id)) : C.habits.filter((h) => h.theme === id);
    let html = `<div class="content">`;
    if (id === "mine" && !list.length) {
      html += `<div class="empty"><h3>Своих привычек пока нет</h3><p class="muted">Создайте привычку, если нужного действия нет в каталоге.</p></div>
        <button class="btn primary" data-act="new-custom">Создать свою привычку</button>`;
    }
    list.forEach((h) => {
      const active = activeChallenge(h.id);
      html += `<button class="habit" data-act="open-habit" data-id="${h.id}"><div class="mark">${h.name[0]}</div><div><strong>${h.name}</strong><p class="small muted">${themeName(h.theme)}${h.difficulty ? " · " + h.difficulty : ""}${active ? " · челлендж уже идёт" : ""}</p></div></button>`;
    });
    html += `</div>`;
    return html;
  }

  function renderSearch() {
    const q = state.search;
    const found = searchHabits(q);
    let html = `<div class="content"><input class="search" id="search-input" value="${escapeAttr(q)}" placeholder="Название, тема или слово из описания" />`;
    if (q && !found.length) {
      html += `<div class="banner warn">Мы не нашли такую привычку. Попробуйте другое слово или создайте свою.</div>
        <button class="btn primary" data-act="new-custom-from-search">Создать свою привычку</button>`;
    }
    found.forEach((h) => {
      html += `<button class="habit" data-act="open-habit" data-id="${h.id}"><div class="mark">${h.name[0]}</div><div><strong>${h.name}</strong><p class="small muted">${themeName(h.theme)}</p></div></button>`;
    });
    html += `</div>`;
    return html;
  }

  function renderHabit() {
    const h = habitById(state.params.id);
    const active = activeChallenge(h.id);
    let html = `<div class="content">
      <div class="row wrap" style="margin-bottom:10px">
        <span class="chip">${themeName(h.theme)}</span>
        ${h.difficulty ? `<span class="chip">${h.difficulty} сложность</span>` : `<span class="chip">Своя привычка</span>`}
        ${h.recommended ? `<span class="chip sage">Рекомендуем ${h.recommended} дней</span>` : ""}
      </div>
      <div class="card"><h4>Что делать</h4><p class="lead">${h.do}</p></div>
      ${h.why ? `<div class="card"><h4>Зачем это нужно</h4><p class="lead">${h.why}</p></div>` : ""}
      <div class="card"><h4>Что важно знать</h4><p class="lead">${h.caution}</p></div>
      <div class="card"><p class="small muted">${h.schedule === "daily" ? "Каждый день" : `Нужно выбрать ${daysWord(h.daysNeeded)}`}${h.volume ? ` · объём: ${h.volume.unit}` : " · объём не выбирается"}</p></div>`;
    if (active) html += `<button class="btn primary" data-act="open-challenge" data-id="${active.id}">Открыть текущий челлендж</button>`;
    else html += `<button class="btn primary" data-act="open-start" data-id="${h.id}">Запустить челлендж</button>`;
    if (h.custom) {
      html += `<button class="btn secondary" data-act="edit-custom" data-id="${h.id}">Изменить привычку</button>`;
      if (!active) html += `<button class="btn danger" data-act="ask-archive" data-id="${h.id}">Убрать в архив</button>`;
    }
    html += `</div>`;
    return html;
  }

  function renderCustom() {
    const f = state.customForm || emptyCustom();
    const nameErr = f.tried && !f.name.trim();
    return `<div class="content">
      ${f.editing && activeChallenge(f.id) ? `<div class="banner info">Новые частота и объём начнут действовать со следующего челленджа. Название и описание изменятся сразу.</div>` : ""}
      <div class="banner info">Если привычка связана со здоровьем, питанием или лекарствами, посоветуйтесь с врачом.</div>
      <div class="field"><label>Название</label><input id="c-name" maxlength="60" value="${escapeAttr(f.name)}" />${nameErr ? `<div class="error">Напишите название привычки.</div>` : ""}<div class="small muted">До 60 символов</div></div>
      <div class="field"><label>Описание, если хотите</label><textarea id="c-desc" maxlength="300">${escapeHtml(f.description)}</textarea></div>
      <div class="field"><label>Тема</label><select id="c-theme"><option value="">Мои привычки</option>${C.themes.filter((t) => t.id !== "mine").map((t) => `<option value="${t.id}" ${f.theme === t.id ? "selected" : ""}>${t.name}</option>`).join("")}</select></div>
      <div class="field"><label>Частота</label>
        <select id="c-freq">
          <option value="daily" ${f.freq === "daily" ? "selected" : ""}>Каждый день</option>
          ${[1,2,3,4,5,6].map((n) => `<option value="${n}" ${String(f.daysNeeded) === String(n) && f.freq !== "daily" ? "selected" : ""}>${n} ${n === 1 ? "раз" : "раза"} в неделю</option>`).join("")}
        </select>
      </div>
      <div class="field"><label>Объём</label>
        <div class="choice">
          <button type="button" data-act="vol-off" class="${!f.volumeOn ? "on" : ""}">Без объёма</button>
          <button type="button" data-act="vol-on" class="${f.volumeOn ? "on" : ""}">С объёмом</button>
        </div>
      </div>
      ${f.volumeOn ? `<div class="field"><label>Единица</label><select id="c-unit">${C.units.map((u) => `<option ${f.unit === u ? "selected" : ""}>${u}</option>`).join("")}<option ${f.unit === "своя" ? "selected" : ""}>своя</option></select></div>
        ${f.unit === "своя" ? `<div class="field"><label>Своя единица</label><input id="c-custom-unit" value="${escapeAttr(f.customUnit)}" /></div>` : ""}
        <div class="field"><label>Цель на день</label><input id="c-goal" type="number" min="1" value="${f.goal}" /></div>` : ""}
      <button class="btn primary" data-act="save-custom">${f.editing ? "Сохранить изменения" : "Сохранить привычку"}</button>
    </div>`;
  }

  function renderStart() {
    const h = habitById(state.params.id);
    const s = state.start || startDraft(h);
    const few = plannedPreview(h, s) <= 5 && plannedPreview(h, s) > 0;
    let html = `<div class="content">
      <p class="lead">${h.name}</p>
      <div class="field"><label>Срок челленджа</label>
        <div class="choice">${[30,70,100].map((n) => `<button data-act="set-duration" data-n="${n}" class="${s.duration === n ? "on" : ""}">${n} дней${(!h.custom && h.recommended === n) ? "<br><span class='small'>Рекомендуем</span>" : ""}</button>`).join("")}</div>
        ${h.custom ? `<p class="small muted">Для своей привычки заранее выбран срок 30 дней. Можно выбрать любой из трёх.</p>` : `<p class="small muted">${recText(h.recommended)}</p>`}
      </div>`;
    if (h.volume) {
      html += `<div class="field"><label>Объём</label>
        <div class="stepper"><button data-act="vol-minus">−</button><strong>${formatVol(s.volume)} ${h.volume.unitShort}</strong><button data-act="vol-plus">+</button></div>
        <p class="small muted">Выберите объём, с которым вам будет комфортно начать. Это ваша личная цель.</p>
        ${h.volume.glasses ? `<p class="small">${glasses(s.volume)}</p>` : ""}
        ${h.volume.warnFrom && s.volume >= h.volume.warnFrom ? `<div class="banner warn">Это большой объём. Если вы не уверены, что он вам подходит, обсудите его с врачом.</div>` : ""}
      </div>`;
    }
    if (h.schedule === "weekly") {
      html += `<div class="field"><label>Дни недели</label><p class="small muted">Выберите ${daysWord(h.daysNeeded)}, ${h.daysNeeded === 1 ? "в который" : "в которые"} вам удобно заниматься.</p>
        <div class="days">${C.weekdays.map((d) => `<button data-act="toggle-day" data-n="${d.id}" class="${s.weekdays.includes(d.id) ? "on" : ""}">${d.short}</button>`).join("")}</div>
        ${s.weekdays.length !== h.daysNeeded ? `<div class="error">Нужно выбрать ровно ${daysWord(h.daysNeeded)}.</div>` : ""}
      </div>`;
    }
    html += `<div class="field"><label>Когда начать</label>
      <div class="choice">
        <button data-act="start-today" class="${s.startWhen === "today" ? "on" : ""}">Сегодня</button>
        <button data-act="start-tomorrow" class="${s.startWhen === "tomorrow" ? "on" : ""}">Завтра</button>
      </div>
      <p class="small muted">Дата в прошлом недоступна. Вариант «завтра» нужен, например, если утреннюю привычку добавляют вечером.</p>
    </div>
    <div class="field"><label>Напоминание</label>
      <div class="choice">
        <button data-act="rem-off" class="${!s.reminder ? "on" : ""}">Выключено</button>
        <button data-act="rem-on" class="${s.reminder ? "on" : ""}">Включено</button>
      </div>
      ${s.reminder ? `<input id="rem-time" type="time" value="${s.reminderTime}" />` : ""}
    </div>`;
    if (few) html += `<div class="banner info">В этом челлендже мало запланированных дней, поэтому действует только одно ограничение: можно пропустить не больше двух таких дней подряд.</div>`;
    html += `<button class="btn ghostbtn" data-act="open-rules">Прочитать правила челленджа</button>
      <button class="btn primary" data-act="confirm-start" ${h.schedule === "weekly" && s.weekdays.length !== h.daysNeeded ? "disabled" : ""}>Запустить челлендж</button>
    </div>`;
    return html;
  }

  function plannedPreview(h, s) {
    const start = s.startWhen === "tomorrow" ? "2027-01-03" : TODAY;
    const end = addDays(start, s.duration - 1);
    let n = 0;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      if (h.schedule === "daily" || s.weekdays.includes(weekday(d))) n += 1;
    }
    return n;
  }
  function formatVol(v) { return String(v).replace(".", ","); }

  function renderChallenge() {
    const ch = challengeById(state.params.id);
    const h = habitById(ch.habitId);
    const m = misses(ch);
    const p = pausesUsed(ch);
    const plannedN = plannedCount(ch);
    let html = `<div class="content">
      <div class="row space"><span class="chip ${ch.status === "broken" ? "clay" : "sage"}">${statusName(ch.status)}</span><span class="small muted">${ch.duration} дней</span></div>
      <h3 style="margin:10px 0 4px">${h.name}</h3>
      <p class="small muted">${fmtDate(ch.start)} — ${fmtDate(ch.end)}</p>
      <div class="progress"><i style="width:${Math.min(100, Math.round(doneCount(ch) / Math.max(1, plannedN) * 100))}%"></i></div>
      <div class="stats">
        <div><strong>${doneCount(ch)}</strong><span>выполнено</span></div>
        <div><strong>${m.total} из 5</strong><span>пропусков</span></div>
        <div><strong>${p} из 3</strong><span>пауз</span></div>
      </div>`;
    if (m.total === 1 && m.maxStreak < 2) html += `<div class="banner info">Вчерашний день пропущен. Ничего страшного, ваш прогресс сохранён.</div>`;
    if (m.maxStreak === 2) html += `<div class="banner warn">Вы пропустили два дня подряд. По правилам челленджа третий пропуск подряд его прервёт. Попробуйте вернуться к привычке в следующий запланированный день.</div>`;
    if (m.total === 5 && ch.status === "going") html += `<div class="banner warn">Вы использовали все пять пропусков. По правилам челленджа следующий пропуск его прервёт.</div>`;
    if (ch.status === "broken") html += `<div class="banner warn">Пропусков оказалось больше, чем допускают правила челленджа. Всё, что вы сделали, сохранено. Хотите начать заново или продолжить для себя?</div>
      <button class="btn primary" data-act="restart" data-id="${ch.id}">Начать заново</button>
      <button class="btn secondary" data-act="continue-self" data-id="${ch.id}">Продолжить для себя</button>`;
    if (ch.status === "self") html += `<div class="banner pause">Вы продолжаете для себя. Статус «Правила нарушены» сохранится, отметки можно ставить до конца срока.</div>`;
    html += `<div class="calendar">${["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map((d) => `<div class="dow">${d}</div>`).join("")}`;
    const first = ch.start;
    const pad = (weekday(first) + 6) % 7;
    for (let i = 0; i < pad; i++) html += `<div></div>`;
    for (let d = ch.start; d <= ch.end; d = addDays(d, 1)) {
      const st = dayState(ch, d);
      html += `<button class="daycell ${st} ${d === TODAY ? "today" : ""}" data-act="open-day" data-id="${ch.id}" data-iso="${d}">${Number(d.slice(8))}</button>`;
    }
    html += `</div>
      <button class="btn secondary" data-act="open-remind" data-id="${ch.id}">Напоминание</button>
      <button class="btn ghostbtn" data-act="open-rules">Правила челленджа</button>
      <button class="btn danger" data-act="ask-stop" data-id="${ch.id}">Остановить челлендж</button>
    </div>`;
    return html;
  }

  function statusName(s) {
    return { soon: "Скоро начнётся", going: "Идёт", broken: "Правила нарушены", self: "Правила нарушены", passed: "Челлендж пройден", stopped: "Остановлен" }[s] || s;
  }

  function renderDay() {
    const ch = challengeById(state.params.id);
    const h = habitById(ch.habitId);
    const iso = state.params.iso;
    const st = dayState(ch, iso);
    const rec = ch.days[iso] || {};
    const actual = state.params.actual ?? rec.actual ?? "";
    const note = state.notes.find((n) => n.challengeId === ch.id && n.iso === iso);
    const closed = iso < YESTERDAY || (iso === YESTERDAY && rec.closed);
    const canMark = planned(ch, iso) && !closed && iso <= TODAY && iso >= ch.start;
    let html = `<div class="content">
      <p class="small muted">${h.name}</p>
      <h3>${fmtDate(iso)}</h3>
      <div class="chip ${st === "done" ? "sage" : st === "pause" ? "pause" : st === "miss" ? "clay" : ""}">${statusLabel(st)}</div>`;
    if (h.sleep) html += `<p class="small muted">Отметка относится к ночи, которая закончилась утром этого дня.</p>`;
    if (st === "free") html += `<div class="banner info">Это свободный день. Его не отмечают, и он не считается пропуском.</div>`;
    if (st === "future") html += `<div class="banner info">Этот день ещё не наступил. Будущие дни отмечать нельзя.</div>`;
    if (iso === YESTERDAY && !closed) html += `<div class="banner info">Вы ещё можете отметить вчерашний день до 12:00.</div>`;
    if (closed) html += `<div class="banner pause">День закрыт. Изменить отметку больше нельзя.</div>`;
    if (h.volume && canMark) {
      html += `<div class="field" style="margin-top:12px"><label>Сколько получилось, ${h.volume.unit}</label>
        <input id="actual" type="number" value="${actual}" placeholder="Можно оставить пустым и засчитать цель" />
        ${actual !== "" && Number(actual) < ch.volume ? `<div class="error">Пока меньше, чем вы запланировали. День будет засчитан, когда вы достигнете цели.</div>` : ""}
      </div>`;
    }
    if (canMark) {
      html += `<button class="btn primary" data-act="mark-done">Отметить выполнение</button>`;
      if (pausesUsed(ch) >= 3 && rec.mark !== "pause") html += `<div class="banner warn">Вы уже использовали все три паузы в этом челлендже.</div>`;
      else html += `<button class="btn secondary" data-act="mark-pause">${rec.mark === "pause" ? "Снять паузу" : "Взять паузу"}</button>`;
      if (rec.mark) html += `<button class="btn ghostbtn" data-act="mark-clear">Снять отметку</button>`;
    }
    html += `<div class="field" style="margin-top:14px"><label>Заметка</label>
      <textarea id="note-text" maxlength="2000" placeholder="Добавьте заметку об этом дне">${note ? escapeHtml(note.text) : ""}</textarea>
      <div class="small muted">До 2000 символов. Заметка не влияет на отметку и пропуски.</div>
    </div>
    <button class="btn secondary" data-act="save-note">Сохранить заметку</button>`;
    if (note) html += `<button class="btn danger" data-act="ask-delete-note">Удалить заметку</button>`;
    html += `</div>`;
    return html;
  }

  function renderRules() {
    const weekly = state.params.weekly;
    const few = state.params.few;
    let html = `<div class="content"><div class="card"><h3>Правила челленджа</h3>`;
    RULES.forEach((t, i) => {
      if (few && i === 3) html += `<p class="lead">В этом челлендже мало запланированных дней, поэтому действует только одно ограничение: можно пропустить не больше двух таких дней подряд.</p>`;
      else html += `<p class="lead">${t}</p>`;
    });
    if (weekly) html += `<p class="lead">Пропуском считается только тот день, который вы выбрали в расписании.</p>`;
    html += `</div></div>`;
    return html;
  }

  function renderResult() {
    const ch = challengeById(state.params.id);
    const h = habitById(ch.habitId);
    const done = doneCount(ch);
    const plannedN = plannedCount(ch);
    let html = `<div class="content">`;
    if (ch.status === "passed") html += `<div class="hero"><h3>Челлендж пройден</h3><p>Поздравляем, вы прошли челлендж! Выполнено дней: ${done} из ${plannedN}.</p></div>
      <p class="lead">Этот статус означает только то, что вы дошли до конца и соблюдали правила. Он не означает, что привычка закрепилась.</p>`;
    if (ch.status === "stopped") html += `<div class="card"><h3>Остановлен</h3><p class="lead">Челлендж «${h.name}» остановлен. Отметки и заметки остались в истории.</p></div>`;
    if (ch.status === "broken") html += `<div class="banner warn">Правила нарушены. Отметки сохранены.</div>`;
    html += `<button class="btn primary" data-act="open-start" data-id="${ch.habitId}">Начать новый челлендж</button></div>`;
    return html;
  }

  function renderHistory() {
    let html = `<div class="content">`;
    if (!state.history.length) html += `<div class="empty"><h3>История пока пустая</h3><p class="muted">Здесь появятся завершённые и остановленные челленджи.</p></div>`;
    state.history.forEach((ch) => {
      const h = habitById(ch.habitId);
      html += `<button class="habit" data-act="open-result" data-id="${ch.id}"><div class="mark">${h.name[0]}</div><div><strong>${h.name}</strong><p class="small muted">${statusName(ch.status)} · ${fmtDate(ch.start)}</p></div></button>`;
    });
    html += `<button class="btn secondary" data-act="open-backup">Сохранение и восстановление</button></div>`;
    return html;
  }

  function renderDiary() {
    let notes = state.notes.slice().sort((a, b) => b.iso.localeCompare(a.iso));
    if (state.diaryHabit !== "all") notes = notes.filter((n) => n.habitId === state.diaryHabit);
    let html = `<div class="content">
      <div class="field"><label>Показать записи</label>
        <select id="diary-filter"><option value="all">Все привычки</option>${uniqueNoteHabits().map((id) => `<option value="${id}" ${state.diaryHabit === id ? "selected" : ""}>${habitById(id).name}</option>`).join("")}</select>
      </div>`;
    if (!notes.length) html += `<div class="empty"><h3>Дневник полезных привычек</h3><p class="muted">Здесь появятся ваши заметки. Напишите первую в любом дне челленджа.</p></div>`;
    notes.forEach((n) => {
      html += `<button class="card note-item" data-act="open-note" data-id="${n.id}" style="width:100%;text-align:left;font:inherit;cursor:pointer">
        <div class="meta">${fmtDate(n.iso)} · ${habitById(n.habitId).name}</div>
        <div>${escapeHtml(n.text)}</div></button>`;
    });
    html += `<button class="btn secondary" data-act="download-diary">Скачать дневник</button></div>`;
    return html;
  }
  function uniqueNoteHabits() { return [...new Set(state.notes.map((n) => n.habitId))]; }

  function renderNote() {
    const n = state.notes.find((x) => x.id === state.params.id);
    return `<div class="content">
      <p class="small muted">${fmtDate(n.iso)} · ${habitById(n.habitId).name}</p>
      <div class="card"><p class="lead">${escapeHtml(n.text)}</p></div>
      <button class="btn primary" data-act="open-day" data-id="${n.challengeId}" data-iso="${n.iso}">Открыть этот день</button>
      <button class="btn danger" data-act="ask-delete-note">Удалить заметку</button>
    </div>`;
  }

  function renderBackup() {
    let html = `<div class="content">`;
    if (state.backupPhase === "empty") html += `<div class="empty"><h3>Пока нечего сохранять</h3><p class="muted">Когда появятся отметки или свои привычки, историю можно будет скачать таблицей.</p></div>`;
    else if (state.backupPhase === "fail") html += `<div class="banner warn">Не удалось сохранить файл. Попробуйте выбрать другое место на телефоне.</div>`;
    else if (state.backupPhase === "saved") html += `<div class="banner info">Файл сохранён. Его можно открыть в программе для таблиц или передать своему помощнику.</div>`;
    else html += `<div class="card"><h3>Сохранить историю</h3><p class="lead">Приложение создаст таблицу CSV. В файле будут ваши отметки и заметки. Их сможет прочитать любой, кому вы передадите файл.</p></div>
      <button class="btn primary" data-act="do-backup">Сохранить историю</button>`;
    html += `<div class="card" style="margin-top:14px"><h3>Восстановить историю</h3><p class="lead">Текущие данные на телефоне не удаляются. Записи из файла добавляются к ним.</p></div>`;
    if (state.importPhase === "check") html += `<div class="banner info">Проверяем файл целиком…</div>`;
    if (state.importPhase === "ready") html += `<div class="card"><p class="lead">В файле найдено: привычек — 3, челленджей — 4, заметок — 2.</p><p class="small muted">Незавершённый челлендж продолжится с исходной датой начала. Дни, которые успели закрыться после выгрузки, будут считаться пропущенными.</p></div>
      <button class="btn primary" data-act="import-ok">Загрузить историю</button>`;
    if (state.importPhase === "skip") html += `<div class="banner info">История восстановлена. Пропущено записей, которые уже есть на телефоне: 6.</div>`;
    if (state.importPhase === "error") html += `<div class="banner warn">Не удалось прочитать файл. Проверьте, что это таблица, сохранённая в этом приложении. Ваши данные не изменились. Первая ошибка в строке 14: нет столбца «Дата».</div>`;
    if (state.importPhase === "ok") html += `<div class="banner info">История восстановлена.</div>`;
    html += `<button class="btn secondary" data-act="pick-import">Выбрать файл на телефоне</button></div>`;
    return html;
  }

  function renderSix() {
    const duration = (state.six && state.six.duration) || 70;
    const next = duration === 30 ? 70 : 100;
    let html = `<div class="content">`;
    if (state.sixStep === "ask") html += `<div class="card"><h3>Получается ли у вас сохранить эту привычку?</h3><p class="lead">Прошло полгода с тех пор, как вы завершили челлендж «Прогулка ежедневно».</p></div>
      <button class="btn primary" data-act="six-yes">Да, получается</button>
      <button class="btn secondary" data-act="six-no">Нет, не получается</button>
      <button class="btn ghostbtn" data-act="six-skip">Не хочу отвечать</button>`;
    if (state.sixStep === "praise") html += `<div class="hero"><h3>Это здорово!</h3><p>Прошло полгода, а привычка всё ещё с вами. Вы отлично потрудились, так держать!</p></div>`;
    if (state.sixStep === "keep") html += `<div class="card"><h3>Эта привычка всё ещё важна для вас?</h3></div>
      <button class="btn primary" data-act="six-important">Да, важна</button>
      <button class="btn secondary" data-act="six-unimportant">Нет, уже не важна</button>`;
    if (state.sixStep === "again") html += `<div class="card"><h3>${duration === 100 ? "Хотите пройти челлендж на 100 дней ещё раз?" : `Хотите попробовать ещё раз? Предлагаем челлендж на ${next} дней.`}</h3></div>
      <button class="btn primary" data-act="six-restart">Согласиться</button>
      <button class="btn secondary" data-act="six-decline-again">Отказаться</button>`;
    if (state.sixStep === "thanks") html += `<div class="card"><p class="lead">Спасибо, что ответили. Возвращайтесь, когда захотите.</p></div>`;
    if (state.sixStep === "decline") html += `<div class="card"><p class="lead">Вопрос закрыт и больше не появится.</p></div>`;
    html += `</div>`;
    return html;
  }

  function renderRemind() {
    const ch = challengeById(state.params.id);
    let html = `<div class="content">
      <p class="lead">Для каждого челленджа можно включить одно напоминание в день. Оно приходит только в запланированные дни и только если день ещё не отмечен.</p>
      <div class="choice">
        <button data-act="remind-off" class="${!ch.reminder ? "on" : ""}">Выключено</button>
        <button data-act="remind-on" class="${ch.reminder ? "on" : ""}">Включено</button>
      </div>`;
    if (ch.reminder) html += `<div class="field"><label>Время</label><input type="time" value="${ch.reminderTime}" /></div>
      <div class="banner info">Напоминаем о привычке «${habitById(ch.habitId).name}». Отметьте её, когда закончите.</div>`;
    if (state.notify === "denied") html += `<div class="banner warn">Уведомления запрещены в настройках телефона. Приложением можно пользоваться и без них. Разрешение можно включить позже.</div>`;
    html += `<p class="small muted">Иногда телефон присылает напоминания немного позже, чтобы сэкономить заряд.</p>
      <button class="btn secondary" data-act="show-shade">Показать уведомление</button>
    </div>`;
    return html;
  }

  function renderAbout() {
    return `<div class="content">
      <div class="card"><h3>О приложении</h3><p class="lead">Приложение помогает отмечать полезные дела и проходить челленджи. Оно не ставит диагнозы, не лечит и не обещает, что к концу челленджа привычка закрепится.</p></div>
      <div class="banner warn">${C.warning}</div>
      <div class="card"><h3>Конфиденциальность</h3><p class="lead">Все отметки и заметки хранятся только на телефоне. Приложение само никуда не отправляет данные и не подключает рекламные и аналитические сервисы. Файлы выгрузки создаёт и передаёт только сам пользователь. Если удалить приложение, данные пропадут, поэтому историю можно заранее сохранить в файл.</p>
      <p class="small muted">Полный текст политики конфиденциальности готовится перед публикацией в RuStore.</p></div>
      <button class="btn secondary" data-act="open-widget">Как выглядит виджет</button>
    </div>`;
  }

  function renderMore() {
    return `<div class="content">
      <button class="list-btn" data-act="open-history">История челленджей</button>
      <button class="list-btn" data-act="open-backup">Сохранение и восстановление истории</button>
      <button class="list-btn" data-act="open-about">О приложении</button>
      <button class="list-btn" data-act="open-rules">Правила челленджа</button>
      <button class="list-btn" data-act="show-widget">Виджет на главном экране</button>
    </div>`;
  }

  function renderWidget() {
    const items = state.challenges.filter((c) => c.status !== "soon" && planned(c, TODAY));
    const left = items.filter((c) => dayState(c, TODAY) === "open").length;
    let body = "Осталось на сегодня: 0 из 0";
    if (!state.challenges.length) body = "Челленджей пока нет";
    else if (!items.length) body = "На сегодня ничего не запланировано";
    else if (items.length === 1) {
      const c = items[0];
      const h = habitById(c.habitId);
      const dayNum = daysBetween(c.start, TODAY) + 1;
      body = `${h.name}<br>День ${dayNum} · ${statusLabel(dayState(c, TODAY))}`;
    } else if (!left) body = "На сегодня всё выполнено";
    else body = `Осталось на сегодня: ${left} из ${items.length}`;
    return `<div class="android-home">
      <div class="small" style="color:#24302b;margin-bottom:12px">Главный экран телефона</div>
      <button class="widget" data-act="widget-open" style="width:100%;text-align:left;border:0;font:inherit;cursor:pointer">
        <div class="small muted">Полезные привычки</div>
        <div style="font-size:20px;margin-top:6px;line-height:1.3">${body}</div>
      </button>
      <p class="small" style="margin-top:12px">Нажатие открывает приложение. Отметить выполнение на виджете нельзя.</p>
      <button class="btn secondary" data-act="widget-close">Вернуться в приложение</button>
    </div>`;
  }

  function title() {
    if (!state.onboarded) return ["Знакомство", "Общее предупреждение", "Восстановление"][state.onboardStep];
    if (state.widget) return "Виджет";
    const params = state.params || {};
    const map = {
      search: "Поиск", habit: habitById(params.id)?.name, custom: state.customForm?.editing ? "Изменить привычку" : "Своя привычка",
      start: "Запуск челленджа", challenge: "Челлендж", day: "День челленджа", rules: "Правила челленджа",
      result: "Итог челленджа", history: "История", note: "Заметка", backup: "История в файле",
      six: "Через полгода", remind: "Напоминание", about: "О приложении", theme: themeName(params.id),
    };
    if (state.view) return map[state.view] || "Полезные привычки";
    return { today: "Сегодня", catalog: "Каталог", diary: "Дневник", more: "Ещё" }[state.tab];
  }

  function body() {
    if (!state.onboarded) return renderOnboard();
    if (state.widget) return renderWidget();
    if (state.view === "search") return renderSearch();
    if (state.view === "theme") return renderTheme();
    if (state.view === "habit") return renderHabit();
    if (state.view === "custom") return renderCustom();
    if (state.view === "start") return renderStart();
    if (state.view === "challenge") return renderChallenge();
    if (state.view === "day") return renderDay();
    if (state.view === "rules") return renderRules();
    if (state.view === "result") return renderResult();
    if (state.view === "history") return renderHistory();
    if (state.view === "note") return renderNote();
    if (state.view === "backup") return renderBackup();
    if (state.view === "six") return renderSix();
    if (state.view === "remind") return renderRemind();
    if (state.view === "about") return renderAbout();
    if (state.tab === "today") return renderToday();
    if (state.tab === "catalog") return renderCatalog();
    if (state.tab === "diary") return renderDiary();
    return renderMore();
  }

  function sheetHtml() {
    if (!state.sheet) return "";
    if (state.sheet.type === "stop") return `<div class="overlay"><div class="sheet"><h3>Остановить челлендж?</h3><p class="lead">Ваши отметки и заметки останутся в истории.</p><button class="btn danger" data-act="do-stop">Остановить</button><button class="btn ghostbtn" data-act="close-sheet">Не останавливать</button></div></div>`;
    if (state.sheet.type === "delete-note") return `<div class="overlay"><div class="sheet"><h3>Удалить заметку?</h3><p class="lead">Восстановить её не получится.</p><button class="btn danger" data-act="do-delete-note">Удалить</button><button class="btn ghostbtn" data-act="close-sheet">Оставить</button></div></div>`;
    if (state.sheet.type === "archive") return `<div class="overlay"><div class="sheet"><h3>Убрать привычку в архив?</h3><p class="lead">Она исчезнет из каталога, но история и заметки сохранятся.</p><button class="btn danger" data-act="do-archive">Убрать в архив</button><button class="btn ghostbtn" data-act="close-sheet">Оставить</button></div></div>`;
    if (state.sheet.type === "notify") return `<div class="overlay"><div class="sheet"><h3>Разрешить уведомления?</h3><p class="lead">Они нужны для напоминаний. Без разрешения приложением можно пользоваться.</p><button class="btn primary" data-act="allow-notify">Разрешить</button><button class="btn ghostbtn" data-act="deny-notify">Не разрешать</button></div></div>`;
    if (state.sheet.type === "diary-saved") return `<div class="overlay"><div class="sheet"><h3>Дневник скачан</h3><p class="lead">Файл сохранён как обычный текстовый файл. Чтобы потом восстановить заметки в приложении, нужна таблица истории.</p><button class="btn primary" data-act="close-sheet">Понятно</button></div></div>`;
    return "";
  }

  function render() {
    const showBack = !state.onboarded ? state.onboardStep > 0 : !!(state.view || state.widget);
    const showNav = state.onboarded && !state.widget;
    $("screen").innerHTML = `
      <div class="status"><span>9:41</span><span>сб 2 янв</span></div>
      <div class="app">
        ${state.widget ? "" : `<div class="topbar">${showBack ? `<button class="icon-btn" data-act="back">←</button>` : ""}<h2>${title()}</h2>${state.tab === "catalog" && !state.view ? `<button class="icon-btn" data-act="open-search">⌕</button>` : ""}</div>`}
        ${body()}
        ${showNav ? `<nav class="nav">
          <button data-act="tab" data-tab="today" class="${state.tab === "today" && !state.view ? "active" : ""}"><span>●</span>Сегодня</button>
          <button data-act="tab" data-tab="catalog" class="${state.tab === "catalog" && !state.view ? "active" : ""}"><span>▦</span>Каталог</button>
          <button data-act="tab" data-tab="diary" class="${state.tab === "diary" && !state.view ? "active" : ""}"><span>☰</span>Дневник</button>
          <button data-act="tab" data-tab="more" class="${state.tab === "more" && !state.view ? "active" : ""}"><span>＋</span>Ещё</button>
        </nav>` : ""}
        <div class="home-indicator"><i></i></div>
      </div>
      ${state.shade ? `<div class="shade" data-act="close-shade"><div class="notice"><strong>Полезные привычки</strong><p class="small">Напоминаем о привычке «Прогулка ежедневно». Отметьте её, когда закончите.</p></div></div>` : ""}
      ${sheetHtml()}
      ${state.toast ? `<div class="toast">${state.toast}</div>` : ""}
    `;
    document.querySelectorAll("#scenes button").forEach((b) => b.classList.toggle("active", b.dataset.scene === state.scene));
    const input = $("search-input");
    if (input) {
      input.focus();
      input.addEventListener("input", (e) => { state.search = e.target.value; render(); });
    }
    const filter = $("diary-filter");
    if (filter) filter.addEventListener("change", (e) => { state.diaryHabit = e.target.value; render(); });
  }

  function readCustomForm() {
    const f = state.customForm || emptyCustom();
    const name = $("c-name");
    if (!name) return f;
    f.name = name.value;
    f.description = $("c-desc").value;
    f.theme = $("c-theme").value;
    const freq = $("c-freq").value;
    f.freq = freq === "daily" ? "daily" : "weekly";
    f.daysNeeded = freq === "daily" ? 0 : Number(freq);
    if ($("c-unit")) f.unit = $("c-unit").value;
    if ($("c-custom-unit")) f.customUnit = $("c-custom-unit").value;
    if ($("c-goal")) f.goal = Number($("c-goal").value);
    return f;
  }

  function onClick(e) {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    const id = btn.dataset.id;
    if (act === "onboard-next") { state.onboardStep += 1; render(); return; }
    if (act === "onboard-done") { state.onboarded = true; state.tab = "today"; render(); return; }
    if (act === "onboard-restore") { state.onboarded = true; state.tab = "more"; state.view = "backup"; state.importPhase = "ready"; render(); return; }
    if (act === "tab") { setTab(btn.dataset.tab); return; }
    if (act === "back") { if (!state.onboarded) { state.onboardStep = Math.max(0, state.onboardStep - 1); render(); } else back(); return; }
    if (act === "catalog-seen") { state.catalogSeen = true; render(); return; }
    if (act === "open-search") { go("search"); return; }
    if (act === "open-theme") { go("theme", { id }); return; }
    if (act === "open-habit") { go("habit", { id }); return; }
    if (act === "open-start") { state.start = startDraft(habitById(id)); go("start", { id }); return; }
    if (act === "open-challenge") { go("challenge", { id }); return; }
    if (act === "open-day") { go("day", { id, iso: btn.dataset.iso }); return; }
    if (act === "open-rules") { go("rules", { weekly: false }); return; }
    if (act === "open-history") { go("history"); return; }
    if (act === "open-backup") { go("backup"); return; }
    if (act === "open-about") { go("about"); return; }
    if (act === "open-remind") { go("remind", { id }); return; }
    if (act === "open-result") { go("result", { id }); return; }
    if (act === "open-note") { go("note", { id }); return; }
    if (act === "open-six") { go("six"); return; }
    if (act === "new-custom") { state.customForm = emptyCustom(); go("custom"); return; }
    if (act === "new-custom-from-search") { state.customForm = { ...emptyCustom(), name: state.search }; go("custom"); return; }
    if (act === "edit-custom") {
      const h = habitById(id);
      state.customForm = { ...h, editing: true, freq: h.schedule, volumeOn: !!h.volume, unit: h.volume?.unit || "минуты", goal: h.volume?.def || 10, theme: h.theme === "mine" ? "" : h.theme };
      go("custom"); return;
    }
    if (act === "vol-on" || act === "vol-off") { state.customForm = readCustomForm(); state.customForm.volumeOn = act === "vol-on"; render(); return; }
    if (act === "save-custom") {
      const f = readCustomForm();
      f.tried = true;
      state.customForm = f;
      if (!f.name.trim()) { render(); return; }
      const unit = f.unit === "своя" ? (f.customUnit || "единицы") : f.unit;
      const habit = {
        id: f.id || ("mine-" + Date.now()),
        custom: true,
        theme: f.theme || "mine",
        name: f.name.trim(),
        description: f.description,
        schedule: f.freq,
        daysNeeded: f.daysNeeded,
        recommended: null,
        volume: f.volumeOn ? { unit, unitShort: unit, def: f.goal, min: 1, max: 999, step: 1 } : null,
        do: f.name.trim(),
        why: f.description,
        caution: "Если привычка связана со здоровьем, питанием или лекарствами, посоветуйтесь с врачом.",
        keywords: [],
      };
      const idx = state.custom.findIndex((h) => h.id === habit.id);
      if (idx >= 0) state.custom[idx] = habit; else state.custom.push(habit);
      toast("Привычка сохранена");
      state.view = "habit"; state.params = { id: habit.id }; render(); return;
    }
    if (act === "set-duration") { state.start.duration = Number(btn.dataset.n); render(); return; }
    if (act === "vol-minus" || act === "vol-plus") {
      const h = habitById(state.params.id);
      const step = h.volume.step;
      let v = state.start.volume + (act === "vol-plus" ? step : -step);
      v = Math.min(h.volume.max, Math.max(h.volume.min, Math.round(v * 10) / 10));
      state.start.volume = v; render(); return;
    }
    if (act === "toggle-day") {
      const n = Number(btn.dataset.n);
      const set = new Set(state.start.weekdays);
      if (set.has(n)) set.delete(n); else set.add(n);
      state.start.weekdays = [...set]; render(); return;
    }
    if (act === "start-today") { state.start.startWhen = "today"; render(); return; }
    if (act === "start-tomorrow") { state.start.startWhen = "tomorrow"; render(); return; }
    if (act === "rem-off") { state.start.reminder = false; render(); return; }
    if (act === "rem-on") { state.start.reminder = true; if (state.notify !== "on") state.sheet = { type: "notify" }; render(); return; }
    if (act === "confirm-start") {
      const h = habitById(state.params.id);
      const s = state.start;
      const start = s.startWhen === "tomorrow" ? "2027-01-03" : TODAY;
      const ch = makeChallenge({
        id: "c-" + Date.now(), habitId: h.id, duration: s.duration, start,
        schedule: h.schedule, weekdays: s.weekdays, volume: s.volume,
        reminder: s.reminder, reminderTime: s.reminderTime,
        status: s.startWhen === "tomorrow" ? "soon" : "going",
      });
      state.challenges.push(ch);
      state.view = "challenge"; state.params = { id: ch.id }; state.stack = []; render(); return;
    }
    if (act === "mark-done") {
      const ch = challengeById(state.params.id);
      const h = habitById(ch.habitId);
      const input = $("actual");
      const actual = input && input.value !== "" ? Number(input.value) : ch.volume;
      if (h.volume && actual < ch.volume) {
        ch.days[state.params.iso] = { ...(ch.days[state.params.iso] || {}), actual, mark: "" };
        state.params.actual = actual; render(); return;
      }
      ch.days[state.params.iso] = { mark: "done", actual };
      toast("День отмечен"); render(); return;
    }
    if (act === "mark-pause") {
      const ch = challengeById(state.params.id);
      const rec = ch.days[state.params.iso] || {};
      if (rec.mark === "pause") rec.mark = "";
      else rec.mark = "pause";
      ch.days[state.params.iso] = rec; render(); return;
    }
    if (act === "mark-clear") {
      const ch = challengeById(state.params.id);
      ch.days[state.params.iso] = { ...(ch.days[state.params.iso] || {}), mark: "" }; render(); return;
    }
    if (act === "save-note") {
      const text = $("note-text").value.trim();
      const ch = challengeById(state.params.id);
      const existing = state.notes.find((n) => n.challengeId === ch.id && n.iso === state.params.iso);
      if (!text) { toast("Напишите текст заметки"); return; }
      if (existing) existing.text = text;
      else state.notes.push({ id: "n-" + Date.now(), iso: state.params.iso, habitId: ch.habitId, challengeId: ch.id, text });
      toast("Заметка сохранена"); render(); return;
    }
    if (act === "ask-delete-note") { state.sheet = { type: "delete-note" }; render(); return; }
    if (act === "do-delete-note") {
      if (state.view === "note") state.notes = state.notes.filter((n) => n.id !== state.params.id);
      else state.notes = state.notes.filter((n) => !(n.challengeId === state.params.id && n.iso === state.params.iso));
      state.sheet = null; toast("Заметка удалена"); render(); return;
    }
    if (act === "ask-stop") { state.sheet = { type: "stop", id }; render(); return; }
    if (act === "do-stop") {
      const ch = challengeById(state.sheet.id || state.params.id);
      ch.status = ch.status === "broken" || ch.status === "self" ? "broken" : "stopped";
      state.challenges = state.challenges.filter((c) => c.id !== ch.id);
      state.history.unshift(ch);
      state.sheet = null; state.view = "result"; state.params = { id: ch.id }; render(); return;
    }
    if (act === "ask-archive") { state.sheet = { type: "archive", id }; render(); return; }
    if (act === "do-archive") { state.archived.push(state.params.id); state.sheet = null; setTab("catalog"); toast("Привычка убрана в архив"); return; }
    if (act === "close-sheet") { state.sheet = null; render(); return; }
    if (act === "continue-self") { challengeById(id).status = "self"; render(); return; }
    if (act === "restart") {
      const ch = challengeById(id);
      ch.status = "broken";
      state.challenges = state.challenges.filter((c) => c.id !== ch.id);
      state.history.unshift(ch);
      state.start = startDraft(habitById(ch.habitId));
      go("start", { id: ch.habitId }); return;
    }
    if (act === "do-backup") {
      if (!state.challenges.length && !state.history.length && !state.custom.length) { state.backupPhase = "empty"; render(); return; }
      state.backupPhase = "saved"; render(); return;
    }
    if (act === "pick-import") { state.importPhase = "check"; render(); setTimeout(() => { state.importPhase = "ready"; render(); }, 700); return; }
    if (act === "import-ok") { state.importPhase = "ok"; toast("История восстановлена"); render(); return; }
    if (act === "download-diary") { state.sheet = { type: "diary-saved" }; render(); return; }
    if (act === "six-yes") { state.sixStep = "praise"; render(); return; }
    if (act === "six-no") { state.sixStep = "keep"; render(); return; }
    if (act === "six-skip") { state.sixStep = "decline"; render(); return; }
    if (act === "six-important") { state.sixStep = "again"; render(); return; }
    if (act === "six-unimportant") { state.sixStep = "thanks"; render(); return; }
    if (act === "six-restart") { state.start = startDraft(habitById("walk")); state.start.duration = state.six.duration === 30 ? 70 : 100; go("start", { id: "walk" }); return; }
    if (act === "six-decline-again") { state.sixStep = "thanks"; render(); return; }
    if (act === "remind-on") {
      const ch = challengeById(state.params.id);
      if (state.notify !== "on") { state.sheet = { type: "notify" }; render(); return; }
      ch.reminder = true; render(); return;
    }
    if (act === "remind-off") { challengeById(state.params.id).reminder = false; render(); return; }
    if (act === "allow-notify") { state.notify = "on"; if (state.start) state.start.reminder = true; const ch = challengeById(state.params.id); if (ch) ch.reminder = true; state.sheet = null; render(); return; }
    if (act === "deny-notify") { state.notify = "denied"; if (state.start) state.start.reminder = false; state.sheet = null; render(); return; }
    if (act === "show-shade") { state.shade = true; render(); return; }
    if (act === "close-shade") { state.shade = false; render(); return; }
    if (act === "show-widget" || act === "open-widget") { state.widget = "live"; render(); return; }
    if (act === "widget-close" || act === "widget-open") { state.widget = ""; state.tab = "today"; state.view = null; render(); return; }
  }

  function escapeHtml(s) { return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function escapeAttr(s) { return escapeHtml(s); }

  function initScenes() {
    $("scenes").innerHTML = SCENES.map(([id, label]) => `<button data-scene="${id}">${label}</button>`).join("");
    $("scenes").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) loadScene(b.dataset.scene);
    });
  }

  $("screen").addEventListener("click", onClick);
  initScenes();
  const params = new URLSearchParams(location.search);
  if (params.get("shot") === "1") document.body.classList.add("shot");
  loadScene(params.get("scene") || "first");
  window.loadScene = loadScene;
})();
