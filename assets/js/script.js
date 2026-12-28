(() => {
  "use strict";

  const STORAGE_KEY = "mayanne-linda-study-data-v1";
  const THEME_KEY = "mayanne-linda-theme";
  const ACCENT_KEY = "mayanne-linda-planning-accent";
  const PLANNING_ACCENTS = ["#2563eb", "#7c3aed", "#db5b37", "#0f9f83", "#d13976"];
  const page = document.body.dataset.page;
  const syllabus = window.enemSyllabus;
  const checklistTopics = syllabus.flatMap((subject) =>
    subject.groups.flatMap((group) =>
      group.topics.map((title, index) => ({
        id: `${slug(subject.subject)}-${slug(group.title)}-${index + 1}`,
        area: subject.area,
        subject: subject.subject,
        group: group.title,
        title
      }))
    )
  );
  let data;
  const checklistNavigation = { area: "", subject: "" };
  const checklistOpenPanels = new Set();
  let checklistFeedbackTimer = 0;
  let pomodoroHeartbeat = 0;
  let pomodoroNoticeTimer = 0;
  let availabilityDraft = null;
  let routineEditing = false;
  let studyChartRange = "week";
  let studyChartAnchor = today();
  let studyChartSelectedSubject = "";
  let studyChartEntries = [];

  function setupTheme() {
    let theme = "light";
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (["light", "gray", "dark"].includes(saved)) theme = saved;
    } catch (error) {
      showStorageStatus(`Não foi possível carregar a aparência salva: ${error.message}`, true);
    }
    document.body.dataset.theme = theme;
    const menu = document.querySelector(".nav-menu");
    if (!menu) return;
    const picker = document.createElement("label");
    picker.className = "theme-switcher";
    picker.innerHTML = `<span>Aparência</span><select aria-label="Escolher aparência"><option value="light">Claro</option><option value="gray">Cinza</option><option value="dark">Escuro</option></select>`;
    const select = picker.querySelector("select");
    select.value = theme;
    select.addEventListener("change", () => {
      document.body.dataset.theme = select.value;
      try {
        localStorage.setItem(THEME_KEY, select.value);
      } catch (error) {
        showStorageStatus(`Não foi possível salvar a aparência: ${error.message}`, true);
      }
    });
    menu.append(picker);
    if (page === "planning") {
      const accentPicker = document.createElement("label");
      accentPicker.className = "theme-switcher theme-accent-picker";
      accentPicker.innerHTML = `<span>Cor de destaque</span><input type="color" aria-label="Escolher cor de destaque">`;
      const input = accentPicker.querySelector("input");
      try {
        const savedAccent = localStorage.getItem(ACCENT_KEY);
        input.value = savedAccent && /^#[0-9a-f]{6}$/i.test(savedAccent) ? savedAccent : "#2563eb";
      } catch (error) {
        showStorageStatus(`Não foi possível carregar a cor de destaque: ${error.message}`, true);
        input.value = "#2563eb";
      }
      document.body.style.setProperty("--signal", input.value);
      input.addEventListener("input", () => {
        document.body.style.setProperty("--signal", input.value);
        try {
          localStorage.setItem(ACCENT_KEY, input.value);
        } catch (error) {
          showStorageStatus(`Não foi possível salvar a cor de destaque: ${error.message}`, true);
        }
      });
      menu.append(accentPicker);
    }
    const navCta = document.querySelector(".nav-cta");
    if (navCta) {
      const drawerCta = navCta.cloneNode(true);
      drawerCta.classList.add("nav-drawer-cta");
      menu.append(drawerCta);
    }
  }

  function slug(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function today() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  const POMODORO_MODES = {
    focus: { label: "Foco", study: true },
    shortBreak: { label: "Pausa curta", study: false },
    longBreak: { label: "Pausa longa", study: false },
    free: { label: "Sessão livre", study: true }
  };
  const POMODORO_ACCENTS = {
    lilac: "#8061d8",
    blue: "#5879df",
    rose: "#d7659c",
    teal: "#3d9b8a"
  };

  function defaultPomodoroState() {
    const durationMs = 25 * 60 * 1000;
    return {
      mode: "focus",
      status: "idle",
      durationMs,
      remainingMs: durationMs,
      elapsedMs: 0,
      startedAt: null,
      endsAt: null,
      sessionStartedAt: null,
      subject: "",
      content: "",
      contentType: "Apostila / Teoria",
      settings: {
        durations: { focus: 25, shortBreak: 5, longBreak: 15 },
        soundEnabled: false,
        notificationsEnabled: false,
        saveInterrupted: false,
        accent: "lilac"
      }
    };
  }

  function normalizePomodoro(saved) {
    const defaults = defaultPomodoroState();
    if (!saved || typeof saved !== "object") return defaults;
    const settings = saved.settings && typeof saved.settings === "object" ? saved.settings : {};
    const savedDurations = settings.durations && typeof settings.durations === "object" ? settings.durations : {};
    const boundedMinutes = (value, fallback) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 180
      ? Number(value) : fallback;
    const mode = Object.prototype.hasOwnProperty.call(POMODORO_MODES, saved.mode) ? saved.mode : "focus";
    const status = ["idle", "running", "paused"].includes(saved.status) ? saved.status : "idle";
    const durations = {
      focus: boundedMinutes(savedDurations.focus, defaults.settings.durations.focus),
      shortBreak: boundedMinutes(savedDurations.shortBreak, defaults.settings.durations.shortBreak),
      longBreak: boundedMinutes(savedDurations.longBreak, defaults.settings.durations.longBreak)
    };
    const configuredDuration = mode === "free" ? 0 : durations[mode] * 60 * 1000;
    const durationMs = mode === "free" ? 0 : Math.max(60 * 1000, Math.min(180 * 60 * 1000, Number(saved.durationMs) || configuredDuration));
    const startedAt = Number.isFinite(Number(saved.startedAt)) ? Number(saved.startedAt) : null;
    const endsAt = Number.isFinite(Number(saved.endsAt)) ? Number(saved.endsAt) : null;
    const sessionStartedAt = Number.isFinite(Number(saved.sessionStartedAt)) ? Number(saved.sessionStartedAt) : null;
    const normalizedStatus = status === "running" && (!startedAt || (mode !== "free" && !endsAt)) ? "idle" : status;
    return {
      mode,
      status: normalizedStatus,
      durationMs,
      remainingMs: mode === "free" ? 0 : Math.max(0, Math.min(durationMs, Number(saved.remainingMs) || durationMs)),
      elapsedMs: Math.max(0, Number(saved.elapsedMs) || 0),
      startedAt: normalizedStatus === "running" ? startedAt : null,
      endsAt: normalizedStatus === "running" ? endsAt : null,
      sessionStartedAt: normalizedStatus === "idle" ? null : sessionStartedAt,
      subject: String(saved.subject || "").slice(0, 80),
      content: String(saved.content || "").slice(0, 160),
      contentType: String(saved.contentType || defaults.contentType).slice(0, 40),
      settings: {
        durations,
        soundEnabled: Boolean(settings.soundEnabled),
        notificationsEnabled: Boolean(settings.notificationsEnabled),
        saveInterrupted: Boolean(settings.saveInterrupted),
        accent: Object.prototype.hasOwnProperty.call(POMODORO_ACCENTS, settings.accent) ? settings.accent : defaults.settings.accent
      }
    };
  }

  function emptyData() {
    return {
      version: 1,
      checklist: {},
      pomodoro: defaultPomodoroState(),
      weeklyGoal: 0,
      cycle: [],
      reviews: [],
      sessions: [],
      information: [],
      planning: {
        setupComplete: false,
        availability: [0, 0, 0, 0, 0, 0, 0],
        activities: [],
        streakShields: 0,
        streakShieldWeeks: [],
        protectedDates: [],
        view: "weekly",
        anchorDate: today()
      }
    };
  }

  function loadData() {
    let raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      throw new Error(`O navegador não permitiu acessar o armazenamento local: ${error.message}`);
    }
    if (raw === null) return emptyData();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`Os dados salvos não puderam ser lidos: ${error.message}`);
    }
    const valid = parsed && parsed.version === 1 && parsed.checklist && typeof parsed.checklist === "object" &&
      Array.isArray(parsed.cycle) && Array.isArray(parsed.reviews) &&
      Array.isArray(parsed.sessions) && Array.isArray(parsed.information);
    if (!valid) throw new Error("O formato dos dados salvos é inválido. Os dados não foram substituídos.");
    if (!parsed.planning || typeof parsed.planning !== "object") {
      parsed.planning = {
        setupComplete: false,
        availability: [0, 0, 0, 0, 0, 0, 0],
        activities: [],
        view: "weekly",
        anchorDate: today()
      };
    } else {
      parsed.planning.setupComplete = Boolean(parsed.planning.setupComplete);
      parsed.planning.availability = Array.isArray(parsed.planning.availability)
        ? parsed.planning.availability.slice(0, 7).map((value) => Math.max(0, Number(value) || 0))
        : [0, 0, 0, 0, 0, 0, 0];
      while (parsed.planning.availability.length < 7) parsed.planning.availability.push(0);
      parsed.planning.activities = Array.isArray(parsed.planning.activities) ? parsed.planning.activities : [];
      parsed.planning.streakShields = Math.max(0, Number(parsed.planning.streakShields) || 0);
      parsed.planning.streakShieldWeeks = Array.isArray(parsed.planning.streakShieldWeeks) ? parsed.planning.streakShieldWeeks : [];
      parsed.planning.protectedDates = Array.isArray(parsed.planning.protectedDates) ? parsed.planning.protectedDates : [];
      parsed.planning.view = parsed.planning.view === "monthly" ? "monthly" : "weekly";
      parsed.planning.anchorDate = parsed.planning.anchorDate || today();
      if (!parsed.planning.previous || !Array.isArray(parsed.planning.previous.activities) ||
        !Array.isArray(parsed.planning.previous.availability)) delete parsed.planning.previous;
    }
    parsed.planning.streakShields = Math.max(0, Number(parsed.planning.streakShields) || 0);
    parsed.planning.streakShieldWeeks = Array.isArray(parsed.planning.streakShieldWeeks) ? parsed.planning.streakShieldWeeks : [];
    parsed.planning.protectedDates = Array.isArray(parsed.planning.protectedDates) ? parsed.planning.protectedDates : [];
    parsed.pomodoro = normalizePomodoro(parsed.pomodoro);
    return parsed;
  }

  function showStorageStatus(message, isError) {
    const status = document.getElementById("storage-status");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("storage-error", Boolean(isError));
  }

  function saveData(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      showStorageStatus(`Não foi possível salvar neste navegador: ${error.message}. Suas alterações ainda não foram aplicadas.`, true);
      return false;
    }
    data = next;
    showStorageStatus("Alterações salvas neste navegador.", false);
    return true;
  }

  function update(mutator, rerender) {
    const next = JSON.parse(JSON.stringify(data));
    mutator(next);
    grantWeeklyStreakShield(next);
    if (saveData(next)) {
      if (rerender !== false) renderPage();
      return true;
    }
    if (rerender !== false) renderPage();
    return false;
  }

  function grantWeeklyStreakShield(next) {
    const planning = next.planning;
    const goalMinutes = Number(next.weeklyGoal || 0) * 60;
    if (!planning || !goalMinutes) return;
    const weekStart = mondayOf(today());
    if (planning.streakShieldWeeks.includes(weekStart)) return;
    const weekEnd = shiftDate(weekStart, 7);
    const studiedMinutes = next.sessions
      .filter((session) => session.date >= weekStart && session.date < weekEnd)
      .reduce((sum, session) => sum + studySeconds(session) / 60, 0);
    if (studiedMinutes >= goalMinutes) {
      planning.streakShieldWeeks.push(weekStart);
      planning.streakShields += 1;
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function percent(part, whole) {
    return whole ? Math.round((part / whole) * 1000) / 10 : 0;
  }

  function formatDate(value) {
    if (!value) return "Sem data";
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("pt-BR");
  }

  function addDays(dateString, days) {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day, 12);
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function nextWeekday(dateString, weekday) {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day, 12);
    const difference = (weekday - date.getDay() + 7) % 7 || 7;
    date.setDate(date.getDate() + difference);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function secondsLabel(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    if (!seconds) return "0 min";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours) return minutes ? `${hours}h ${minutes} min` : `${hours}h`;
    if (minutes) return `${minutes} min`;
    return `${seconds} s`;
  }

  function minutesLabel(minutes) {
    return secondsLabel(Math.round((Number(minutes) || 0) * 60));
  }

  function sessionDurationSeconds(session) {
    return Number.isFinite(Number(session.durationSeconds))
      ? Math.max(0, Number(session.durationSeconds))
      : Math.max(0, Number(session.minutes || 0) * 60);
  }

  function studySeconds(session) {
    return session.isStudy === false ? 0 : sessionDurationSeconds(session);
  }

  function thisWeek(dateString) {
    if (!dateString) return false;
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return date >= start && date < end;
  }

  function topicState(id) {
    return data.checklist[id] || { done: false, studiedAt: "", notes: "" };
  }

  function pomodoroDurationMs(timer, mode) {
    const selectedMode = mode || timer.mode;
    return selectedMode === "free" ? 0 : Number(timer.settings.durations[selectedMode]) * 60 * 1000;
  }

  function pomodoroElapsedMs(timer, now) {
    const elapsed = timer.elapsedMs + (timer.status === "running" && timer.startedAt
      ? Math.max(0, now - timer.startedAt) : 0);
    return timer.mode === "free" ? elapsed : Math.min(timer.durationMs, elapsed);
  }

  function pomodoroRemainingMs(timer, now) {
    if (timer.mode === "free") return 0;
    if (timer.status === "running") return Math.max(0, (timer.endsAt || now) - now);
    return Math.max(0, timer.remainingMs);
  }

  function timerClockLabel(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    if (hours) return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function renderPomodoroOptions() {
    const timer = data.pomodoro;
    const subjectSelect = document.getElementById("pomodoro-subject");
    const contentInput = document.getElementById("pomodoro-content");
    if (!subjectSelect || !contentInput) return;

    const checklistSubjects = [...new Set(syllabus.map((item) => item.subject))];
    const plannedSubjects = [...new Set(data.planning.activities.map((activity) => String(activity.subject || "").trim()).filter(Boolean))]
      .filter((subject) => !checklistSubjects.includes(subject));
    let subjectOptions = `<option value="">Sem matéria</option><optgroup label="Checklist ENEM">${checklistSubjects.map((subject) => `<option value="${escapeHtml(subject)}">${escapeHtml(subject)}</option>`).join("")}</optgroup>`;
    if (plannedSubjects.length) {
      subjectOptions += `<optgroup label="Planejamento semanal">${plannedSubjects.map((subject) => `<option value="${escapeHtml(subject)}">${escapeHtml(subject)}</option>`).join("")}</optgroup>`;
    }
    if (timer.subject && !checklistSubjects.includes(timer.subject) && !plannedSubjects.includes(timer.subject)) {
      subjectOptions += `<option value="${escapeHtml(timer.subject)}">${escapeHtml(timer.subject)} · sessão atual</option>`;
    }
    subjectSelect.innerHTML = subjectOptions;
    subjectSelect.value = timer.subject;
    document.getElementById("pomodoro-content-type").value = timer.contentType || "Apostila / Teoria";
    contentInput.value = timer.content;
    renderPomodoroTopicOptions();
  }

  function renderPomodoroTopicOptions() {
    const subject = document.getElementById("pomodoro-subject")?.value;
    const datalist = document.getElementById("pomodoro-content-options");
    if (!datalist) return;
    const syllabusSubject = syllabus.find((item) => item.subject === subject);
    const topics = syllabusSubject ? syllabusSubject.groups.flatMap((group) => group.topics) : [];
    const plannedContents = data.planning.activities
      .filter((activity) => activity.subject === subject)
      .map((activity) => String(activity.content || "").trim())
      .filter(Boolean);
    datalist.innerHTML = [...new Set([...topics, ...plannedContents])]
      .map((content) => `<option value="${escapeHtml(content)}"></option>`).join("");
  }

  function renderPomodoro() {
    const panel = document.getElementById("pomodoro-card");
    if (!panel || !data.pomodoro) return;
    const timer = data.pomodoro;
    const now = Date.now();
    const mode = POMODORO_MODES[timer.mode] || POMODORO_MODES.focus;
    const elapsed = pomodoroElapsedMs(timer, now);
    const remaining = pomodoroRemainingMs(timer, now);
    const progress = timer.mode === "free" || !timer.durationMs ? 0 : Math.min(1, elapsed / timer.durationMs);
    const accent = POMODORO_ACCENTS[timer.settings.accent] || POMODORO_ACCENTS.lilac;
    panel.style.setProperty("--pomodoro-accent", accent);
    panel.classList.toggle("is-running", timer.status === "running");
    panel.classList.toggle("is-paused", timer.status === "paused");
    panel.classList.toggle("is-free", timer.mode === "free");
    document.getElementById("pomodoro-ring").style.setProperty("--pomodoro-progress", `${progress * 100}%`);
    document.getElementById("pomodoro-clock").textContent = timerClockLabel(timer.mode === "free" ? elapsed : remaining);
    document.getElementById("pomodoro-clock").setAttribute("aria-label", `${mode.label}, ${timerClockLabel(timer.mode === "free" ? elapsed : remaining)}${timer.mode === "free" ? " decorridos" : " restantes"}`);
    document.getElementById("pomodoro-mode-caption").textContent = timer.mode === "free"
      ? "Cronômetro crescente"
      : `${mode.label} · ${Math.round((timer.status === "idle" ? pomodoroDurationMs(timer) : timer.durationMs) / 60000)} min`;
    document.getElementById("pomodoro-state-label").textContent = timer.status === "running"
      ? (mode.study ? "Sessão em andamento" : "Pausa em andamento")
      : timer.status === "paused" ? "Sessão pausada" : "Pronto para começar";
    document.getElementById("pomodoro-subject-summary").textContent = timer.subject || "Sem matéria";
    document.getElementById("pomodoro-content-summary").textContent = timer.content
      ? `${timer.content} · ${timer.contentType}` : "Escolha um assunto ou comece livremente.";

    const startButton = document.getElementById("pomodoro-start");
    const startText = timer.status === "running" ? "Pausar" : timer.status === "paused" ? "Continuar" : "Iniciar";
    const startIcon = timer.status === "running"
      ? `<path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor"/>`
      : `<path d="m9 6 10 6-10 6V6Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>`;
    startButton.querySelector("svg").innerHTML = startIcon;
    startButton.querySelector("span").textContent = startText;
    startButton.setAttribute("aria-label", `${startText} temporizador`);
    document.getElementById("pomodoro-finish").hidden = timer.status === "idle";

    document.querySelectorAll("[data-pomodoro-mode]").forEach((button) => {
      const selectedMode = button.dataset.pomodoroMode;
      const selected = timer.mode === selectedMode;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
      const duration = selectedMode === "free" ? "Sem limite" : `${timer.settings.durations[selectedMode]} min`;
      button.querySelector("small").textContent = duration;
    });
    document.querySelectorAll("[data-pomodoro-accent]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.pomodoroAccent === timer.settings.accent));
    });
  }

  function studyStreak() {
    const dates = new Set(data.sessions.filter((session) => studySeconds(session) > 0).map((session) => session.date));
    let cursor = today();
    if (!dates.has(cursor)) cursor = shiftDate(cursor, -1);
    let count = 0;
    while (dates.has(cursor)) {
      count += 1;
      cursor = shiftDate(cursor, -1);
    }
    return count;
  }

  function renderPomodoroStats() {
    const todayKey = today();
    const todaySeconds = data.sessions.filter((session) => session.date === todayKey)
      .reduce((sum, session) => sum + studySeconds(session), 0);
    const weekSeconds = data.sessions.filter((session) => thisWeek(session.date))
      .reduce((sum, session) => sum + studySeconds(session), 0);
    const completedSessions = data.sessions.filter((session) =>
      studySeconds(session) > 0 && session.status !== "interrupted"
    ).length;
    document.getElementById("pomodoro-today-time").textContent = secondsLabel(todaySeconds);
    document.getElementById("pomodoro-week-time").textContent = secondsLabel(weekSeconds);
    document.getElementById("pomodoro-sessions-count").textContent = completedSessions;
    document.getElementById("pomodoro-streak").textContent = studyStreak();

    const days = Array.from({ length: 7 }, (_, index) => shiftDate(todayKey, index - 6));
    const entries = days.map((date) => ({
      date,
      seconds: data.sessions.filter((session) => session.date === date)
        .reduce((sum, session) => sum + studySeconds(session), 0)
    }));
    const maximum = Math.max(0, ...entries.map((entry) => entry.seconds));
    document.getElementById("pomodoro-week-chart").innerHTML = entries.map((entry) => {
      const label = dateFromKey(entry.date).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
      const height = maximum ? Math.max(4, entry.seconds / maximum * 100) : 0;
      return `<div class="pomodoro-week-column" title="${formatDate(entry.date)} · ${secondsLabel(entry.seconds)}">
        <strong>${entry.seconds ? secondsLabel(entry.seconds) : "—"}</strong><span class="pomodoro-week-bar"><i style="height:${height}%"></i></span>
        <small>${escapeHtml(label)}</small>
      </div>`;
    }).join("");
  }

  function showPomodoroFeedback(message, completed) {
    const feedback = document.getElementById("pomodoro-feedback");
    const panel = document.getElementById("pomodoro-card");
    if (feedback) {
      window.clearTimeout(pomodoroNoticeTimer);
      feedback.textContent = message;
      feedback.hidden = false;
      pomodoroNoticeTimer = window.setTimeout(() => {
        feedback.hidden = true;
        feedback.textContent = "";
      }, 5200);
    } else {
      showStorageStatus(message, false);
    }
    if (completed && panel) {
      panel.classList.remove("pomodoro-complete");
      void panel.offsetWidth;
      panel.classList.add("pomodoro-complete");
      window.setTimeout(() => panel.classList.remove("pomodoro-complete"), 1200);
    }
  }

  function playPomodoroSound() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      showStorageStatus("Este navegador não oferece suporte ao aviso sonoro do temporizador.", true);
      return;
    }
    const context = new AudioContextConstructor();
    context.resume().then(() => {
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(660, context.currentTime);
      oscillator.frequency.setValueAtTime(880, context.currentTime + 0.16);
      volume.gain.setValueAtTime(0.0001, context.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.13, context.currentTime + 0.025);
      volume.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.55);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.56);
      oscillator.addEventListener("ended", () => context.close());
    }).catch((error) => {
      showStorageStatus(`Não foi possível reproduzir o aviso sonoro: ${error.message}`, true);
      context.close();
    });
  }

  function sendPomodoroNotification(timer, seconds) {
    if (!timer.settings.notificationsEnabled) return;
    if (!("Notification" in window)) {
      showStorageStatus("Este navegador não oferece suporte a notificações. O aviso visual continua ativo.", true);
      return;
    }
    if (window.Notification.permission !== "granted") {
      showStorageStatus("A permissão para notificações não está disponível. O aviso visual continua ativo.", true);
      return;
    }
    try {
      new window.Notification(timer.mode === "shortBreak" || timer.mode === "longBreak" ? "Pausa concluída" : "Sessão concluída", {
        body: `${timer.mode === "shortBreak" || timer.mode === "longBreak" ? "Seu descanso terminou." : `${secondsLabel(seconds)} de estudo registrados.`} Volte ao painel quando quiser.`,
        tag: "mayanne-linda-pomodoro"
      });
    } catch (error) {
      showStorageStatus(`Não foi possível exibir a notificação: ${error.message}`, true);
    }
  }

  function freshPomodoroState(timer, mode) {
    const durationMs = pomodoroDurationMs(timer, mode);
    return {
      ...timer,
      mode,
      status: "idle",
      durationMs,
      remainingMs: durationMs,
      elapsedMs: 0,
      startedAt: null,
      endsAt: null,
      sessionStartedAt: null
    };
  }

  function addPomodoroRecord(target, timer, seconds, status) {
    const isStudy = POMODORO_MODES[timer.mode].study;
    const startDate = timer.sessionStartedAt || timer.startedAt || Date.now();
    target.sessions.push({
      id: makeId(),
      subject: isStudy ? (timer.subject || "Sem matéria") : "Pausa",
      type: "Pomodoro",
      date: dateKey(new Date(startDate)),
      minutes: Math.round(seconds / 60),
      durationSeconds: seconds,
      questions: 0,
      correct: 0,
      notes: "",
      source: "pomodoro",
      mode: timer.mode,
      modeLabel: POMODORO_MODES[timer.mode].label,
      content: isStudy ? timer.content : "",
      contentType: isStudy ? timer.contentType : "",
      status,
      isStudy
    });
  }

  function finishPomodoro(completed, options) {
    const timer = data.pomodoro;
    if (timer.status === "idle") return false;
    const settings = options || {};
    const elapsedMs = pomodoroElapsedMs(timer, Date.now());
    const elapsedSeconds = Math.floor(elapsedMs / 1000);
    const reachedDuration = timer.mode !== "free" && elapsedMs >= timer.durationMs;
    const didComplete = completed || reachedDuration;
    const shouldSave = elapsedSeconds > 0 && (didComplete || timer.settings.saveInterrupted);
    const saved = update((next) => {
      if (shouldSave) addPomodoroRecord(next, timer, elapsedSeconds, didComplete ? "completed" : "interrupted");
      next.pomodoro = freshPomodoroState(next.pomodoro, settings.nextMode || timer.mode);
    });
    if (!saved) return false;
    startPomodoroHeartbeat();

    if (settings.silent) return true;
    if (didComplete && elapsedSeconds > 0) {
      const isStudy = POMODORO_MODES[timer.mode].study;
      showPomodoroFeedback(isStudy
        ? `Sessão concluída. ${secondsLabel(elapsedSeconds)} de estudo já entrou no seu histórico.`
        : "Pausa concluída. Respire fundo e volte ao foco quando estiver pronta.", true);
      if (timer.settings.soundEnabled) playPomodoroSound();
      sendPomodoroNotification(timer, elapsedSeconds);
    } else if (shouldSave) {
      showPomodoroFeedback(`Sessão interrompida. ${secondsLabel(elapsedSeconds)} foram salvos como tempo parcial.`, false);
    } else if (settings.reset) {
      showPomodoroFeedback("Temporizador reiniciado. O tempo parcial não foi salvo conforme suas configurações.", false);
    } else if (elapsedSeconds > 0) {
      showPomodoroFeedback("Sessão encerrada sem ser contabilizada. Ative o histórico parcial nas configurações para salvar interrupções.", false);
    } else {
      showPomodoroFeedback("Sessão encerrada antes de registrar tempo de estudo.", false);
    }
    return true;
  }

  function startPomodoroHeartbeat() {
    window.clearInterval(pomodoroHeartbeat);
    if (!data.pomodoro || data.pomodoro.status !== "running") return;
    const delay = page === "dashboard" ? 250 : 1000;
    pomodoroHeartbeat = window.setInterval(() => {
      const timer = data.pomodoro;
      if (timer.status !== "running") {
        window.clearInterval(pomodoroHeartbeat);
        return;
      }
      if (timer.mode !== "free" && pomodoroRemainingMs(timer, Date.now()) <= 0) {
        finishPomodoro(true);
      } else if (page === "dashboard") {
        renderPomodoro();
      }
    }, delay);
  }

  function startOrPausePomodoro() {
    const timer = data.pomodoro;
    const now = Date.now();
    if (timer.status === "running") {
      const remainingMs = pomodoroRemainingMs(timer, now);
      if (timer.mode !== "free" && remainingMs <= 0) {
        finishPomodoro(true);
        return;
      }
      const elapsedMs = pomodoroElapsedMs(timer, now);
      const saved = update((next) => {
        next.pomodoro.status = "paused";
        next.pomodoro.elapsedMs = elapsedMs;
        next.pomodoro.remainingMs = remainingMs;
        next.pomodoro.startedAt = null;
        next.pomodoro.endsAt = null;
      });
      if (saved) startPomodoroHeartbeat();
      return;
    }

    const remainingMs = timer.status === "paused" ? timer.remainingMs : pomodoroDurationMs(timer);
    if (timer.mode !== "free" && remainingMs <= 0) {
      finishPomodoro(true);
      return;
    }
    const saved = update((next) => {
      const current = next.pomodoro;
      const startingFresh = current.status === "idle";
      current.status = "running";
      if (startingFresh) current.durationMs = pomodoroDurationMs(current);
      current.remainingMs = current.mode === "free" ? 0 : remainingMs;
      current.startedAt = now;
      current.endsAt = current.mode === "free" ? null : now + remainingMs;
      if (!current.sessionStartedAt) current.sessionStartedAt = now;
    });
    if (saved) startPomodoroHeartbeat();
  }

  function resetPomodoro() {
    const timer = data.pomodoro;
    const elapsedMs = pomodoroElapsedMs(timer, Date.now());
    if (timer.status !== "idle" && elapsedMs > 0 &&
      !window.confirm("Reiniciar o temporizador? O tempo parcial só será guardado se essa opção estiver ativada.")) return;
    if (timer.status !== "idle") {
      finishPomodoro(false, { reset: true });
      return;
    }
    update((next) => { next.pomodoro = freshPomodoroState(next.pomodoro, next.pomodoro.mode); });
    startPomodoroHeartbeat();
  }

  function changePomodoroMode(mode) {
    if (!Object.prototype.hasOwnProperty.call(POMODORO_MODES, mode) || data.pomodoro.mode === mode) return;
    const timer = data.pomodoro;
    if (timer.status !== "idle") {
      if (!window.confirm("Trocar de modalidade e encerrar esta sessão? O tempo parcial seguirá suas configurações de histórico.")) return;
      if (timer.mode !== "free" && pomodoroRemainingMs(timer, Date.now()) <= 0) {
        finishPomodoro(true, { nextMode: mode, silent: true });
      } else {
        finishPomodoro(false, { nextMode: mode, silent: true });
      }
      return;
    }
    update((next) => { next.pomodoro = freshPomodoroState(next.pomodoro, mode); });
  }

  function reconcilePomodoro() {
    const timer = data.pomodoro;
    if (timer.status === "running" && timer.mode !== "free" && pomodoroRemainingMs(timer, Date.now()) <= 0) {
      finishPomodoro(true);
    } else {
      renderPomodoro();
      startPomodoroHeartbeat();
    }
  }

  function renderDashboard() {
    const completed = checklistTopics.filter((topic) => topicState(topic.id).done).length;
    const total = checklistTopics.length;
    const progress = percent(completed, total);
    const totalSeconds = data.sessions.reduce((sum, session) => sum + studySeconds(session), 0);
    document.getElementById("dashboard-completed").textContent = completed;
    document.getElementById("dashboard-total").textContent = `de ${total} conteúdos`;
    document.getElementById("dashboard-progress").textContent = `${progress}%`;
    document.getElementById("dashboard-progress-bar").style.width = `${progress}%`;
    document.getElementById("dashboard-time").textContent = secondsLabel(totalSeconds);

    const upcoming = [...data.reviews].filter((review) => !review.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4);
    const reviewsList = document.getElementById("dashboard-reviews");
    reviewsList.innerHTML = upcoming.length ? upcoming.map((review) => `
      <article class="compact-row"><div><strong>${escapeHtml(review.topic)}</strong><span>${escapeHtml(review.subject)}</span></div><time>${formatDate(review.dueDate)}</time></article>
    `).join("") : `<p class="empty-note compact-empty">Nenhuma revisão pendente. <a href="revisoes.html">Agende uma revisão.</a></p>`;

    const recent = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    const activitiesList = document.getElementById("dashboard-activities");
    activitiesList.innerHTML = recent.length ? recent.map((session) => `
      <article class="compact-row"><div><strong>${escapeHtml(session.subject)}</strong><span>${escapeHtml(session.source === "pomodoro" ? `Pomodoro · ${session.modeLabel || session.type}` : session.type)} · ${secondsLabel(sessionDurationSeconds(session))}</span></div><time>${formatDate(session.date)}</time></article>
    `).join("") : `<p class="empty-note compact-empty">Ainda sem atividades. <a href="desempenho.html">Registre seu primeiro estudo.</a></p>`;
    renderPomodoroOptions();
    renderPomodoro();
    renderPomodoroStats();
  }

  const subjectColors = {
    "Matemática": "#f39a3f",
    "Biologia": "#54b875",
    "Química": "#9a72d6",
    "Física": "#df6670",
    "Linguagens": "#e0b94f",
    "Humanas": "#4d86d8",
    "Redação": "#43b7b4"
  };
  const subjectPalette = Object.values(subjectColors);

  function subjectColor(subject) {
    if (subjectColors[subject]) return subjectColors[subject];
    let hash = 0;
    for (const character of String(subject)) hash = (hash * 31 + character.charCodeAt(0)) | 0;
    return subjectPalette[Math.abs(hash) % subjectPalette.length];
  }

  function dateFromKey(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function mondayOf(dateString) {
    const date = dateFromKey(dateString);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return dateKey(date);
  }

  function shiftDate(dateString, amount) {
    const date = dateFromKey(dateString);
    date.setDate(date.getDate() + amount);
    return dateKey(date);
  }

  function availabilityMinutes(dateString) {
    const dayIndex = dateFromKey(dateString).getDay();
    return Number(data.planning.availability[dayIndex] || 0);
  }

  function plannedMinutes(dateString) {
    return data.planning.activities
      .filter((activity) => activity.date === dateString)
      .reduce((sum, activity) => sum + Number(activity.duration || 0), 0);
  }

  function dayActivities(dateString) {
    return data.planning.activities
      .filter((activity) => activity.date === dateString)
      .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
  }

  function filteredDayActivities(dateString) {
    const status = document.getElementById("planning-status-filter")?.value || "all";
    const type = document.getElementById("planning-type-filter")?.value || "all";
    const area = document.getElementById("planning-area-filter")?.value || "all";
    return dayActivities(dateString).filter((activity) =>
      (status === "all" || (status === "done" ? activity.done : !activity.done)) &&
      (type === "all" || (activity.activityType || "study") === type) &&
      (area === "all" || subjectArea(activity.subject) === area)
    );
  }

  function subjectArea(subject) {
    if (subject === "Matemática") return "Exatas";
    if (["Biologia", "Química", "Física"].includes(subject)) return "Natureza";
    if (subject === "Humanas") return "Humanas";
    if (subject === "Redação") return "Redação";
    return "Linguagens";
  }

  function planningActivityColor(activity) {
    if (activity.activityType === "review") return "#8757d9";
    if (activity.activityType === "simulado") return "#ed7443";
    return subjectColor(activity.subject);
  }

  function getStreak() {
    const completedKeys = new Set();
    const dateSet = new Set(data.planning.activities.map((activity) => activity.date));
    dateSet.forEach((dateString) => {
      const activities = dayActivities(dateString);
      if (activities.length && activities.every((activity) => activity.done)) completedKeys.add(dateString);
    });
    (data.planning.protectedDates || []).forEach((dateString) => completedKeys.add(dateString));

    let cursor = today();
    if (!completedKeys.has(cursor)) cursor = shiftDate(cursor, -1);
    let current = 0;
    while (completedKeys.has(cursor)) {
      current += 1;
      cursor = shiftDate(cursor, -1);
    }

    let best = 0;
    let running = 0;
    let previous = "";
    [...completedKeys].sort().forEach((dateString) => {
      running = previous && shiftDate(previous, 1) === dateString ? running + 1 : 1;
      best = Math.max(best, running);
      previous = dateString;
    });
    return { current, best, completedKeys };
  }

  function renderPlanningAvailability() {
    const names = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const grid = document.getElementById("availability-grid");
    if (!grid) return;
    const availability = availabilityDraft || data.planning.availability;
    grid.innerHTML = names.map((name, index) => {
      const minutes = Number(availability[index] || 0);
      return `<article class="availability-card"><strong>${name}</strong><div class="availability-control"><button type="button" data-availability-adjust="-30" data-day-index="${index}" aria-label="Diminuir ${name}">−</button><span>${minutesLabel(minutes)}</span><button type="button" data-availability-adjust="30" data-day-index="${index}" aria-label="Aumentar ${name}">+</button></div></article>`;
    }).join("");
    const total = availability.reduce((sum, minutes) => sum + Number(minutes || 0), 0);
    document.getElementById("availability-total").textContent = minutesLabel(total);
    const finishButton = document.getElementById("finish-routine");
    if (finishButton) finishButton.textContent = routineEditing ? "Salvar disponibilidade →" : "Continuar para o planejamento →";
    const cancelButton = document.getElementById("cancel-routine-edit");
    if (cancelButton) cancelButton.hidden = !routineEditing;
  }

  function renderPlanningActivityCard(activity) {
    const color = planningActivityColor(activity);
    const overdue = !activity.done && activity.date < today();
    const activityType = activity.activityType || "study";
    const typeLabel = activityType === "review" ? "Revisão" : activityType === "simulado" ? "Simulado" : activity.subject;
    return `<article class="activity-card ${activity.done ? "done" : ""} ${overdue ? "overdue" : ""}" data-activity-id="${escapeHtml(activity.id)}" draggable="true" style="--subject-color:${color};--area-color:${subjectColor(activity.subject)}" tabindex="0" aria-label="Ver atividade: ${escapeHtml(activity.content)}">
      <div class="activity-card-head">
        <label><input type="checkbox" data-planning-toggle="${escapeHtml(activity.id)}" ${activity.done ? "checked" : ""}><strong class="activity-content">${escapeHtml(activity.content)}</strong></label>
        <div class="activity-actions"><button type="button" data-action="edit-planning" data-id="${escapeHtml(activity.id)}" aria-label="Editar atividade">✎</button><button type="button" data-action="delete-planning" data-id="${escapeHtml(activity.id)}" aria-label="Excluir atividade">×</button></div>
      </div>
      <span>${activity.time ? escapeHtml(activity.time) + " · " : ""}${minutesLabel(Number(activity.duration))}</span>
      <span class="activity-subject"><span class="subject-area-tag">${escapeHtml(subjectArea(activity.subject))}</span><span class="activity-type-tag">${escapeHtml(typeLabel)}</span>${overdue ? " · Atrasada" : activity.done ? " · Concluída" : " · Pendente"}</span>
    </article>`;
  }

  function renderWeeklyCalendar() {
    const start = mondayOf(data.planning.anchorDate);
    const periodEnd = shiftDate(start, 6);
    const labels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const periodStartDate = dateFromKey(start);
    document.getElementById("planning-period").textContent =
      `${periodStartDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – ${dateFromKey(periodEnd).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}`;
    const calendar = document.getElementById("weekly-calendar");
    calendar.innerHTML = labels.map((label, index) => {
      const dateString = shiftDate(start, index);
      const date = dateFromKey(dateString);
      const activities = dayActivities(dateString);
      const visibleActivities = filteredDayActivities(dateString);
      const planned = plannedMinutes(dateString);
      const available = availabilityMinutes(dateString);
      const completed = activities.filter((activity) => activity.done).length;
      const status = !activities.length ? "empty" : completed === activities.length ? "complete" : completed ? "partial" : "pending";
      const dayColor = activities.length ? `--day-color:${planningActivityColor(activities[0])}` : "";
      return `<section class="week-day ${dateString === today() ? "today" : ""} ${status}" data-day-date="${dateString}" style="${dayColor}">
        <div class="week-day-head"><div><strong>${label}</strong><span>${String(date.getDate()).padStart(2, "0")}</span></div><div class="day-capacity ${planned > available ? "over" : ""}">${minutesLabel(planned)}<br>/${minutesLabel(available)}</div></div>
        ${visibleActivities.map(renderPlanningActivityCard).join("") || `<span class="activity-subject no-activities">${activities.length ? "Sem resultados" : "Sem atividades"}</span>`}
        <button type="button" class="day-add-button" data-add-date="${dateString}" aria-label="Adicionar atividade em ${label} ${date.getDate()}">+ Adicionar</button>
      </section>`;
    }).join("");
  }

  function renderMonthlyCalendar() {
    const anchor = dateFromKey(data.planning.anchorDate);
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    document.getElementById("planning-period").textContent =
      anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (letter) => letter.toUpperCase());
    const first = new Date(year, month, 1, 12);
    const gridStart = new Date(year, month, 1 - ((first.getDay() + 6) % 7), 12);
    const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    let markup = `<div class="month-weekdays">${weekdays.map((day) => `<span>${day}</span>`).join("")}</div><div class="month-grid">`;
    for (let index = 0; index < 42; index += 1) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      const dateString = dateKey(date);
      const activities = dayActivities(dateString);
      const visibleActivities = filteredDayActivities(dateString);
      const completed = activities.filter((activity) => activity.done).length;
      const status = !activities.length ? "empty" : completed === activities.length ? "complete" : completed ? "partial" : "pending";
      const dayColor = activities.length ? `--day-color:${planningActivityColor(activities[0])}` : "";
      const pills = visibleActivities.slice(0, 2).map((activity) =>
        `<span class="month-task-pill ${activity.done ? "done" : ""} ${activity.activityType === "review" ? "review" : activity.activityType === "simulado" ? "simulado" : ""}" data-activity-id="${escapeHtml(activity.id)}" draggable="true" style="--subject-color:${planningActivityColor(activity)};--area-color:${subjectColor(activity.subject)}" title="${escapeHtml(activity.content)}">${escapeHtml(activity.content)}</span>`
      ).join("");
      const ariaStatus = status === "empty" ? "sem atividades" : status === "complete" ? "concluído" : status === "partial" ? "parcialmente concluído" : "pendente";
      const remaining = visibleActivities.length - Math.min(visibleActivities.length, 2);
      markup += `<div class="month-day ${date.getMonth() !== month ? "outside" : ""} ${dateString === today() ? "today" : ""} ${status}" style="${dayColor}" data-month-date="${dateString}" role="button" tabindex="0" aria-label="${formatDate(dateString)}, ${ariaStatus}">
        <strong class="month-day-number">${date.getDate()}</strong><div class="month-task-pills">${pills}${remaining > 0 ? `<span class="month-day-count">+${remaining} mais</span>` : ""}</div>${activities.length ? `<span class="month-day-count">${completed}/${activities.length} concluídas</span>` : ""}
      </div>`;
    }
    markup += "</div>";
    document.getElementById("monthly-calendar").innerHTML = markup;
  }

  function renderPlanningMetrics() {
    const todayActivities = dayActivities(today());
    const todayDone = todayActivities.filter((activity) => activity.done).length;
    document.getElementById("today-progress-count").textContent = `${todayDone} / ${todayActivities.length}`;
    document.getElementById("today-progress-bar").style.width = `${percent(todayDone, todayActivities.length)}%`;

    const start = mondayOf(today());
    const weekKeys = Array.from({ length: 7 }, (_, index) => shiftDate(start, index));
    const weekActivities = weekKeys.flatMap((dateString) => dayActivities(dateString));
    const weekDone = weekActivities.filter((activity) => activity.done).length;
    document.getElementById("week-progress-percent").textContent = `${percent(weekDone, weekActivities.length)}%`;
    document.getElementById("week-progress-count").textContent = `${weekDone} de ${weekActivities.length} finalizadas`;
    document.getElementById("week-progress-bar").style.width = `${percent(weekDone, weekActivities.length)}%`;

    const streak = getStreak();
    document.getElementById("streak-current").textContent = streak.current;
    document.getElementById("streak-best").textContent = streak.best;
    document.getElementById("streak-day-label").textContent = streak.current === 1 ? "dia" : "dias";
    document.getElementById("streak-best-label").textContent = streak.best === 1 ? "dia" : "dias";
    document.getElementById("streak-shields").textContent = data.planning.streakShields;
    const streakCard = document.querySelector(".streak-metric");
    const level = streak.current >= 30 ? "legendary" : streak.current >= 15 ? "intense" : streak.current >= 4 ? "vibrant" : "spark";
    streakCard.dataset.level = level;
    document.getElementById("streak-level").textContent = ({
      spark: streak.current ? "Faísca em crescimento · 1–3 dias" : "Acenda a primeira chama",
      vibrant: "Chama vibrante · 4–14 dias",
      intense: "Chama intensa · 15–29 dias",
      legendary: "Nível lendário · 30+ dias"
    })[level];
    const yesterday = shiftDate(today(), -1);
    const shieldButton = document.getElementById("use-streak-shield");
    shieldButton.hidden = false;
    shieldButton.disabled = !data.planning.streakShields || streak.completedKeys.has(yesterday);
    shieldButton.textContent = streak.completedKeys.has(yesterday)
      ? "Sequência de ontem segura"
      : data.planning.streakShields
        ? `Proteger ontem · ${data.planning.streakShields} ${data.planning.streakShields === 1 ? "escudo" : "escudos"}`
        : "Ganhe escudos ao cumprir a meta semanal";
    shieldButton.title = data.planning.streakShields
      ? "Usa um escudo para cobrir ontem e preservar a sequência."
      : "Você ganha um escudo ao cumprir sua meta semanal de estudos.";
    const history = Array.from({ length: 7 }, (_, index) => shiftDate(today(), index - 6));
    document.getElementById("streak-history").innerHTML = history.map((dateString) => {
      const activities = dayActivities(dateString);
      const isToday = dateString === today();
      const isProtected = (data.planning.protectedDates || []).includes(dateString);
      const isDone = streak.completedKeys.has(dateString) && !isProtected;
      const state = isProtected ? "protected" : isToday
        ? !activities.length ? "today-empty" : activities.every((activity) => activity.done) ? "today-done" : "today-pending"
        : !activities.length ? "no-activity" : isDone ? "done" : "missed";
      const stateLabel = state === "protected" ? "protegido por escudo" : state === "today-empty"
        ? "hoje, sem atividade programada" : state === "today-done"
        ? "hoje, concluído" : state === "today-pending"
        ? (activities.some((activity) => activity.done) ? "hoje, em andamento" : "hoje, ainda por concluir")
        : state === "no-activity" ? "sem atividade programada" : state === "done" ? "concluído" : "dia falhado";
      const weekday = dateFromKey(dateString).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
      return `<span class="streak-history-day" title="${weekday}, ${formatDate(dateString)}: ${stateLabel}" aria-label="${weekday}, ${formatDate(dateString)}: ${stateLabel}"><span class="streak-day ${state} ${isToday ? "today" : ""}"></span><span class="streak-weekday">${weekday}</span></span>`;
    }).join("");
  }

  function renderPlanning() {
    if (!data.planning) return;
    const setup = document.getElementById("routine-setup");
    const workspace = document.getElementById("planner-workspace");
    if (setup) setup.hidden = data.planning.setupComplete;
    if (workspace) workspace.hidden = !data.planning.setupComplete;
    renderPlanningAvailability();
    if (!data.planning.setupComplete) return;

    const goalInput = document.querySelector("#weekly-goal-form [name='weeklyGoal']");
    if (goalInput) goalInput.value = data.weeklyGoal || "";
    const totalSeconds = data.sessions.filter((session) => thisWeek(session.date)).reduce((sum, session) => sum + studySeconds(session), 0);
    const goalMinutes = Number(data.weeklyGoal || 0) * 60;
    document.getElementById("weekly-progress-label").textContent = `${secondsLabel(totalSeconds)} / ${data.weeklyGoal || 0}h`;
    document.getElementById("weekly-progress-bar").style.width = `${Math.min(percent(totalSeconds / 60, goalMinutes), 100)}%`;

    const list = document.getElementById("cycle-list");
    if (list) {
      const empty = document.getElementById("cycle-empty");
      empty.hidden = data.cycle.length > 0;
      list.innerHTML = data.cycle.map((item, index) => `
        <article class="cycle-record ${item.done ? "is-done" : ""}">
          <label class="cycle-check"><input type="checkbox" data-cycle-toggle="${escapeHtml(item.id)}" ${item.done ? "checked" : ""}><span class="step-number">${index + 1}</span><strong>${escapeHtml(item.subject)}</strong></label>
          <span class="cycle-duration">${minutesLabel(Number(item.minutes))}</span>
          <div class="record-actions">
            <button type="button" class="icon-button" data-action="cycle-up" data-id="${escapeHtml(item.id)}" aria-label="Mover ${escapeHtml(item.subject)} para cima" ${index === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="icon-button" data-action="cycle-down" data-id="${escapeHtml(item.id)}" aria-label="Mover ${escapeHtml(item.subject)} para baixo" ${index === data.cycle.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="text-button" data-action="edit-cycle" data-id="${escapeHtml(item.id)}">Editar</button>
            <button type="button" class="text-button danger" data-action="delete-cycle" data-id="${escapeHtml(item.id)}">Excluir</button>
          </div>
        </article>
      `).join("");
    }

    const restoreButton = document.getElementById("restore-planning");
    if (restoreButton) restoreButton.hidden = !data.planning.previous;

    document.querySelectorAll("[data-planning-view]").forEach((button) => {
      button.classList.toggle("active", button.dataset.planningView === data.planning.view);
    });
    document.getElementById("weekly-calendar").hidden = data.planning.view !== "weekly";
    document.getElementById("monthly-calendar").hidden = data.planning.view !== "monthly";
    renderPlanningMetrics();
    if (data.planning.view === "monthly") renderMonthlyCalendar();
    else renderWeeklyCalendar();
    const monthlyPanel = document.getElementById("monthly-day-panel");
    if (monthlyPanel && !monthlyPanel.hidden && data.planning.selectedMonthDate) {
      renderMonthlyDayPanel(data.planning.selectedMonthDate);
    }
  }

  function renderMonthlyDayPanel(dateString) {
    const panel = document.getElementById("monthly-day-panel");
    const activities = filteredDayActivities(dateString);
    document.getElementById("monthly-day-title").textContent = formatDate(dateString);
    document.getElementById("monthly-day-list").innerHTML = activities.length
      ? activities.map((activity) => `<article class="monthly-day-item ${activity.done ? "done" : ""} ${!activity.done && activity.date < today() ? "overdue" : ""}" data-activity-id="${escapeHtml(activity.id)}" tabindex="0" style="--subject-color:${planningActivityColor(activity)};--area-color:${subjectColor(activity.subject)}">
          <input type="checkbox" data-planning-toggle="${escapeHtml(activity.id)}" ${activity.done ? "checked" : ""}>
          <div><strong>${escapeHtml(activity.content)}</strong><span><span class="subject-area-tag">${escapeHtml(subjectArea(activity.subject))}</span> ${activity.activityType === "review" ? "· Revisão · " : activity.activityType === "simulado" ? "· Simulado · " : `· ${escapeHtml(activity.subject)} · `}${activity.time ? escapeHtml(activity.time) + " · " : ""}${minutesLabel(Number(activity.duration))}${!activity.done && activity.date < today() ? " · Atrasada" : activity.done ? " · Concluída" : " · Pendente"}</span></div>
          <div class="activity-actions"><button type="button" data-action="edit-planning" data-id="${escapeHtml(activity.id)}" aria-label="Editar">✎</button><button type="button" data-action="delete-planning" data-id="${escapeHtml(activity.id)}" aria-label="Excluir">×</button></div>
        </article>`).join("")
      : `<p class="empty-note">Nenhuma atividade neste dia.</p>`;
    document.getElementById("monthly-day-list").insertAdjacentHTML("beforeend", `<button type="button" class="day-add-button panel-add" data-add-date="${dateString}">+ Adicionar atividade</button>`);
    panel.hidden = false;
  }

  function reviewFrequencyLabel(review) {
    if (review.frequency === "weekly") return `Semanal · ${review.weekdayName}`;
    return `Após ${review.frequency} ${Number(review.frequency) === 1 ? "dia" : "dias"}`;
  }

  function renderReviews() {
    const selected = document.getElementById("review-filter").value;
    const reviews = [...data.reviews].filter((item) => selected === "all" || (selected === "done" ? item.done : !item.done))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const list = document.getElementById("reviews-list");
    const empty = document.getElementById("reviews-empty");
    empty.hidden = reviews.length > 0;
    empty.textContent = data.reviews.length ? "Nenhuma revisão corresponde a este filtro." : "Nenhuma revisão nesta lista ainda. Agende a primeira acima.";
    list.innerHTML = reviews.map((review) => `
      <article class="agenda-row review-row ${review.done ? "is-done" : ""}">
        <label class="review-check"><input type="checkbox" data-review-toggle="${escapeHtml(review.id)}" ${review.done ? "checked" : ""} aria-label="${review.done ? "Reabrir" : "Concluir"} revisão de ${escapeHtml(review.topic)}"></label>
        <div class="agenda-main"><strong>${escapeHtml(review.topic)}</strong><span>${escapeHtml(review.subject)} · ${reviewFrequencyLabel(review)}</span>${review.notes ? `<p>${escapeHtml(review.notes)}</p>` : ""}</div>
        <div class="agenda-date"><small>${review.done ? "Concluída" : "Revisar em"}</small><time>${formatDate(review.dueDate)}</time></div>
        <div class="record-actions"><button type="button" class="text-button" data-action="edit-review" data-id="${escapeHtml(review.id)}">Editar</button><button type="button" class="text-button danger" data-action="delete-review" data-id="${escapeHtml(review.id)}">Excluir</button></div>
      </article>
    `).join("");
  }

  function studyPeriodInfo() {
    const anchor = dateFromKey(studyChartAnchor);
    let start;
    let end;
    let label;
    if (studyChartRange === "day") {
      start = studyChartAnchor;
      end = shiftDate(start, 1);
      label = `Dia · ${formatDate(start)}`;
    } else if (studyChartRange === "week") {
      start = mondayOf(studyChartAnchor);
      end = shiftDate(start, 7);
      label = `Semana · ${formatDate(start)} – ${formatDate(shiftDate(end, -1))}`;
    } else if (studyChartRange === "month") {
      start = dateKey(new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12));
      end = dateKey(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1, 12));
      label = anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
      label = `Mês · ${label.charAt(0).toUpperCase()}${label.slice(1)}`;
    } else if (studyChartRange === "year") {
      start = dateKey(new Date(anchor.getFullYear(), 0, 1, 12));
      end = dateKey(new Date(anchor.getFullYear() + 1, 0, 1, 12));
      label = `Ano · ${anchor.getFullYear()}`;
    } else {
      label = "Todo o período";
    }
    return { start, end, label };
  }

  function selectStudyChartSubject(subject) {
    studyChartSelectedSubject = studyChartSelectedSubject === subject ? "" : subject;
    renderStudyChart();
  }

  function renderStudyChart() {
    const range = document.getElementById("study-period").value;
    studyChartRange = range;
    const period = studyPeriodInfo();
    const previous = document.getElementById("study-period-previous");
    const next = document.getElementById("study-period-next");
    previous.disabled = range === "all";
    next.disabled = range === "all";
    document.getElementById("study-chart-period").textContent = period.label;

    const minutesBySubject = new Map();
    data.sessions.forEach((session) => {
      if (range !== "all" && (session.date < period.start || session.date >= period.end)) return;
      const minutes = studySeconds(session) / 60;
      if (!minutes) return;
      const subject = String(session.subject || "Sem matéria");
      minutesBySubject.set(subject, (minutesBySubject.get(subject) || 0) + minutes);
    });
    studyChartEntries = [...minutesBySubject.entries()]
      .map(([subject, minutes]) => ({ subject, minutes, color: subjectColor(subject) }))
      .sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject, "pt-BR"));
    const total = studyChartEntries.reduce((sum, entry) => sum + entry.minutes, 0);
    const empty = studyChartEntries.length === 0;
    document.getElementById("study-chart-empty").hidden = !empty;
    document.getElementById("study-chart-visual").hidden = empty;
    document.getElementById("study-chart-total").textContent = minutesLabel(total);

    const svg = document.getElementById("study-pie-chart");
    if (studyChartEntries.length === 1) {
      const entry = studyChartEntries[0];
      svg.innerHTML = `<circle class="study-pie-slice ${studyChartSelectedSubject === entry.subject ? "selected" : ""}" cx="100" cy="100" r="88" fill="${entry.color}" data-chart-subject="${escapeHtml(entry.subject)}" role="button" tabindex="0" aria-pressed="${studyChartSelectedSubject === entry.subject}" aria-label="${escapeHtml(entry.subject)}, ${minutesLabel(entry.minutes)}, ${percent(entry.minutes, total)}%"></circle><circle class="study-pie-hole" cx="100" cy="100" r="56"></circle>`;
    } else {
      let startAngle = -90;
      const slices = studyChartEntries.map((entry) => {
        const angle = entry.minutes / total * 360;
        const endAngle = startAngle + angle;
        const radians = (value) => value * Math.PI / 180;
        const startX = 100 + 88 * Math.cos(radians(startAngle));
        const startY = 100 + 88 * Math.sin(radians(startAngle));
        const endX = 100 + 88 * Math.cos(radians(endAngle));
        const endY = 100 + 88 * Math.sin(radians(endAngle));
        const path = `M 100 100 L ${startX.toFixed(3)} ${startY.toFixed(3)} A 88 88 0 ${angle > 180 ? 1 : 0} 1 ${endX.toFixed(3)} ${endY.toFixed(3)} Z`;
        const selected = studyChartSelectedSubject === entry.subject;
        startAngle = endAngle;
        return `<path class="study-pie-slice ${selected ? "selected" : ""}" d="${path}" fill="${entry.color}" data-chart-subject="${escapeHtml(entry.subject)}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="${escapeHtml(entry.subject)}, ${minutesLabel(entry.minutes)}, ${percent(entry.minutes, total)}%"></path>`;
      }).join("");
      svg.innerHTML = `${slices}<circle class="study-pie-hole" cx="100" cy="100" r="56"></circle>`;
    }
    svg.setAttribute("aria-label", `Distribuição do tempo no período: ${period.label}`);
    document.getElementById("study-chart-legend").innerHTML = studyChartEntries.map((entry) => {
      const selected = studyChartSelectedSubject === entry.subject;
      return `<button type="button" class="study-chart-legend-item ${selected ? "selected" : ""}" style="--subject-color:${entry.color}" data-chart-subject="${escapeHtml(entry.subject)}" aria-pressed="${selected}">
        <span class="study-chart-swatch"></span><span class="study-chart-subject">${escapeHtml(entry.subject)}</span><strong>${minutesLabel(entry.minutes)}</strong><small>${percent(entry.minutes, total)}%</small>
      </button>`;
    }).join("");

    const selectedEntry = studyChartEntries.find((entry) => entry.subject === studyChartSelectedSubject);
    if (!selectedEntry) studyChartSelectedSubject = "";
    document.getElementById("study-chart-selection").textContent = selectedEntry
      ? `${selectedEntry.subject}: ${minutesLabel(selectedEntry.minutes)} · ${percent(selectedEntry.minutes, total)}% do período.`
      : "Selecione uma fatia para ver o tempo da matéria.";
  }

  function renderPerformance() {
    const totalQuestions = data.sessions.reduce((sum, session) => sum + Number(session.questions || 0), 0);
    const totalCorrect = data.sessions.reduce((sum, session) => sum + Number(session.correct || 0), 0);
    const totalSeconds = data.sessions.reduce((sum, session) => sum + studySeconds(session), 0);
    document.getElementById("accuracy-average").textContent = `${percent(totalCorrect, totalQuestions)}%`;
    document.getElementById("questions-total").textContent = totalQuestions;
    document.getElementById("performance-time").textContent = secondsLabel(totalSeconds);
    renderStudyChart();

    const filter = document.getElementById("session-filter").value;
    const sessions = [...data.sessions].filter((session) => filter === "all" || session.type === filter)
      .sort((a, b) => b.date.localeCompare(a.date));
    document.getElementById("sessions-empty").hidden = sessions.length > 0;
    document.getElementById("session-history").innerHTML = sessions.map((session) => `
      <tr>
        <td>${formatDate(session.date)}</td><td><strong>${escapeHtml(session.subject)}</strong>${session.content ? `<small class="table-note">${escapeHtml(session.content)} · ${escapeHtml(session.contentType || "Conteúdo")}</small>` : ""}${session.status === "interrupted" ? `<small class="table-note">Sessão interrompida · tempo parcial</small>` : ""}${session.notes ? `<small class="table-note">${escapeHtml(session.notes)}</small>` : ""}</td>
        <td>${escapeHtml(session.source === "pomodoro" ? `${session.modeLabel || "Pomodoro"}${session.contentType ? ` · ${session.contentType}` : ""}` : session.type)}</td><td>${secondsLabel(sessionDurationSeconds(session))}</td><td>${Number(session.questions || 0)}</td><td>${Number(session.correct || 0)}</td>
        <td>${session.questions ? `${percent(Number(session.correct), Number(session.questions))}%` : "—"}</td>
        <td class="table-actions"><button type="button" class="text-button" data-action="edit-session" data-id="${escapeHtml(session.id)}">Editar</button><button type="button" class="text-button danger" data-action="delete-session" data-id="${escapeHtml(session.id)}">Excluir</button></td>
      </tr>
    `).join("");

    const minutesByType = data.sessions.reduce((totals, session) => {
      if (!studySeconds(session)) return totals;
      totals[session.type] = (totals[session.type] || 0) + studySeconds(session) / 60;
      return totals;
    }, {});
    const types = Object.entries(minutesByType);
    const totalByType = types.reduce((sum, [, minutes]) => sum + minutes, 0);
    document.getElementById("study-type-summary").innerHTML = types.length ? types.map(([type, minutes]) => {
      const share = percent(minutes, totalByType);
      return `<div class="progress-item"><div class="progress-meta"><span>${escapeHtml(type)}</span><strong>${share}% · ${minutesLabel(minutes)}</strong></div><div class="track"><div class="fill ${type === "Exercícios" ? "blue" : ""}" style="width:${share}%"></div></div></div>`;
    }).join("") : `<p class="empty-note">A distribuição aparece depois que você registrar uma sessão.</p>`;
  }

  function renderInformation() {
    const filter = document.getElementById("information-filter");
    const currentValue = filter.value;
    const categories = [...new Set(data.information.map((item) => item.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    filter.innerHTML = `<option value="all">Todas</option>${categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}`;
    filter.value = categories.includes(currentValue) ? currentValue : "all";
    const records = [...data.information].filter((item) => filter.value === "all" || item.category === filter.value)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    document.getElementById("information-empty").hidden = records.length > 0;
    document.getElementById("information-list").innerHTML = records.map((item) => `
      <article class="information-card">
        <div class="information-card-head"><span class="chapter-label lilac">${escapeHtml(item.category)}</span><time>${formatDate(item.updatedAt)}</time></div>
        <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.content).replace(/\n/g, "<br>")}</p>
        <div class="record-actions"><button type="button" class="text-button" data-action="edit-information" data-id="${escapeHtml(item.id)}">Editar</button><button type="button" class="text-button danger" data-action="delete-information" data-id="${escapeHtml(item.id)}">Excluir</button></div>
      </article>
    `).join("");
  }

  const checklistAreaThemes = {
    "Matemática e suas Tecnologias": { color: "#4d86d8", art: "math" },
    "Ciências da Natureza e suas Tecnologias": { color: "#3d9b78", art: "nature" },
    "Ciências Humanas e suas Tecnologias": { color: "#b9875a", art: "humanities" },
    "Linguagens, Códigos e suas Tecnologias": { color: "#df6670", art: "languages" },
    "Redação": { color: "#d96fa8", art: "essay" }
  };
  const checklistSubjectColors = {
    "Matemática": "#4d86d8", "Biologia": "#54b875", "Química": "#f39a3f", "Física": "#df6670",
    "História": "#d4ad3f", "Sociologia": "#9a72d6", "Filosofia": "#b9875a", "Geografia": "#54b875",
    "Linguagens": "#df6670", "Redação": "#d96fa8"
  };

  function checklistArt(area) {
    const theme = checklistAreaThemes[area] || { color: "#4d86d8", art: "languages" };
    if (theme.art === "math") {
      return `<svg viewBox="0 0 180 108" fill="none" aria-hidden="true"><rect x="22" y="13" width="136" height="82" rx="18" fill="#dce8ff"/><circle cx="49" cy="36" r="13" fill="#fff"/><path d="M43 36h12m-6-6v12" stroke="#4d86d8" stroke-width="2.5" stroke-linecap="round"/><rect x="76" y="25" width="62" height="22" rx="7" fill="#fff"/><path d="M86 36h21m9 0h12" stroke="#a8bdea" stroke-width="3" stroke-linecap="round"/><rect x="38" y="59" width="29" height="23" rx="6" fill="#fff"/><path d="m47 70 5 5 9-11" stroke="#54b875" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="77" y="58" width="25" height="25" rx="7" fill="#8265d8"/><path d="M84 70h11m-5.5-5.5v11" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="111" y="58" width="26" height="25" rx="7" fill="#f3b84b"/><path d="M118 70h12" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="m29 19 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#df9ac1"/><circle cx="153" cy="78" r="7" fill="#efb2a1"/></svg>`;
    }
    if (theme.art === "nature") {
      return `<svg viewBox="0 0 180 108" fill="none" aria-hidden="true"><rect x="22" y="13" width="136" height="82" rx="18" fill="#e3f1e8"/><circle cx="145" cy="27" r="8" fill="#fff"/><path d="m145 21 1.5 4.5L151 27l-4.5 1.5L145 33l-1.5-4.5L139 27l4.5-1.5L145 21Z" fill="#f3b84b"/><path d="M57 28v15L42 72c-2.5 5.2 1.3 11 7 11h29c5.7 0 9.5-5.8 7-11L70 43V28" fill="#fff" stroke="#3d9b78" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="m48 68 8-15h14l8 15c1.7 3.4-.7 7-4.4 7H52.4c-3.7 0-6.1-3.6-4.4-7Z" fill="#f3b84b"/><path d="M57 28h13" stroke="#3d9b78" stroke-width="2.5" stroke-linecap="round"/><circle cx="58" cy="63" r="2" fill="#fff"/><circle cx="67" cy="59" r="2.5" fill="#fff"/><path d="M119 52c0-11 20-11 20 0s-20 11-20 0Z" stroke="#4d86d8" stroke-width="2.5"/><path d="M129 42c11 0 11 20 0 20s-11-20 0-20Z" stroke="#df6670" stroke-width="2.5"/><circle cx="129" cy="52" r="4" fill="#3d9b78"/><circle cx="119" cy="52" r="3" fill="#f39a3f"/><circle cx="139" cy="52" r="3" fill="#8265d8"/><path d="m33 37 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#df9ac1"/><circle cx="107" cy="78" r="4" fill="#54b875"/><path d="M107 74c-4-7-1-11 4-12 1 5 0 9-4 12Zm0 0c4-5 8-5 11-2-2 4-6 5-11 2Z" fill="#54b875"/></svg>`;
    }
    if (theme.art === "humanities") {
      return `<svg viewBox="0 0 180 108" fill="none" aria-hidden="true"><path d="M24 28c21-6 39-3 53 8v55c-14-11-32-14-53-8V28Zm132 0c-21-6-39-3-53 8v55c14-11 32-14 53-8V28Z" fill="#fff" stroke="#b9875a" stroke-width="2.5" stroke-linejoin="round"/><path d="M36 42c12-2 23 0 32 5m-32 8c12-2 23 0 32 5m44-18c9-5 20-7 32-5m-32 18c9-5 20-7 32-5" stroke="#d4ad3f" stroke-width="2.5" stroke-linecap="round"/><circle cx="89" cy="37" r="17" fill="#d9e8f4" stroke="#6b9eb6" stroke-width="2.5"/><path d="M72 37h34M89 20c-5 5-7 11-7 17s2 12 7 17m0-34c5 5 7 11 7 17s-2 12-7 17" stroke="#6b9eb6" stroke-width="1.8"/><path d="M69 89h43" stroke="#b9875a" stroke-width="3" stroke-linecap="round"/><circle cx="145" cy="17" r="5" fill="#d96fa8"/><path d="m34 15 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#df6670"/></svg>`;
    }
    if (theme.art === "languages") {
      return `<svg viewBox="0 0 180 108" fill="none" aria-hidden="true"><rect x="22" y="13" width="136" height="82" rx="18" fill="#f8e5e8"/><path d="M35 32h29a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H51l-9 8v-8h-7a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8Z" fill="#fff" stroke="#df6670" stroke-width="2.5" stroke-linejoin="round"/><circle cx="41" cy="47" r="2.5" fill="#df6670"/><circle cx="50" cy="47" r="2.5" fill="#d4ad3f"/><circle cx="59" cy="47" r="2.5" fill="#9a72d6"/><path d="M76 37c-8-5-17-6-27-4v39c10-2 19-1 27 4m0-39c8-5 17-6 27-4v39c-10-2-19-1-27 4m0-39v39" fill="#fff" stroke="#df6670" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M56 45c6-1 11 0 15 3m-15 8c6-1 11 0 15 3m10-14c4-3 9-4 15-3m-15 11c4-3 9-4 15-3" stroke="#e8a7b0" stroke-width="2.5" stroke-linecap="round"/><path d="m124 72 16-31c1.8-3.5 6-4.8 9.5-3 3.5 1.8 4.8 6 3 9.5l-16 31-14 8 1.5-14.5Z" fill="#f3b84b" stroke="#c88931" stroke-width="2" stroke-linejoin="round"/><path d="m124 72 12 6m4-37 10 5" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="m112 26 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#8265d8"/><circle cx="43" cy="82" r="4" fill="#54b875"/><path d="m103 77 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#df9ac1"/></svg>`;
    }
    if (theme.art === "essay") {
      return `<svg viewBox="0 0 180 108" fill="none" aria-hidden="true"><rect x="30" y="14" width="101" height="82" rx="13" fill="#fff" stroke="#e4bdd5" stroke-width="2.5"/><path d="M48 33h58M48 46h58M48 59h42M48 72h49" stroke="#e8dce6" stroke-width="3" stroke-linecap="round"/><path d="m117 75 29-40c3-4 9-5 13-2s5 9 2 13l-29 40-20 9 5-20Z" fill="#d96fa8"/><path d="m117 75 15 11m14-51 15 11" stroke="#9e557c" stroke-width="2.5" stroke-linecap="round"/><path d="m38 24 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#f3b84b"/><circle cx="41" cy="87" r="4" fill="#9a72d6"/><path d="M140 86c7 0 12 5 12 11" stroke="#d96fa8" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    return `<svg viewBox="0 0 160 108" fill="none" aria-hidden="true"><path d="M80 39c-12-10-28-13-48-10v48c20-3 36 0 48 10m0-48c12-10 28-13 48-10v48c-20-3-36 0-48 10m0-48v48" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M45 42c8 0 15 1 21 4m49-4c-8 0-15 1-21 4M45 53c8 0 15 1 21 4m49-4c-8 0-15 1-21 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m67 28 5-7 5 7m6-7v7m6-7v7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function checklistTopicMatches(topic, filter, query) {
    const done = topicState(topic.id).done;
    const matchesStatus = filter === "all" || (filter === "done" ? done : !done);
    const searchable = `${topic.title} ${topic.group} ${topic.subject} ${topic.area}`.toLocaleLowerCase("pt-BR");
    return matchesStatus && (!query || searchable.includes(query));
  }

  function checklistProgress(topics) {
    const completed = topics.filter((topic) => topicState(topic.id).done).length;
    return { completed, pending: topics.length - completed, total: topics.length, percent: percent(completed, topics.length) };
  }

  function checklistProgressMarkup(progress, accent) {
    return `<span class="checklist-progress-meter" role="progressbar" aria-label="Progresso: ${progress.percent}%" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}" style="--subject-accent:${accent}"><span style="width:${progress.percent}%"></span></span>`;
  }

  function showChecklistFeedback(message) {
    const feedback = document.getElementById("checklist-feedback");
    if (!feedback) return;
    window.clearTimeout(checklistFeedbackTimer);
    feedback.textContent = message;
    feedback.hidden = false;
    checklistFeedbackTimer = window.setTimeout(() => {
      feedback.hidden = true;
      feedback.textContent = "";
    }, 2800);
  }

  function renderChecklist() {
    const content = document.getElementById("checklist-content");
    [...content.querySelectorAll("details[data-panel-id]")].forEach((panel) => {
      if (panel.open) checklistOpenPanels.add(panel.dataset.panelId);
      else checklistOpenPanels.delete(panel.dataset.panelId);
    });

    const allProgress = checklistProgress(checklistTopics);
    document.getElementById("checklist-percent").textContent = `${allProgress.percent}%`;
    document.getElementById("checklist-progress-bar").style.width = `${allProgress.percent}%`;
    document.getElementById("checklist-completed").textContent = allProgress.completed;
    document.getElementById("checklist-pending").textContent = allProgress.pending;
    document.getElementById("checklist-total").textContent = allProgress.total;

    const areas = [...new Set(syllabus.map((item) => item.area))];
    const areaProgress = document.getElementById("area-progress");
    areaProgress.hidden = Boolean(checklistNavigation.area);
    document.querySelector(".checklist-area-heading").hidden = Boolean(checklistNavigation.area);
    areaProgress.innerHTML = areas.map((area, index) => {
      const topics = checklistTopics.filter((topic) => topic.area === area);
      const progress = checklistProgress(topics);
      const theme = checklistAreaThemes[area] || { color: "#4d86d8" };
      return `<button type="button" class="checklist-area-card" data-checklist-area="${escapeHtml(area)}" style="--area-accent:${theme.color}" aria-label="Abrir ${escapeHtml(area)}. ${progress.completed} de ${progress.total} conteúdos concluídos, ${progress.percent}%">
        <span class="checklist-area-art">${checklistArt(area)}</span>
        <span class="checklist-area-card-body">
          <span class="checklist-area-card-heading"><span><span class="checklist-card-kicker">ÁREA 0${index + 1}</span><strong>${escapeHtml(area)}</strong></span><span class="checklist-card-arrow" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-5-5 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
          <span class="checklist-area-progress-meta"><span>${progress.completed} de ${progress.total} conteúdos</span><strong>${progress.percent}%</strong></span>
          ${checklistProgressMarkup(progress, theme.color)}
          <span class="checklist-card-link">Explorar matérias <span aria-hidden="true">→</span></span>
        </span>
      </button>`;
    }).join("");

    const filter = document.getElementById("checklist-filter").value;
    const query = document.getElementById("checklist-search").value.trim().toLocaleLowerCase("pt-BR");
    const viewTitle = document.getElementById("checklist-view-title");
    const area = checklistNavigation.area;
    const subjectName = checklistNavigation.subject;
    viewTitle.textContent = subjectName ? `Conteúdos · ${subjectName}` : area ? `Matérias · ${area}` : "Explore as áreas para começar.";

    if (!area) {
      if (query || filter !== "all") {
        const matches = checklistTopics.filter((topic) => checklistTopicMatches(topic, filter, query));
        const resultList = matches.map((topic) => `
          <button type="button" class="checklist-global-result" data-checklist-open-topic="${escapeHtml(topic.id)}" style="--area-accent:${checklistAreaThemes[topic.area]?.color || "#8061d8"}">
            <span class="checklist-global-result-copy"><strong>${escapeHtml(topic.title)}</strong><small>${escapeHtml(topic.area)} · ${escapeHtml(topic.subject)} · ${escapeHtml(topic.group)}</small></span>
            <span class="checklist-global-result-arrow" aria-hidden="true">→</span>
          </button>
        `).join("");
        content.innerHTML = `<section class="checklist-global-results" aria-live="polite">
          <div class="checklist-global-results-heading"><h3>${query ? `Resultados para “${escapeHtml(document.getElementById("checklist-search").value.trim())}”` : "Conteúdos por status"}</h3><span>${matches.length} ${matches.length === 1 ? "assunto encontrado" : "assuntos encontrados"}</span></div>
          ${matches.length ? `<div class="checklist-global-result-list">${resultList}</div>` : `<p class="checklist-empty">Nenhum conteúdo encontrado. Tente outro termo ou ajuste o filtro.</p>`}
        </section>`;
      } else {
        content.innerHTML = `<div class="checklist-browse-prompt"><span class="checklist-prompt-icon" aria-hidden="true">✦</span><div><strong>Seu próximo passo começa por uma área.</strong><p>Toque em um card para explorar matérias e conteúdos, ou pesquise um assunto em todo o checklist.</p></div></div>`;
      }
      return;
    }

    const areaTopics = checklistTopics.filter((topic) => topic.area === area);
    const areaStats = checklistProgress(areaTopics);
    const areaTheme = checklistAreaThemes[area] || { color: "#4d86d8" };
    const subject = syllabus.find((item) => item.area === area && item.subject === subjectName);
    const viewedTopics = subject
      ? checklistTopics.filter((topic) => topic.area === area && topic.subject === subject.subject)
      : areaTopics;
    const viewStats = checklistProgress(viewedTopics);
    const backTarget = subject ? "subjects" : "areas";
    const backLabel = subject ? "Voltar às matérias" : "Voltar às áreas";
    const breadcrumb = `<nav class="checklist-breadcrumb" aria-label="Você está em">
      <button type="button" data-checklist-to="areas">Áreas</button><span aria-hidden="true">/</span>
      <button type="button" data-checklist-to="subjects">${escapeHtml(area)}</button>
      ${subject ? `<span aria-hidden="true">/</span><span aria-current="page">${escapeHtml(subject.subject)}</span>` : ""}
    </nav>`;
    const detailHero = `<div class="checklist-detail-hero" style="--area-accent:${areaTheme.color}">
      <div class="checklist-detail-copy"><button type="button" class="checklist-back-button" data-checklist-to="${backTarget}"><span aria-hidden="true">←</span>${backLabel}</button>
        <span class="checklist-card-kicker">${subject ? escapeHtml(area) : "ÁREA DO CONHECIMENTO"}</span>
        <h3>${escapeHtml(subject ? subject.subject : area)}</h3>
        <p>${subject ? `${viewStats.total} assuntos organizados para você estudar no seu ritmo.` : "Escolha uma matéria para explorar categorias e assuntos."}</p>
      </div>
      <div class="checklist-detail-progress"><div class="checklist-detail-percent"><strong>${viewStats.percent}%</strong><span>concluído</span></div>
        ${checklistProgressMarkup(viewStats, subject ? (checklistSubjectColors[subject.subject] || areaTheme.color) : areaTheme.color)}
        <p><strong>${viewStats.completed}</strong> estudados <span aria-hidden="true">·</span> <strong>${viewStats.pending}</strong> pendentes</p>
      </div>
    </div>`;

    if (!subject) {
      const subjects = syllabus.filter((item) => item.area === area);
      const subjectCards = subjects.map((item, index) => {
        const topics = checklistTopics.filter((topic) => topic.area === area && topic.subject === item.subject);
        const matches = topics.filter((topic) => checklistTopicMatches(topic, filter, query));
        if (!matches.length) return "";
        const progress = checklistProgress(topics);
        const accent = checklistSubjectColors[item.subject] || areaTheme.color;
        const countLabel = topics.length === 1 ? "assunto" : "assuntos";
        return `<button type="button" class="checklist-subject-card" data-checklist-subject="${escapeHtml(item.subject)}" style="--subject-accent:${accent}" aria-label="Abrir ${escapeHtml(item.subject)}. ${progress.completed} de ${progress.total} assuntos concluídos, ${progress.percent}%">
          <span class="checklist-subject-icon" aria-hidden="true">${escapeHtml(item.subject.charAt(0))}</span>
          <span class="checklist-subject-copy"><span class="checklist-card-kicker">MATÉRIA 0${index + 1}</span><strong>${escapeHtml(item.subject)}</strong><span>${progress.completed} de ${progress.total} ${countLabel}</span>${checklistProgressMarkup(progress, accent)}</span>
          <span class="checklist-card-arrow" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-5-5 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </button>`;
      }).join("");
      content.innerHTML = `${breadcrumb}${detailHero}<div class="checklist-subject-grid">${subjectCards}</div>${subjectCards ? "" : `<p class="checklist-empty">Nenhum conteúdo corresponde à busca ou ao filtro. Ajuste os critérios para ver as matérias.</p>`}`;
      return;
    }

    const accent = checklistSubjectColors[subject.subject] || areaTheme.color;
    const hasOpenSubjectCategory = subject.groups.some((group) =>
      checklistOpenPanels.has(`group-${slug(subject.subject)}-${slug(group.title)}`)
    );
    const categories = subject.groups.map((group) => {
      const groupTopics = checklistTopics.filter((topic) => topic.area === area && topic.subject === subject.subject && topic.group === group.title);
      const matchingTopics = groupTopics.filter((topic) => checklistTopicMatches(topic, filter, query));
      if (!matchingTopics.length) return "";
      const progress = checklistProgress(groupTopics);
      const panelId = `group-${slug(subject.subject)}-${slug(group.title)}`;
      const open = checklistOpenPanels.has(panelId) || Boolean(query) ||
        (!hasOpenSubjectCategory && group === subject.groups[0]);
      const topicCards = matchingTopics.map((topic) => {
        const status = topicState(topic.id);
        return `<article class="checklist-topic ${status.done ? "is-done" : ""}" style="--subject-accent:${accent}">
          <label class="checklist-topic-label"><input type="checkbox" data-checklist-toggle="${escapeHtml(topic.id)}" ${status.done ? "checked" : ""}><span class="checklist-custom-check" aria-hidden="true"><svg viewBox="0 0 18 18" fill="none"><path d="m3.5 9.2 3.4 3.4 7.6-7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <span class="checklist-topic-copy"><strong>${escapeHtml(topic.title)}</strong><small>${status.done ? "Assunto estudado" : "Toque para marcar como estudado"}</small></span>
            <span class="checklist-topic-state">${status.done ? "Concluído" : "Pendente"}</span>
          </label>
          <details class="checklist-topic-notes" data-panel-id="notes-${escapeHtml(topic.id)}" ${checklistOpenPanels.has(`notes-${topic.id}`) ? "open" : ""}>
            <summary><span aria-hidden="true">＋</span> Data de estudo e observações</summary>
            <div class="topic-fields"><label>Data em que estudou<input type="date" data-checklist-date="${escapeHtml(topic.id)}" value="${escapeHtml(status.studiedAt || "")}" ${status.done ? "" : "disabled"}></label>
              <label>Observações<textarea data-checklist-notes="${escapeHtml(topic.id)}" rows="2" maxlength="1000" placeholder="Anote pontos para retomar.">${escapeHtml(status.notes || "")}</textarea></label>
            </div>
          </details>
        </article>`;
      }).join("");
      return `<details class="checklist-category" data-panel-id="${escapeHtml(panelId)}" style="--subject-accent:${accent}" ${open ? "open" : ""}>
        <summary><span class="checklist-category-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M7 4.75h7.6L19 9.2v10.05H7zM14 4.9v4.7h4.7M10 13h6m-6 3.5h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <span class="checklist-category-copy"><strong>${escapeHtml(group.title)}</strong><span>${progress.completed} de ${progress.total} assuntos concluídos</span>${checklistProgressMarkup(progress, accent)}</span>
          <span class="checklist-category-count">${progress.completed}/${progress.total}<span class="checklist-category-chevron" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none"><path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
        </summary><div class="checklist-topic-list">${topicCards}</div>
      </details>`;
    }).join("");
    content.innerHTML = `${breadcrumb}${detailHero}<div class="checklist-category-list">${categories}</div>${categories ? "" : `<p class="checklist-empty">Nenhum assunto corresponde à busca ou ao filtro. Ajuste os critérios para continuar.</p>`}`;
  }

  function renderPage() {
    if (page === "dashboard") renderDashboard();
    if (page === "planning") renderPlanning();
    if (page === "reviews") renderReviews();
    if (page === "performance") renderPerformance();
    if (page === "information") renderInformation();
    if (page === "checklist") renderChecklist();
  }

  function editRecord(form, record, mapping) {
    for (const [field, value] of Object.entries(mapping(record))) {
      const input = form.elements.namedItem(field);
      if (input) input.value = value ?? "";
    }
    form.elements.namedItem("recordId").value = record.id;
    form.querySelector('[type="submit"]').textContent = "Salvar alterações →";
    form.querySelector('[data-action^="cancel-"]').hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.elements.namedItem(Object.keys(mapping(record))[0])?.focus();
  }

  function resetEdit(form) {
    form.reset();
    form.elements.namedItem("recordId").value = "";
    form.querySelector('[type="submit"]').textContent = form.dataset.defaultLabel || "Salvar →";
    form.querySelector('[data-action^="cancel-"]').hidden = true;
    if (form.id === "review-form") {
      form.elements.namedItem("studiedAt").value = today();
      updateReviewFields();
    }
    if (form.id === "session-form") {
      form.elements.namedItem("date").value = today();
    }
  }

  function handleCycleSubmit(form) {
    const subject = form.elements.namedItem("subject").value.trim();
    const minutes = Number(form.elements.namedItem("minutes").value);
    if (!subject || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return;
    const id = form.elements.namedItem("recordId").value;
    const saved = update((next) => {
      if (id) {
        const item = next.cycle.find((entry) => entry.id === id);
        if (item) Object.assign(item, { subject, minutes });
      } else {
        next.cycle.push({ id: makeId(), subject, minutes, done: false });
      }
    });
    if (saved) resetEdit(form);
  }

  function handleReviewSubmit(form) {
    const topic = form.elements.namedItem("topic").value.trim();
    const subject = form.elements.namedItem("subject").value.trim();
    const studiedAt = form.elements.namedItem("studiedAt").value;
    const frequency = form.elements.namedItem("frequency").value;
    const weekday = Number(form.elements.namedItem("weeklyDay").value);
    if (!topic || !subject || !studiedAt) return;
    const dueDate = frequency === "weekly" ? nextWeekday(studiedAt, weekday) : addDays(studiedAt, Number(frequency));
    const weekdayName = frequency === "weekly" ? form.elements.namedItem("weeklyDay").selectedOptions[0].textContent : "";
    const notes = form.elements.namedItem("notes").value.trim();
    const id = form.elements.namedItem("recordId").value;
    const saved = update((next) => {
      const record = { topic, subject, studiedAt, frequency, weekday, weekdayName, dueDate, notes };
      if (id) {
        const item = next.reviews.find((entry) => entry.id === id);
        if (item) Object.assign(item, record);
      } else {
        next.reviews.push({ id: makeId(), ...record, done: false });
      }
    });
    if (saved) resetEdit(form);
  }

  function handleSessionSubmit(form) {
    const subject = form.elements.namedItem("subject").value.trim();
    const type = form.elements.namedItem("type").value;
    const date = form.elements.namedItem("date").value;
    const minutes = Number(form.elements.namedItem("minutes").value);
    const questions = Number(form.elements.namedItem("questions").value || 0);
    const correct = Number(form.elements.namedItem("correct").value || 0);
    if (!subject || !date || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440 ||
      !Number.isInteger(questions) || questions < 0 || !Number.isInteger(correct) || correct < 0 || correct > questions) {
      showStorageStatus("Confira os dados: acertos não podem superar o número de questões.", true);
      return;
    }
    const record = {
      subject, type, date, minutes, durationSeconds: minutes * 60, questions, correct,
      notes: form.elements.namedItem("notes").value.trim()
    };
    const id = form.elements.namedItem("recordId").value;
    const saved = update((next) => {
      if (id) {
        const item = next.sessions.find((entry) => entry.id === id);
        if (item) Object.assign(item, record);
      } else {
        next.sessions.push({ id: makeId(), ...record });
      }
    });
    if (saved) resetEdit(form);
  }

  function handleInformationSubmit(form) {
    const title = form.elements.namedItem("title").value.trim();
    const category = form.elements.namedItem("category").value.trim();
    const content = form.elements.namedItem("content").value.trim();
    if (!title || !category || !content) return;
    const id = form.elements.namedItem("recordId").value;
    const saved = update((next) => {
      const item = id ? next.information.find((entry) => entry.id === id) : null;
      if (item) Object.assign(item, { title, category, content, updatedAt: today() });
      else next.information.push({ id: makeId(), title, category, content, updatedAt: today() });
    });
    if (saved) resetEdit(form);
  }

  function deleteRecord(collection, id, label) {
    if (!window.confirm(`Excluir ${label}? Esta ação não pode ser desfeita.`)) return;
    update((next) => {
      next[collection] = next[collection].filter((item) => item.id !== id);
    });
  }

  function handleAction(button) {
    const { action, id } = button.dataset;
    if (action === "cancel-cycle-edit") return resetEdit(document.getElementById("cycle-form"));
    if (action === "cancel-review-edit") return resetEdit(document.getElementById("review-form"));
    if (action === "cancel-session-edit") return resetEdit(document.getElementById("session-form"));
    if (action === "cancel-information-edit") return resetEdit(document.getElementById("information-form"));

    if (action === "edit-cycle") {
      const item = data.cycle.find((entry) => entry.id === id);
      if (item) editRecord(document.getElementById("cycle-form"), item, (record) => ({ subject: record.subject, minutes: record.minutes }));
    }
    if (action === "delete-cycle") deleteRecord("cycle", id, "esta etapa do ciclo");
    if (action === "cycle-up" || action === "cycle-down") {
      update((next) => {
        const index = next.cycle.findIndex((entry) => entry.id === id);
        const target = action === "cycle-up" ? index - 1 : index + 1;
        if (index >= 0 && target >= 0 && target < next.cycle.length) {
          [next.cycle[index], next.cycle[target]] = [next.cycle[target], next.cycle[index]];
        }
      });
    }
    if (action === "edit-review") {
      const item = data.reviews.find((entry) => entry.id === id);
      if (item) editRecord(document.getElementById("review-form"), item, (record) => ({
        topic: record.topic, subject: record.subject, studiedAt: record.studiedAt,
        frequency: record.frequency, weeklyDay: record.weekday, notes: record.notes
      }));
      updateReviewFields();
    }
    if (action === "delete-review") deleteRecord("reviews", id, "esta revisão");
    if (action === "edit-session") {
      const item = data.sessions.find((entry) => entry.id === id);
      if (item) editRecord(document.getElementById("session-form"), item, (record) => ({
        subject: record.subject, type: record.type, date: record.date, minutes: record.minutes,
        questions: record.questions, correct: record.correct, notes: record.notes
      }));
    }
    if (action === "delete-session") deleteRecord("sessions", id, "esta atividade");
    if (action === "edit-information") {
      const item = data.information.find((entry) => entry.id === id);
      if (item) editRecord(document.getElementById("information-form"), item, (record) => ({
        title: record.title, category: record.category, content: record.content
      }));
    }
    if (action === "delete-information") deleteRecord("information", id, "esta informação");
    if (action === "edit-planning") openPlanningModal(id);
    if (action === "delete-planning") {
      if (window.confirm("Excluir esta atividade do planejamento? Esta ação não pode ser desfeita.")) {
        update((next) => {
          next.planning.previous = {
            activities: JSON.parse(JSON.stringify(next.planning.activities)),
            availability: [...next.planning.availability]
          };
          next.planning.activities = next.planning.activities.filter((activity) => activity.id !== id);
        });
      }
    }
  }

  function shiftStudyChartPeriod(amount) {
    if (studyChartRange === "all") return;
    if (studyChartRange === "day") {
      studyChartAnchor = shiftDate(studyChartAnchor, amount);
    } else if (studyChartRange === "week") {
      studyChartAnchor = shiftDate(studyChartAnchor, amount * 7);
    } else {
      const anchor = dateFromKey(studyChartAnchor);
      const months = studyChartRange === "month" ? amount : 0;
      const years = studyChartRange === "year" ? amount : 0;
      studyChartAnchor = dateKey(new Date(anchor.getFullYear() + years, anchor.getMonth() + months, 1, 12));
    }
    studyChartSelectedSubject = "";
    renderStudyChart();
  }

  function updateReviewFields() {
    const form = document.getElementById("review-form");
    if (!form) return;
    const weekly = form.elements.namedItem("frequency").value === "weekly";
    form.querySelector(".weekly-day-field").hidden = !weekly;
    const studiedAt = form.elements.namedItem("studiedAt").value;
    const frequency = form.elements.namedItem("frequency").value;
    const preview = document.getElementById("review-date-preview");
    if (!studiedAt) {
      preview.textContent = "Informe quando estudou para calcular a data da revisão.";
      return;
    }
    const dueDate = weekly ? nextWeekday(studiedAt, Number(form.elements.namedItem("weeklyDay").value)) : addDays(studiedAt, Number(frequency));
    preview.textContent = `Próxima revisão: ${formatDate(dueDate)}.`;
  }

  function openPlanningModal(activityId) {
    const modal = document.getElementById("planning-modal");
    const form = document.getElementById("planning-activity-form");
    if (!modal || !form) return;
    form.reset();
    form.elements.namedItem("recordId").value = "";
    form.elements.namedItem("date").value = data.planning.view === "monthly"
      ? (document.querySelector(".month-day.today")?.dataset.monthDate || data.planning.anchorDate)
      : today();
    form.elements.namedItem("duration").value = "60";
    form.elements.namedItem("activityType").value = "study";
    document.getElementById("planning-modal-title").textContent = "Adicionar atividade";
    document.querySelector("#planning-modal .chapter-label").textContent = "Nova atividade";
    form.querySelector('[type="submit"]').textContent = "Salvar atividade →";
    document.getElementById("cancel-planning-edit").hidden = true;

    if (activityId) {
      const activity = data.planning.activities.find((item) => item.id === activityId);
      if (!activity) return;
      form.elements.namedItem("recordId").value = activity.id;
      form.elements.namedItem("subject").value = activity.subject;
      form.elements.namedItem("activityType").value = activity.activityType || "study";
      form.elements.namedItem("content").value = activity.content;
      form.elements.namedItem("date").value = activity.date;
      form.elements.namedItem("time").value = activity.time || "";
      form.elements.namedItem("duration").value = String(activity.duration);
      form.elements.namedItem("notes").value = activity.notes || "";
      document.getElementById("planning-modal-title").textContent = "Editar atividade";
      document.querySelector("#planning-modal .chapter-label").textContent = "Editar atividade";
      form.querySelector('[type="submit"]').textContent = "Salvar alterações →";
      document.getElementById("cancel-planning-edit").hidden = false;
    }
    modal.hidden = false;
    form.elements.namedItem("content").focus();
  }

  function closePlanningModal() {
    document.getElementById("planning-modal").hidden = true;
  }

  function showPlanningNotice(message, success) {
    const notice = document.getElementById("planner-notice");
    if (!notice) return;
    notice.textContent = message;
    notice.className = "planner-notice";
    void notice.offsetWidth;
    notice.className = `planner-notice show ${success ? "success" : ""}`;
  }

  function checkActivityOverload(form) {
    const date = form.elements.namedItem("date").value;
    const duration = Number(form.elements.namedItem("duration").value || 0);
    const id = form.elements.namedItem("recordId").value;
    if (!date) return;
    const others = data.planning.activities
      .filter((activity) => activity.date === date && activity.id !== id)
      .reduce((sum, activity) => sum + Number(activity.duration || 0), 0);
    const total = others + duration;
    const available = availabilityMinutes(date);
    const warning = document.getElementById("activity-overload-warning");
    if (total > available) {
      warning.hidden = false;
      warning.textContent = `Atenção: este dia ultrapassará sua disponibilidade em ${minutesLabel(total - available)} (${minutesLabel(total)} programados de ${minutesLabel(available)} disponíveis).`;
    } else {
      warning.hidden = true;
      warning.textContent = "";
    }
  }

  function setupPomodoroEvents() {
    const startButton = document.getElementById("pomodoro-start");
    startButton?.addEventListener("click", startOrPausePomodoro);
    document.getElementById("pomodoro-reset")?.addEventListener("click", resetPomodoro);
    document.getElementById("pomodoro-finish")?.addEventListener("click", () => {
      const current = data.pomodoro;
      const completed = current.mode === "free" ||
        (current.mode !== "free" && pomodoroElapsedMs(current, Date.now()) >= current.durationMs);
      if (!completed && !window.confirm("Encerrar esta sessão antes do tempo? Ela não será contada como concluída.")) return;
      finishPomodoro(completed);
    });
    document.querySelectorAll("[data-pomodoro-mode]").forEach((button) => {
      button.addEventListener("click", () => changePomodoroMode(button.dataset.pomodoroMode));
    });

    const editor = document.getElementById("pomodoro-session-form");
    const editButton = document.getElementById("pomodoro-edit-details");
    editButton?.addEventListener("click", () => {
      editor.hidden = !editor.hidden;
      editButton.setAttribute("aria-expanded", String(!editor.hidden));
      if (!editor.hidden) {
        renderPomodoroOptions();
        document.getElementById("pomodoro-subject").focus();
      }
    });
    document.getElementById("pomodoro-subject")?.addEventListener("change", renderPomodoroTopicOptions);
    editor?.addEventListener("submit", (event) => {
      event.preventDefault();
      const subject = document.getElementById("pomodoro-subject").value;
      const content = document.getElementById("pomodoro-content").value.trim();
      const contentType = document.getElementById("pomodoro-content-type").value;
      const saved = update((next) => {
        next.pomodoro.subject = subject;
        next.pomodoro.content = content;
        next.pomodoro.contentType = contentType;
      });
      if (saved) {
        editor.hidden = true;
        editButton.setAttribute("aria-expanded", "false");
        showPomodoroFeedback("Matéria e conteúdo da sessão atualizados.", false);
      }
    });

    const settingsDialog = document.getElementById("pomodoro-settings-dialog");
    const settingsForm = document.getElementById("pomodoro-settings-form");
    document.getElementById("pomodoro-settings-open")?.addEventListener("click", () => {
      const currentSettings = data.pomodoro.settings;
      document.getElementById("pomodoro-focus-minutes").value = currentSettings.durations.focus;
      document.getElementById("pomodoro-short-minutes").value = currentSettings.durations.shortBreak;
      document.getElementById("pomodoro-long-minutes").value = currentSettings.durations.longBreak;
      document.getElementById("pomodoro-sound-enabled").checked = currentSettings.soundEnabled;
      document.getElementById("pomodoro-notifications-enabled").checked = currentSettings.notificationsEnabled;
      document.getElementById("pomodoro-save-interrupted").checked = currentSettings.saveInterrupted;
      const permissionNote = document.getElementById("pomodoro-permission-note");
      permissionNote.textContent = !("Notification" in window)
        ? "Notificações não são compatíveis com este navegador."
        : currentSettings.notificationsEnabled && window.Notification.permission !== "granted"
          ? "Ative as notificações para receber avisos fora desta página."
          : "";
      settingsDialog.showModal();
    });
    settingsForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const settings = {
        durations: {
          focus: Number(document.getElementById("pomodoro-focus-minutes").value),
          shortBreak: Number(document.getElementById("pomodoro-short-minutes").value),
          longBreak: Number(document.getElementById("pomodoro-long-minutes").value)
        },
        soundEnabled: document.getElementById("pomodoro-sound-enabled").checked,
        notificationsEnabled: document.getElementById("pomodoro-notifications-enabled").checked,
        saveInterrupted: document.getElementById("pomodoro-save-interrupted").checked
      };
      const permissionNote = document.getElementById("pomodoro-permission-note");
      if (settings.notificationsEnabled && !("Notification" in window)) {
        settings.notificationsEnabled = false;
        document.getElementById("pomodoro-notifications-enabled").checked = false;
        permissionNote.textContent = "Notificações não são compatíveis com este navegador; o restante das configurações será salvo.";
      } else if (settings.notificationsEnabled && window.Notification.permission !== "granted") {
        try {
          const permission = await window.Notification.requestPermission();
          if (permission !== "granted") {
            settings.notificationsEnabled = false;
            document.getElementById("pomodoro-notifications-enabled").checked = false;
            permissionNote.textContent = "Permissão não concedida. O aviso visual continuará disponível.";
          } else {
            permissionNote.textContent = "Notificações ativadas.";
          }
        } catch (error) {
          settings.notificationsEnabled = false;
          document.getElementById("pomodoro-notifications-enabled").checked = false;
          permissionNote.textContent = `Não foi possível solicitar permissão: ${error.message}`;
        }
      }
      const saved = update((next) => {
        next.pomodoro.settings = { ...next.pomodoro.settings, ...settings };
        if (next.pomodoro.status === "idle") {
          next.pomodoro.durationMs = pomodoroDurationMs(next.pomodoro);
          next.pomodoro.remainingMs = next.pomodoro.durationMs;
        }
      });
      if (saved) {
        settingsDialog.close();
        startPomodoroHeartbeat();
      }
    });

    document.getElementById("pomodoro-customize")?.addEventListener("click", () => {
      document.getElementById("pomodoro-appearance-dialog").showModal();
    });
    document.querySelectorAll("[data-pomodoro-accent]").forEach((button) => {
      button.addEventListener("click", () => {
        const accent = button.dataset.pomodoroAccent;
        const saved = update((next) => { next.pomodoro.settings.accent = accent; });
        if (saved) document.getElementById("pomodoro-appearance-dialog").close();
      });
    });
    document.querySelectorAll("[data-pomodoro-dialog-close]").forEach((button) => {
      button.addEventListener("click", () => button.closest("dialog").close());
    });

    reconcilePomodoro();
    window.addEventListener("pageshow", () => {
      try {
        data = loadData();
        renderPage();
        reconcilePomodoro();
      } catch (error) {
        showStorageStatus(error.message, true);
      }
    });
    window.addEventListener("focus", reconcilePomodoro);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") reconcilePomodoro();
    });
    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY) return;
      try {
        data = loadData();
        renderPage();
        reconcilePomodoro();
      } catch (error) {
        showStorageStatus(error.message, true);
      }
    });
  }

  function setupEvents() {
    const masthead = document.querySelector(".masthead");
    const menuButton = document.querySelector(".menu-button");
    const menu = document.querySelector(".nav-menu");
    window.addEventListener("scroll", () => masthead.classList.toggle("scrolled", window.scrollY > 8));
    menuButton?.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("nav-open", open);
    });
    menu?.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        menu.classList.remove("open");
        menuButton?.setAttribute("aria-expanded", "false");
        document.body.classList.remove("nav-open");
      }
    });
    document.body.addEventListener("click", (event) => {
      if (event.target !== document.body || !document.body.classList.contains("nav-open")) return;
      menu.classList.remove("open");
      menuButton?.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth <= 1000) return;
      menu.classList.remove("open");
      menuButton?.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    });
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
    } else {
      document.querySelectorAll(".reveal").forEach((element) => element.classList.add("visible"));
    }

    document.getElementById("add-planning-activity")?.addEventListener("click", () => openPlanningModal());
    document.getElementById("planning-status-filter")?.addEventListener("change", renderPlanning);
    document.getElementById("planning-type-filter")?.addEventListener("change", renderPlanning);
    document.getElementById("planning-area-filter")?.addEventListener("change", renderPlanning);
    document.getElementById("use-streak-shield")?.addEventListener("click", () => {
      const yesterday = shiftDate(today(), -1);
      if (!data.planning.streakShields || getStreak().completedKeys.has(yesterday)) return;
      const saved = update((next) => {
        next.planning.streakShields -= 1;
        next.planning.protectedDates = [...new Set([...next.planning.protectedDates, yesterday])];
      });
      if (saved) showPlanningNotice("🛡️ Seu escudo protegeu ontem. A sequência continua acesa!", true);
    });
    document.addEventListener("dragstart", (event) => {
      if (page !== "planning") return;
      const activity = event.target.closest(".activity-card[data-activity-id],.month-task-pill[data-activity-id]");
      if (!activity) return;
      event.dataTransfer.setData("text/plain", activity.dataset.activityId);
      event.dataTransfer.effectAllowed = "move";
      activity.classList.add("dragging");
    });
    document.addEventListener("dragend", (event) => {
      event.target.closest("[data-activity-id]")?.classList.remove("dragging");
      document.querySelectorAll(".drop-target").forEach((element) => element.classList.remove("drop-target"));
    });
    document.addEventListener("dragover", (event) => {
      if (page !== "planning") return;
      const day = event.target.closest(".week-day[data-day-date],.month-day[data-month-date]");
      if (!day) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      day.classList.add("drop-target");
    });
    document.addEventListener("dragleave", (event) => {
      const day = event.target.closest(".week-day[data-day-date],.month-day[data-month-date]");
      if (day && !day.contains(event.relatedTarget)) day.classList.remove("drop-target");
    });
    document.addEventListener("drop", (event) => {
      if (page !== "planning") return;
      const day = event.target.closest(".week-day[data-day-date],.month-day[data-month-date]");
      if (!day) return;
      event.preventDefault();
      day.classList.remove("drop-target");
      const activityId = event.dataTransfer.getData("text/plain");
      const date = day.dataset.dayDate || day.dataset.monthDate;
      const activity = data.planning.activities.find((item) => item.id === activityId);
      if (!activity || activity.date === date) return;
      const previousDate = activity.date;
      const saved = update((next) => {
        next.planning.previous = {
          activities: JSON.parse(JSON.stringify(next.planning.activities)),
          availability: [...next.planning.availability]
        };
        const target = next.planning.activities.find((item) => item.id === activityId);
        if (target) target.date = date;
      });
      if (saved) showPlanningNotice(`Atividade movida de ${formatDate(previousDate)} para ${formatDate(date)}.`, true);
    });
    document.getElementById("close-planning-modal")?.addEventListener("click", closePlanningModal);
    document.getElementById("cancel-planning-edit")?.addEventListener("click", closePlanningModal);
    document.getElementById("planning-modal")?.addEventListener("click", (event) => {
      if (event.target.id === "planning-modal") closePlanningModal();
    });

    document.getElementById("planning-activity-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const content = form.elements.namedItem("content").value.trim();
      const date = form.elements.namedItem("date").value;
      const id = form.elements.namedItem("recordId").value;
      if (!content || !date) return;
      const activity = {
        subject: form.elements.namedItem("subject").value,
        activityType: form.elements.namedItem("activityType").value,
        content,
        date,
        time: form.elements.namedItem("time").value,
        duration: Number(form.elements.namedItem("duration").value),
        notes: form.elements.namedItem("notes").value.trim()
      };
      const saved = update((next) => {
        next.planning.previous = {
          activities: JSON.parse(JSON.stringify(next.planning.activities)),
          availability: [...next.planning.availability]
        };
        const existing = next.planning.activities.find((item) => item.id === id);
        if (existing) Object.assign(existing, activity);
        else next.planning.activities.push({ id: makeId(), done: false, ...activity });
      });
      if (saved) closePlanningModal();
    });

    document.getElementById("planning-activity-form")?.addEventListener("input", (event) => {
      checkActivityOverload(event.currentTarget);
    });
    document.getElementById("planning-activity-form")?.addEventListener("change", (event) => {
      checkActivityOverload(event.currentTarget);
    });

    document.getElementById("finish-routine")?.addEventListener("click", () => {
      const saved = update((next) => {
        if (availabilityDraft) {
          next.planning.previous = {
            activities: JSON.parse(JSON.stringify(next.planning.activities)),
            availability: [...next.planning.availability]
          };
          next.planning.availability = [...availabilityDraft];
        }
        next.planning.setupComplete = true;
      });
      if (!saved) return;
      availabilityDraft = null;
      routineEditing = false;
      renderPlanningAvailability();
    });
    document.getElementById("edit-routine")?.addEventListener("click", () => {
      availabilityDraft = [...data.planning.availability];
      routineEditing = true;
      document.getElementById("routine-setup").hidden = false;
      document.getElementById("planner-workspace").hidden = true;
      renderPlanningAvailability();
      document.getElementById("routine-setup").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    document.getElementById("cancel-routine-edit")?.addEventListener("click", () => {
      availabilityDraft = null;
      routineEditing = false;
      document.getElementById("routine-setup").hidden = true;
      document.getElementById("planner-workspace").hidden = false;
      renderPlanningAvailability();
    });
    document.getElementById("restore-planning")?.addEventListener("click", () => {
      if (!data.planning.previous || !window.confirm("Restaurar a versão anterior do planejamento? A versão atual ficará disponível para desfazer a restauração.")) return;
      update((next) => {
        const current = {
          activities: JSON.parse(JSON.stringify(next.planning.activities)),
          availability: [...next.planning.availability]
        };
        next.planning.activities = JSON.parse(JSON.stringify(next.planning.previous.activities));
        next.planning.availability = [...next.planning.previous.availability];
        next.planning.previous = current;
      });
    });

    document.querySelectorAll("[data-planning-view]").forEach((button) => {
      button.addEventListener("click", () => {
        update((next) => { next.planning.view = button.dataset.planningView; });
      });
    });
    document.getElementById("planning-today")?.addEventListener("click", () => {
      update((next) => { next.planning.anchorDate = today(); });
    });
    document.getElementById("previous-period")?.addEventListener("click", () => {
      update((next) => {
        next.planning.anchorDate = data.planning.view === "monthly"
          ? dateKey(new Date(dateFromKey(next.planning.anchorDate).getFullYear(), dateFromKey(next.planning.anchorDate).getMonth() - 1, 1, 12))
          : shiftDate(next.planning.anchorDate, -7);
      });
    });
    document.getElementById("next-period")?.addEventListener("click", () => {
      update((next) => {
        next.planning.anchorDate = data.planning.view === "monthly"
          ? dateKey(new Date(dateFromKey(next.planning.anchorDate).getFullYear(), dateFromKey(next.planning.anchorDate).getMonth() + 1, 1, 12))
          : shiftDate(next.planning.anchorDate, 7);
      });
    });

    document.getElementById("close-monthly-day")?.addEventListener("click", () => {
      document.getElementById("monthly-day-panel").hidden = true;
    });

    const weeklyGoalForm = document.getElementById("weekly-goal-form");
    weeklyGoalForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const hours = Number(weeklyGoalForm.elements.namedItem("weeklyGoal").value);
      if (!Number.isInteger(hours) || hours < 1 || hours > 168) return;
      update((next) => { next.weeklyGoal = hours; });
    });

    const cycleForm = document.getElementById("cycle-form");
    if (cycleForm) {
      cycleForm.dataset.defaultLabel = "Adicionar ao ciclo →";
      cycleForm.addEventListener("submit", (event) => {
        event.preventDefault();
        handleCycleSubmit(cycleForm);
      });
    }

    const reviewForm = document.getElementById("review-form");
    if (reviewForm) {
      reviewForm.dataset.defaultLabel = "Agendar revisão →";
      reviewForm.elements.namedItem("studiedAt").value = today();
      reviewForm.addEventListener("submit", (event) => {
        event.preventDefault();
        handleReviewSubmit(reviewForm);
      });
      reviewForm.addEventListener("input", updateReviewFields);
      reviewForm.addEventListener("change", updateReviewFields);
      updateReviewFields();
    }

    const sessionForm = document.getElementById("session-form");
    if (sessionForm) {
      sessionForm.dataset.defaultLabel = "Salvar atividade →";
      sessionForm.elements.namedItem("date").value = today();
      sessionForm.addEventListener("submit", (event) => {
        event.preventDefault();
        handleSessionSubmit(sessionForm);
      });
    }

    const informationForm = document.getElementById("information-form");
    if (informationForm) {
      informationForm.dataset.defaultLabel = "Salvar informação →";
      informationForm.addEventListener("submit", (event) => {
        event.preventDefault();
        handleInformationSubmit(informationForm);
      });
    }

    document.getElementById("review-filter")?.addEventListener("change", renderReviews);
    document.getElementById("session-filter")?.addEventListener("change", renderPerformance);
    document.getElementById("study-period")?.addEventListener("change", (event) => {
      studyChartRange = event.currentTarget.value;
      studyChartSelectedSubject = "";
      renderStudyChart();
    });
    document.getElementById("study-period-previous")?.addEventListener("click", () => shiftStudyChartPeriod(-1));
    document.getElementById("study-period-next")?.addEventListener("click", () => shiftStudyChartPeriod(1));
    document.getElementById("study-chart-visual")?.addEventListener("click", (event) => {
      const selected = event.target.closest("[data-chart-subject]");
      if (selected) selectStudyChartSubject(selected.dataset.chartSubject);
    });
    document.getElementById("study-chart-visual")?.addEventListener("keydown", (event) => {
      const selected = event.target.closest("[data-chart-subject]");
      if (selected && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        selectStudyChartSubject(selected.dataset.chartSubject);
      }
    });
    document.getElementById("information-filter")?.addEventListener("change", renderInformation);
    document.getElementById("checklist-filter")?.addEventListener("change", renderChecklist);
    document.getElementById("checklist-search")?.addEventListener("input", renderChecklist);

    document.addEventListener("click", (event) => {
      if (page === "checklist") {
        const searchResult = event.target.closest("[data-checklist-open-topic]");
        if (searchResult) {
          const topic = checklistTopics.find((item) => item.id === searchResult.dataset.checklistOpenTopic);
          if (!topic) return;
          checklistNavigation.area = topic.area;
          checklistNavigation.subject = topic.subject;
          checklistOpenPanels.add(`group-${slug(topic.subject)}-${slug(topic.group)}`);
          renderChecklist();
          document.getElementById("checklist-section").scrollIntoView({ behavior: "smooth", block: "start" });
          const topicCheckbox = [...document.querySelectorAll("[data-checklist-toggle]")].find((checkbox) =>
            checkbox.dataset.checklistToggle === topic.id
          );
          topicCheckbox?.closest(".checklist-topic")?.scrollIntoView({ behavior: "smooth", block: "center" });
          topicCheckbox?.focus({ preventScroll: true });
          return;
        }

        const areaCard = event.target.closest("[data-checklist-area]");
        if (areaCard) {
          checklistNavigation.area = areaCard.dataset.checklistArea;
          checklistNavigation.subject = "";
          renderChecklist();
          document.getElementById("checklist-section").scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }

        const subjectCard = event.target.closest("[data-checklist-subject]");
        if (subjectCard) {
          checklistNavigation.subject = subjectCard.dataset.checklistSubject;
          renderChecklist();
          document.getElementById("checklist-section").scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }

        const checklistRoute = event.target.closest("[data-checklist-to]");
        if (checklistRoute) {
          if (checklistRoute.dataset.checklistTo === "areas") {
            checklistNavigation.area = "";
            checklistNavigation.subject = "";
          } else if (checklistRoute.dataset.checklistTo === "subjects") {
            checklistNavigation.subject = "";
          }
          renderChecklist();
          document.getElementById("checklist-section").scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }

      const availabilityButton = event.target.closest("[data-availability-adjust]");
      if (availabilityButton) {
        const dayIndex = Number(availabilityButton.dataset.dayIndex);
        const adjustment = Number(availabilityButton.dataset.availabilityAdjust);
        if (availabilityDraft) {
          availabilityDraft[dayIndex] = Math.max(0, Math.min(24 * 60, Number(availabilityDraft[dayIndex] || 0) + adjustment));
          renderPlanningAvailability();
        } else {
          update((next) => {
            next.planning.availability[dayIndex] = Math.max(0, Math.min(24 * 60, Number(next.planning.availability[dayIndex] || 0) + adjustment));
          });
        }
        return;
      }

      const monthDay = event.target.closest("[data-month-date]");
      if (monthDay && page === "planning") {
        if (event.target.closest(".activity-actions, input, button")) return;
        const dateString = monthDay.dataset.monthDate;
        data.planning.selectedMonthDate = dateString;
        renderMonthlyDayPanel(dateString);
        return;
      }

      const activityCard = event.target.closest("[data-activity-id]");
      if (activityCard && !event.target.closest("button, input")) {
        openPlanningModal(activityCard.dataset.activityId);
        return;
      }

      const addDateButton = event.target.closest("[data-add-date]");
      if (addDateButton) {
        openPlanningModal();
        document.getElementById("planning-activity-form").elements.namedItem("date").value = addDateButton.dataset.addDate;
      }
    });

    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (button) handleAction(button);
    });

    document.addEventListener("keydown", (event) => {
      const monthDay = event.target.closest("[data-month-date]");
      if (monthDay && event.target === monthDay && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        data.planning.selectedMonthDate = monthDay.dataset.monthDate;
        renderMonthlyDayPanel(monthDay.dataset.monthDate);
        return;
      }
      const activityCard = event.target.closest("[data-activity-id]");
      if (activityCard && event.target === activityCard && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        openPlanningModal(activityCard.dataset.activityId);
      }
    });

    document.addEventListener("change", (event) => {
      const input = event.target;
      if (input.matches("[data-planning-toggle]")) {
        const id = input.dataset.planningToggle;
        const activity = data.planning.activities.find((item) => item.id === id);
        const firstOfDay = Boolean(activity && input.checked && !dayActivities(activity.date).some((item) => item.done));
        const saved = update((next) => {
          const target = next.planning.activities.find((item) => item.id === id);
          if (target) target.done = input.checked;
        });
        if (saved && activity && input.checked && firstOfDay) {
          showPlanningNotice("✨ Primeira atividade concluída! Um passo de cada vez — você está no caminho.", true);
        } else if (saved && activity && input.checked) {
          const completedDay = dayActivities(activity.date).every((item) => item.done);
          if (completedDay) showPlanningNotice("🔥 Dia concluído! Você está construindo sua consistência!", true);
        }
        if (saved && activity && !input.checked) {
          showPlanningNotice("A sequência do dia foi pausada. Retome as atividades pendentes quando puder.", false);
        }
        return;
      }
      if (input.matches("[data-checklist-toggle]")) {
        const id = input.dataset.checklistToggle;
        const topic = checklistTopics.find((item) => item.id === id);
        const groupTopics = topic
          ? checklistTopics.filter((item) => item.area === topic.area && item.subject === topic.subject && item.group === topic.group)
          : [];
        const wasComplete = groupTopics.length > 0 && groupTopics.every((item) => topicState(item.id).done);
        const saved = update((next) => {
          const previous = next.checklist[id] || { notes: "", studiedAt: "" };
          next.checklist[id] = { ...previous, done: input.checked, studiedAt: input.checked ? (previous.studiedAt || today()) : "" };
        });
        if (saved) {
          const nowComplete = groupTopics.length > 0 && groupTopics.every((item) => topicState(item.id).done);
          showChecklistFeedback(nowComplete && !wasComplete
            ? `Categoria concluída: ${topic.group}. Parabéns pelo avanço!`
            : input.checked ? "Assunto marcado como estudado." : "Assunto voltou para pendentes.");
        }
      }
      if (input.matches("[data-checklist-date]")) {
        const id = input.dataset.checklistDate;
        update((next) => { next.checklist[id] = { ...topicState(id), studiedAt: input.value }; }, false);
      }
      if (input.matches("[data-cycle-toggle]")) {
        const id = input.dataset.cycleToggle;
        update((next) => {
          const item = next.cycle.find((entry) => entry.id === id);
          if (item) item.done = input.checked;
        });
      }
      if (input.matches("[data-review-toggle]")) {
        const id = input.dataset.reviewToggle;
        update((next) => {
          const item = next.reviews.find((entry) => entry.id === id);
          if (!item) return;
          item.done = input.checked;
          if (item.done && item.frequency === "weekly") {
            next.reviews.push({
              ...item,
              id: makeId(),
              studiedAt: item.dueDate,
              dueDate: nextWeekday(item.dueDate, Number(item.weekday)),
              done: false
            });
          }
        });
      }
    });

    document.addEventListener("input", (event) => {
      const input = event.target;
      if (!input.matches("[data-checklist-notes]")) return;
      const id = input.dataset.checklistNotes;
      const notes = input.value;
      update((next) => { next.checklist[id] = { ...topicState(id), notes }; }, false);
    });

    setupPomodoroEvents();
  }

  setupTheme();
  try {
    if (!Array.isArray(syllabus) || !checklistTopics.length) throw new Error("A lista de conteúdos do checklist não foi carregada.");
    data = loadData();
  } catch (error) {
    showStorageStatus(error.message, true);
    return;
  }
  showStorageStatus("Os dados ficam salvos neste navegador e dispositivo.", false);
  setupEvents();
  renderPage();
})();
