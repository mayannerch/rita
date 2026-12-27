(() => {
  "use strict";

  const STORAGE_KEY = "mayanne-linda-study-data-v1";
  const THEME_KEY = "mayanne-linda-theme";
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
  let checklistRendered = false;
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
  }

  function slug(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function today() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function emptyData() {
    return {
      version: 1,
      checklist: {},
      weeklyGoal: 0,
      cycle: [],
      reviews: [],
      sessions: [],
      information: [],
      planning: {
        setupComplete: false,
        availability: [0, 0, 0, 0, 0, 0, 0],
        activities: [],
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
      parsed.planning.view = parsed.planning.view === "monthly" ? "monthly" : "weekly";
      parsed.planning.anchorDate = parsed.planning.anchorDate || today();
      if (!parsed.planning.previous || !Array.isArray(parsed.planning.previous.activities) ||
        !Array.isArray(parsed.planning.previous.availability)) delete parsed.planning.previous;
    }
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
    if (saveData(next)) {
      if (rerender !== false) renderPage();
      return true;
    }
    if (rerender !== false) renderPage();
    return false;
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

  function minutesLabel(minutes) {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return `${remainder} min`;
    return remainder ? `${hours}h ${remainder}min` : `${hours}h`;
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

  function renderDashboard() {
    const completed = checklistTopics.filter((topic) => topicState(topic.id).done).length;
    const total = checklistTopics.length;
    const progress = percent(completed, total);
    const totalMinutes = data.sessions.reduce((sum, session) => sum + Number(session.minutes || 0), 0);
    document.getElementById("dashboard-completed").textContent = completed;
    document.getElementById("dashboard-total").textContent = `de ${total} conteúdos`;
    document.getElementById("dashboard-progress").textContent = `${progress}%`;
    document.getElementById("dashboard-progress-bar").style.width = `${progress}%`;
    document.getElementById("dashboard-time").textContent = minutesLabel(totalMinutes);

    const upcoming = [...data.reviews].filter((review) => !review.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4);
    const reviewsList = document.getElementById("dashboard-reviews");
    reviewsList.innerHTML = upcoming.length ? upcoming.map((review) => `
      <article class="compact-row"><div><strong>${escapeHtml(review.topic)}</strong><span>${escapeHtml(review.subject)}</span></div><time>${formatDate(review.dueDate)}</time></article>
    `).join("") : `<p class="empty-note compact-empty">Nenhuma revisão pendente. <a href="revisoes.html">Agende uma revisão.</a></p>`;

    const recent = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    const activitiesList = document.getElementById("dashboard-activities");
    activitiesList.innerHTML = recent.length ? recent.map((session) => `
      <article class="compact-row"><div><strong>${escapeHtml(session.subject)}</strong><span>${escapeHtml(session.type)} · ${minutesLabel(Number(session.minutes))}</span></div><time>${formatDate(session.date)}</time></article>
    `).join("") : `<p class="empty-note compact-empty">Ainda sem atividades. <a href="desempenho.html">Registre seu primeiro estudo.</a></p>`;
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

  function getStreak() {
    const completedKeys = new Set();
    const dateSet = new Set(data.planning.activities.map((activity) => activity.date));
    dateSet.forEach((dateString) => {
      const activities = dayActivities(dateString);
      if (activities.length && activities.every((activity) => activity.done)) completedKeys.add(dateString);
    });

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
    const color = subjectColor(activity.subject);
    const overdue = !activity.done && activity.date < today();
    return `<article class="activity-card ${activity.done ? "done" : ""} ${overdue ? "overdue" : ""}" data-activity-id="${escapeHtml(activity.id)}" style="--subject-color:${color}" tabindex="0" aria-label="Ver atividade: ${escapeHtml(activity.content)}">
      <div class="activity-card-head">
        <label><input type="checkbox" data-planning-toggle="${escapeHtml(activity.id)}" ${activity.done ? "checked" : ""}><strong class="activity-content">${escapeHtml(activity.content)}</strong></label>
        <div class="activity-actions"><button type="button" data-action="edit-planning" data-id="${escapeHtml(activity.id)}" aria-label="Editar atividade">✎</button><button type="button" data-action="delete-planning" data-id="${escapeHtml(activity.id)}" aria-label="Excluir atividade">×</button></div>
      </div>
      <span>${activity.time ? escapeHtml(activity.time) + " · " : ""}${minutesLabel(Number(activity.duration))}</span>
      <span class="activity-subject">${escapeHtml(activity.subject)}${overdue ? " · Atrasada" : activity.done ? " · Concluída" : " · Pendente"}</span>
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
      const planned = plannedMinutes(dateString);
      const available = availabilityMinutes(dateString);
      const completed = activities.filter((activity) => activity.done).length;
      const status = !activities.length ? "empty" : completed === activities.length ? "complete" : completed ? "partial" : "pending";
      const dayColor = activities.length ? `--day-color:${subjectColor(activities[0].subject)}` : "";
      return `<section class="week-day ${dateString === today() ? "today" : ""} ${status}" style="${dayColor}">
        <div class="week-day-head"><div><strong>${label}</strong><span>${String(date.getDate()).padStart(2, "0")}</span></div><div class="day-capacity ${planned > available ? "over" : ""}">${minutesLabel(planned)}<br>/${minutesLabel(available)}</div></div>
        ${activities.map(renderPlanningActivityCard).join("") || `<span class="activity-subject no-activities">Sem atividades</span>`}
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
      const completed = activities.filter((activity) => activity.done).length;
      const status = !activities.length ? "empty" : completed === activities.length ? "complete" : completed ? "partial" : "pending";
      const dayColor = activities.length ? `--day-color:${subjectColor(activities[0].subject)}` : "";
      const dots = activities.slice(0, 8).map((activity) =>
        `<span class="month-dot ${activity.done ? "done" : ""}" style="--subject-color:${subjectColor(activity.subject)}" title="${escapeHtml(activity.subject)}"></span>`
      ).join("");
      const ariaStatus = status === "empty" ? "sem atividades" : status === "complete" ? "concluído" : status === "partial" ? "parcialmente concluído" : "pendente";
      markup += `<div class="month-day ${date.getMonth() !== month ? "outside" : ""} ${dateString === today() ? "today" : ""} ${status}" style="${dayColor}" data-month-date="${dateString}" role="button" tabindex="0" aria-label="${formatDate(dateString)}, ${ariaStatus}">
        <strong class="month-day-number">${date.getDate()}</strong><div class="month-dots">${dots}</div>${activities.length ? `<span class="month-day-count">${completed}/${activities.length} concluídas</span>` : ""}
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
    const history = Array.from({ length: 14 }, (_, index) => shiftDate(today(), index - 13));
    document.getElementById("streak-history").innerHTML = history.map((dateString) =>
      `<span class="streak-day ${streak.completedKeys.has(dateString) ? "done" : ""} ${dateString === today() ? "today" : ""}" title="${formatDate(dateString)}"></span>`
    ).join("");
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
    const totalMinutes = data.sessions.filter((session) => thisWeek(session.date)).reduce((sum, session) => sum + Number(session.minutes || 0), 0);
    const goalMinutes = Number(data.weeklyGoal || 0) * 60;
    document.getElementById("weekly-progress-label").textContent = `${minutesLabel(totalMinutes)} / ${data.weeklyGoal || 0}h`;
    document.getElementById("weekly-progress-bar").style.width = `${Math.min(percent(totalMinutes, goalMinutes), 100)}%`;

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
    const activities = dayActivities(dateString);
    document.getElementById("monthly-day-title").textContent = formatDate(dateString);
    document.getElementById("monthly-day-list").innerHTML = activities.length
      ? activities.map((activity) => `<article class="monthly-day-item ${activity.done ? "done" : ""} ${!activity.done && activity.date < today() ? "overdue" : ""}" data-activity-id="${escapeHtml(activity.id)}" tabindex="0" style="--subject-color:${subjectColor(activity.subject)}">
          <input type="checkbox" data-planning-toggle="${escapeHtml(activity.id)}" ${activity.done ? "checked" : ""}>
          <div><strong>${escapeHtml(activity.content)}</strong><span>${escapeHtml(activity.subject)} · ${activity.time ? escapeHtml(activity.time) + " · " : ""}${minutesLabel(Number(activity.duration))}${!activity.done && activity.date < today() ? " · Atrasada" : activity.done ? " · Concluída" : " · Pendente"}</span></div>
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
      const subject = String(session.subject || "Sem matéria");
      minutesBySubject.set(subject, (minutesBySubject.get(subject) || 0) + Number(session.minutes || 0));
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
    const totalMinutes = data.sessions.reduce((sum, session) => sum + Number(session.minutes || 0), 0);
    document.getElementById("accuracy-average").textContent = `${percent(totalCorrect, totalQuestions)}%`;
    document.getElementById("questions-total").textContent = totalQuestions;
    document.getElementById("performance-time").textContent = minutesLabel(totalMinutes);
    renderStudyChart();

    const filter = document.getElementById("session-filter").value;
    const sessions = [...data.sessions].filter((session) => filter === "all" || session.type === filter)
      .sort((a, b) => b.date.localeCompare(a.date));
    document.getElementById("sessions-empty").hidden = sessions.length > 0;
    document.getElementById("session-history").innerHTML = sessions.map((session) => `
      <tr>
        <td>${formatDate(session.date)}</td><td><strong>${escapeHtml(session.subject)}</strong>${session.notes ? `<small class="table-note">${escapeHtml(session.notes)}</small>` : ""}</td>
        <td>${escapeHtml(session.type)}</td><td>${minutesLabel(Number(session.minutes))}</td><td>${Number(session.questions || 0)}</td><td>${Number(session.correct || 0)}</td>
        <td>${session.questions ? `${percent(Number(session.correct), Number(session.questions))}%` : "—"}</td>
        <td class="table-actions"><button type="button" class="text-button" data-action="edit-session" data-id="${escapeHtml(session.id)}">Editar</button><button type="button" class="text-button danger" data-action="delete-session" data-id="${escapeHtml(session.id)}">Excluir</button></td>
      </tr>
    `).join("");

    const minutesByType = data.sessions.reduce((totals, session) => {
      totals[session.type] = (totals[session.type] || 0) + Number(session.minutes || 0);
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

  function renderChecklist() {
    const content = document.getElementById("checklist-content");
    const expandedPanels = new Set([...content.querySelectorAll("details[open]")].map((panel) => panel.dataset.panelId));
    const panelIsOpen = (id, defaultOpen) => checklistRendered ? expandedPanels.has(id) : defaultOpen;
    const doneCount = checklistTopics.filter((topic) => topicState(topic.id).done).length;
    const total = checklistTopics.length;
    const completedPercent = percent(doneCount, total);
    document.getElementById("checklist-percent").textContent = `${completedPercent}%`;
    document.getElementById("checklist-progress-bar").style.width = `${completedPercent}%`;
    document.getElementById("checklist-completed").textContent = doneCount;
    document.getElementById("checklist-pending").textContent = total - doneCount;
    document.getElementById("checklist-total").textContent = total;

    const areas = [...new Set(syllabus.map((item) => item.area))];
    document.getElementById("area-progress").innerHTML = areas.map((area) => {
      const topics = checklistTopics.filter((topic) => topic.area === area);
      const completed = topics.filter((topic) => topicState(topic.id).done).length;
      const areaPercent = percent(completed, topics.length);
      return `<article class="area-progress-card"><div class="progress-meta"><span>${escapeHtml(area)}</span><strong>${areaPercent}%</strong></div><div class="track"><div class="fill blue" style="width:${areaPercent}%"></div></div><small>${completed} de ${topics.length} conteúdos</small></article>`;
    }).join("");

    const filter = document.getElementById("checklist-filter").value;
    const query = document.getElementById("checklist-search").value.trim().toLocaleLowerCase("pt-BR");
    content.innerHTML = areas.map((area) => {
      const areaPanelId = `area-${slug(area)}`;
      const subjects = syllabus.filter((item) => item.area === area);
      const subjectMarkup = subjects.map((subject) => {
        const subjectPanelId = `subject-${slug(subject.subject)}`;
        const subjectTopics = checklistTopics.filter((topic) => topic.subject === subject.subject);
        const subjectDone = subjectTopics.filter((topic) => topicState(topic.id).done).length;
        const groupsMarkup = subject.groups.map((group) => {
          const groupTopics = group.topics.map((title, index) =>
            checklistTopics.find((topic) => topic.subject === subject.subject && topic.group === group.title && topic.title === title && topic.id.endsWith(`-${index + 1}`))
          ).filter((topic) => {
            if (!topic) return false;
            const status = topicState(topic.id);
            return (filter === "all" || (filter === "done" ? status.done : !status.done)) &&
              (!query || topic.title.toLocaleLowerCase("pt-BR").includes(query));
          });
          if (!groupTopics.length) return "";
          const groupPanelId = `group-${slug(subject.subject)}-${slug(group.title)}`;
          const groupDone = groupTopics.filter((topic) => topicState(topic.id).done).length;
          return `<details class="topic-group" data-panel-id="${groupPanelId}" ${panelIsOpen(groupPanelId, false) ? "open" : ""}><summary><span>${escapeHtml(group.title)}</span><small>${groupDone}/${groupTopics.length} · ${percent(groupDone, groupTopics.length)}%</small></summary><div class="topic-list">${groupTopics.map((topic) => {
            const status = topicState(topic.id);
            return `<article class="topic-row ${status.done ? "is-done" : ""}">
              <div class="topic-main"><label><input type="checkbox" data-checklist-toggle="${topic.id}" ${status.done ? "checked" : ""}><span>${escapeHtml(topic.title)}</span></label><span class="status-tag">${status.done ? "Concluído" : "Pendente"}</span></div>
              <details class="topic-details" data-panel-id="notes-${topic.id}" ${panelIsOpen(`notes-${topic.id}`, false) ? "open" : ""}><summary>Data de estudo e observações</summary><div class="topic-fields">
                <label>Data em que estudou<input type="date" data-checklist-date="${topic.id}" value="${escapeHtml(status.studiedAt || "")}" ${status.done ? "" : "disabled"}></label>
                <label>Observações<textarea data-checklist-notes="${topic.id}" rows="2" maxlength="1000" placeholder="Anote pontos para retomar.">${escapeHtml(status.notes || "")}</textarea></label>
              </div></details>
            </article>`;
          }).join("")}</div></details>`;
        }).join("");
        const visibleTopics = subject.groups.reduce((sum, group) => {
          return sum + group.topics.filter((title, index) => {
            const topic = checklistTopics.find((item) => item.subject === subject.subject && item.group === group.title && item.title === title && item.id.endsWith(`-${index + 1}`));
            if (!topic) return false;
            const status = topicState(topic.id);
            return (filter === "all" || (filter === "done" ? status.done : !status.done)) &&
              (!query || topic.title.toLocaleLowerCase("pt-BR").includes(query));
          }).length;
        }, 0);
        if (!visibleTopics) return "";
        return `<details class="subject-block" data-panel-id="${subjectPanelId}" ${panelIsOpen(subjectPanelId, true) ? "open" : ""}><summary><span>${escapeHtml(subject.subject)}</span><small>${subjectDone}/${subjectTopics.length} · ${percent(subjectDone, subjectTopics.length)}%</small></summary><div class="subject-groups">${groupsMarkup}</div></details>`;
      }).join("");
      if (!subjectMarkup) return "";
      return `<details class="area-block" data-panel-id="${areaPanelId}" ${panelIsOpen(areaPanelId, true) ? "open" : ""}><summary><span>${escapeHtml(area)}</span><small>${subjects.flatMap((subject) => checklistTopics.filter((topic) => topic.subject === subject.subject)).filter((topic) => topicState(topic.id).done).length} concluídos</small></summary><div class="area-subjects">${subjectMarkup}</div></details>`;
    }).join("");
    if (!content.innerHTML) content.innerHTML = `<p class="empty-note">Nenhum conteúdo corresponde a este filtro.</p>`;
    checklistRendered = true;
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
    if (form.id === "session-form") form.elements.namedItem("date").value = today();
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
    const record = { subject, type, date, minutes, questions, correct, notes: form.elements.namedItem("notes").value.trim() };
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
    document.getElementById("planning-modal-title").textContent = "Adicionar atividade";
    document.querySelector("#planning-modal .chapter-label").textContent = "Nova atividade";
    form.querySelector('[type="submit"]').textContent = "Salvar atividade →";
    document.getElementById("cancel-planning-edit").hidden = true;

    if (activityId) {
      const activity = data.planning.activities.find((item) => item.id === activityId);
      if (!activity) return;
      form.elements.namedItem("recordId").value = activity.id;
      form.elements.namedItem("subject").value = activity.subject;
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

  function setupEvents() {
    const masthead = document.querySelector(".masthead");
    const menuButton = document.querySelector(".menu-button");
    const menu = document.querySelector(".nav-menu");
    window.addEventListener("scroll", () => masthead.classList.toggle("scrolled", window.scrollY > 8));
    menuButton?.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
    });
    menu?.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        menu.classList.remove("open");
        menuButton?.setAttribute("aria-expanded", "false");
      }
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
        update((next) => {
          const target = next.planning.activities.find((item) => item.id === id);
          if (target) target.done = input.checked;
        });
        if (activity && input.checked) {
          const completedDay = dayActivities(activity.date).every((item) => item.done);
          if (completedDay) showPlanningNotice("🔥 Dia concluído! Você está construindo sua consistência!", true);
        }
        if (activity && !input.checked) {
          showPlanningNotice("A sequência do dia foi pausada. Retome as atividades pendentes quando puder.", false);
        }
        return;
      }
      if (input.matches("[data-checklist-toggle]")) {
        const id = input.dataset.checklistToggle;
        update((next) => {
          const previous = next.checklist[id] || { notes: "", studiedAt: "" };
          next.checklist[id] = { ...previous, done: input.checked, studiedAt: input.checked ? (previous.studiedAt || today()) : "" };
        });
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
