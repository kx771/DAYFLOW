
/* ==================================
   DAYFLOW — APPLICATION ENGINE
================================== */

const $ = (id) => document.getElementById(id);

const STORAGE = {
    tasks: "dayflow_tasks",
    habits: "dayflow_habits",
    notes: "dayflow_notes",
    goals: "dayflow_goals",
    theme: "dayflow_theme",
    focus: "dayflow_focus"
};

function loadData(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

let tasks = loadData(STORAGE.tasks, []);
let habits = loadData(STORAGE.habits, [
    { id: 1, name: "Read / Study", emoji: "📚", doneDate: "" },
    { id: 2, name: "Learn coding", emoji: "💻", doneDate: "" },
    { id: 3, name: "Exercise", emoji: "⚡", doneDate: "" },
    { id: 4, name: "Sleep on time", emoji: "🌙", doneDate: "" }
]);

let goals = loadData(STORAGE.goals, []);
let notes = loadData(STORAGE.notes, "");
let currentFilter = "all";
let selectedDate = new Date();
let weekOffset = 0;


/* DATE HELPERS */

function dateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(date) {
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

function todayKey() {
    return dateKey(new Date());
}


/* CLOCK + GREETING */

function updateClock() {
    const now = new Date();
    const hour = now.getHours();

    let greeting = "Good evening";

    if (hour < 12) greeting = "Good morning";
    else if (hour < 18) greeting = "Good afternoon";

    $("greeting").textContent = `${greeting}, Abdulla 👋`;

    $("todayDate").textContent = now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric"
    });
}

updateClock();
setInterval(updateClock, 60000);


/* NAVIGATION */

const navButtons = document.querySelectorAll(".nav-item");
const pages = document.querySelectorAll(".page");

function openPage(pageId) {
    pages.forEach(page => {
        page.classList.toggle("active", page.id === pageId);
    });

    navButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageId
        );
    });

    const names = {
        overview: "Overview",
        tasks: "My Tasks",
        planner: "Planner",
        habits: "Habits",
        notes: "Notes",
        focus: "Focus Room",
        goals: "Goals"
    };

    $("pageName").textContent = names[pageId] || "Overview";

    if (pageId === "planner") renderPlanner();
    if (pageId === "tasks") renderTasks();
    if (pageId === "habits") renderHabits();
    if (pageId === "goals") renderGoals();
}

navButtons.forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.page);
    });
});

document.querySelectorAll("[data-open]").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.open);
    });
});


/* TASKS */

function addTask(title, category = "Personal", priority = "Medium", deadline = todayKey()) {
    if (!title.trim()) return;

    tasks.unshift({
        id: Date.now() + Math.random(),
        title: title.trim(),
        category,
        priority,
        deadline,
        completed: false,
        created: todayKey()
    });

    saveData(STORAGE.tasks, tasks);
    renderTasks();
    renderOverview();
    renderPlanner();
    updateStats();
}

$("quickAddBtn").addEventListener("click", () => {
    const input = $("quickTaskInput");

    addTask(input.value, "Personal", "Medium", todayKey());

    input.value = "";
});

$("quickTaskInput").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        $("quickAddBtn").click();
    }
});

$("taskForm").addEventListener("submit", event => {
    event.preventDefault();

    addTask(
        $("taskInput").value,
        $("taskCategory").value,
        $("taskPriority").value,
        $("taskDeadline").value || todayKey()
    );

    $("taskForm").reset();
});

function toggleTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    task.completed = !task.completed;

    saveData(STORAGE.tasks, tasks);

    renderTasks();
    renderOverview();
    renderPlanner();
    updateStats();
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);

    saveData(STORAGE.tasks, tasks);

    renderTasks();
    renderOverview();
    renderPlanner();
    updateStats();
}

function createTaskElement(task) {
    const row = document.createElement("div");
    row.className = "task-row";

    if (task.completed) row.classList.add("completed");

    const check = document.createElement("button");
    check.className = "task-check";

    if (task.completed) {
        check.classList.add("checked");
        check.textContent = "✓";
    }

    check.addEventListener("click", () => toggleTask(task.id));

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const category = document.createElement("span");
    category.className = "category-tag";
    category.textContent = task.category;

    const priority = document.createElement("span");
    priority.className = `priority-tag ${task.priority}`;
    priority.textContent = task.priority;

    meta.append(category, priority);

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.textContent = "×";
    del.title = "Delete task";

    del.addEventListener("click", () => deleteTask(task.id));

    row.append(check, title, meta, del);

    return row;
}

function renderTasks() {
    const container = $("fullTaskList");
    container.innerHTML = "";

    let filtered = [...tasks];

    if (currentFilter === "active") {
        filtered = filtered.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        filtered = filtered.filter(task => task.completed);
    }

    if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "Nothing here yet. Add a task to get started.";
        container.appendChild(empty);
        return;
    }

    filtered.forEach(task => {
        container.appendChild(createTaskElement(task));
    });
}

document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();
    });
});


/* OVERVIEW TASKS */

function renderOverview() {
    const container = $("overviewTaskList");
    container.innerHTML = "";

    const todayTasks = tasks.filter(task =>
        task.deadline === todayKey() || !task.deadline
    );

    const displayTasks = todayTasks.slice(0, 5);

    if (displayTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "You're free! Add a task for today.";
        container.appendChild(empty);
        return;
    }

    displayTasks.forEach(task => {
        container.appendChild(createTaskElement(task));
    });
}


/* STATS */

function updateStats() {
    const completed = tasks.filter(task => task.completed).length;
    const total = tasks.length;

    const percentage = total
        ? Math.round((completed / total) * 100)
        : 0;

    $("completedCount").textContent = completed;
    $("totalCount").textContent = total;
    $("progressPercent").textContent = percentage + "%";

    $("taskProgress").style.width = percentage + "%";
    $("dailyProgress").style.width = percentage + "%";

    const doneHabits = habits.filter(
        habit => habit.doneDate === todayKey()
    ).length;

    $("habitCount").textContent = `${doneHabits}/${habits.length}`;

    const habitPercentage = habits.length
        ? Math.round((doneHabits / habits.length) * 100)
        : 0;

    $("habitProgress").style.width = habitPercentage + "%";

    const focusMinutes = loadData(STORAGE.focus, 0);

    if (focusMinutes >= 60) {
        $("focusHours").textContent =
            `${Math.floor(focusMinutes / 60)}h ${focusMinutes % 60}m`;
    } else {
        $("focusHours").textContent = `${focusMinutes} min`;
    }
}


/* HABITS */

function toggleHabit(id) {
    const habit = habits.find(habit => habit.id === id);

    if (!habit) return;

    habit.doneDate = habit.doneDate === todayKey()
        ? ""
        : todayKey();

    saveData(STORAGE.habits, habits);

    renderHabits();
    renderOverviewHabits();
    updateStats();
}

function deleteHabit(id) {
    habits = habits.filter(habit => habit.id !== id);

    saveData(STORAGE.habits, habits);

    renderHabits();
    renderOverviewHabits();
    updateStats();
}

function createHabitElement(habit) {
    const row = document.createElement("div");
    row.className = "habit-row";

    const emoji = document.createElement("div");
    emoji.className = "habit-emoji";
    emoji.textContent = habit.emoji || "✨";

    const name = document.createElement("span");
    name.className = "habit-name";
    name.textContent = habit.name;

    const streak = document.createElement("span");
    streak.className = "habit-streak";
    streak.textContent = habit.doneDate === todayKey() ? "✓ Done" : "Today";

    const button = document.createElement("button");
    button.className = "habit-done";

    if (habit.doneDate === todayKey()) {
        button.classList.add("checked");
        button.textContent = "✓";
    } else {
        button.textContent = "○";
    }

    button.addEventListener("click", () => toggleHabit(habit.id));

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.textContent = "×";
    del.addEventListener("click", () => deleteHabit(habit.id));

    row.append(emoji, name, streak, button, del);

    return row;
}

function renderHabits() {
    const container = $("fullHabitList");
    container.innerHTML = "";

    if (habits.length === 0) {
        container.innerHTML = '<div class="empty-state">Add your first habit!</div>';
        return;
    }

    habits.forEach(habit => {
        container.appendChild(createHabitElement(habit));
    });
}

function renderOverviewHabits() {
    const container = $("overviewHabits");
    container.innerHTML = "";

    habits.slice(0, 5).forEach(habit => {
        container.appendChild(createHabitElement(habit));
    });
}

$("habitForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("habitInput").value.trim();

    if (!name) return;

    habits.push({
        id: Date.now(),
        name,
        emoji: "✨",
        doneDate: ""
    });

    saveData(STORAGE.habits, habits);

    $("habitInput").value = "";

    renderHabits();
    renderOverviewHabits();
    updateStats();
});


/* NOTES */

$("quickNotes").value = notes;
$("fullNotes").value = notes;

$("quickNotes").addEventListener("input", () => {
    notes = $("quickNotes").value;

    $("fullNotes").value = notes;

    saveData(STORAGE.notes, notes);

    $("notesStatus").textContent = "Saved ✓";
    $("fullNotesStatus").textContent = "Saved ✓";
});

$("fullNotes").addEventListener("input", () => {
    notes = $("fullNotes").value;

    $("quickNotes").value = notes;

    saveData(STORAGE.notes, notes);

    $("notesStatus").textContent = "Saved ✓";
    $("fullNotesStatus").textContent = "Saved ✓";
});


/* PLANNER */

function getWeekStart(date) {
    const result = new Date(date);
    const day = result.getDay();

    result.setDate(result.getDate() - ((day + 6) % 7));

    result.setHours(0, 0, 0, 0);

    return result;
}

function renderPlanner() {
    const base = new Date();
    base.setDate(base.getDate() + weekOffset * 7);

    const start = getWeekStart(base);

    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    $("weekLabel").textContent =
        `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

    const calendar = $("weekCalendar");
    calendar.innerHTML = "";

    for (let i = 0; i < 7; i++) {
        const day = new Date(start);
        day.setDate(start.getDate() + i);

        const key = dateKey(day);

        const dayTasks = tasks.filter(task => task.deadline === key);

        const cell = document.createElement("div");
        cell.className = "calendar-day";

        if (key === todayKey()) cell.classList.add("today");
        if (key === dateKey(selectedDate)) cell.classList.add("selected");

        const dayName = document.createElement("div");
        dayName.className = "day-name";
        dayName.textContent = day.toLocaleDateString("en-US", {
            weekday: "short"
        });

        const dayNumber = document.createElement("div");
        dayNumber.className = "day-number";
        dayNumber.textContent = day.getDate();

        const count = document.createElement("div");
        count.className = "day-task-count";
        count.textContent = dayTasks.length
            ? `${dayTasks.length} task${dayTasks.length > 1 ? "s" : ""}`
            : "No tasks";

        cell.append(dayName, dayNumber, count);

        cell.addEventListener("click", () => {
            selectedDate = new Date(day);
            renderPlanner();
        });

        calendar.appendChild(cell);
    }

    renderPlannerTasks();
}

function renderPlannerTasks() {
    const container = $("plannerTaskList");
    container.innerHTML = "";

    const key = dateKey(selectedDate);

    $("selectedDateLabel").textContent = formatDate(selectedDate);

    const selectedTasks = tasks.filter(task => task.deadline === key);

    if (selectedTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No tasks scheduled for this day.";
        container.appendChild(empty);
        return;
    }

    selectedTasks.forEach(task => {
        container.appendChild(createTaskElement(task));
    });
}

$("prevWeek").addEventListener("click", () => {
    weekOffset--;
    renderPlanner();
});

$("nextWeek").addEventListener("click", () => {
    weekOffset++;
    renderPlanner();
});

$("currentWeek").addEventListener("click", () => {
    weekOffset = 0;
    selectedDate = new Date();
    renderPlanner();
});


/* FOCUS TIMER */

let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;
let selectedMinutes = 25;
let sessionType = "focus";

function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    const formatted =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    $("mainTimer").textContent = formatted;
    $("miniTimer").textContent = formatted;
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
    $("startTimer").textContent = "▶ Start";
}

function startTimer() {
    if (timerRunning) {
        stopTimer();
        $("focusMessage").textContent = "Paused. Take your time.";
        return;
    }

    timerRunning = true;
    $("startTimer").textContent = "Ⅱ Pause";
    $("focusMessage").textContent = "Stay focused. You got this.";

    timerInterval = setInterval(() => {
        timerSeconds--;

        updateTimerDisplay();

        if (timerSeconds <= 0) {
            stopTimer();

            if (sessionType === "focus") {
                const oldMinutes = loadData(STORAGE.focus, 0);
                saveData(STORAGE.focus, oldMinutes + selectedMinutes);

                updateStats();

                $("focusMessage").textContent =
                    "Session complete! Take a short break. 🎉";
            } else {
                $("focusMessage").textContent =
                    "Break complete. Ready to focus again?";
            }

            timerSeconds = selectedMinutes * 60;
            updateTimerDisplay();
        }
    }, 1000);
}

$("startTimer").addEventListener("click", startTimer);

$("resetTimer").addEventListener("click", () => {
    stopTimer();
    timerSeconds = selectedMinutes * 60;
    updateTimerDisplay();
    $("focusMessage").textContent = "Timer reset.";
});

document.querySelectorAll(".mode-btn").forEach(button => {
    button.addEventListener("click", () => {
        stopTimer();

        document.querySelectorAll(".mode-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        selectedMinutes = Number(button.dataset.minutes);
        timerSeconds = selectedMinutes * 60;

        sessionType = selectedMinutes === 25 ? "focus" : "break";

        $("timerLabel").textContent =
            sessionType === "focus" ? "TIME TO FOCUS" : "TAKE A BREAK";

        $("focusMessage").textContent = "Ready when you are.";

        updateTimerDisplay();
    });
});


/* GOALS */

function createGoalElement(goal) {
    const row = document.createElement("div");
    row.className = "goal-row";

    if (goal.completed) row.classList.add("completed");

    const button = document.createElement("button");
    button.className = "goal-check";

    if (goal.completed) {
        button.classList.add("checked");
        button.textContent = "✓";
    }

    button.addEventListener("click", () => {
        goal.completed = !goal.completed;

        saveData(STORAGE.goals, goals);
        renderGoals();
    });

    const title = document.createElement("span");
    title.className = "goal-title";
    title.textContent = goal.title;

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.textContent = "×";

    del.addEventListener("click", () => {
        goals = goals.filter(item => item.id !== goal.id);

        saveData(STORAGE.goals, goals);
        renderGoals();
    });

    row.append(button, title, del);

    return row;
}

function renderGoals() {
    const container = $("goalList");
    container.innerHTML = "";

    if (goals.length === 0) {
        container.innerHTML =
            '<div class="empty-state">Write down your goals. Start with one.</div>';
        return;
    }

    goals.forEach(goal => {
        container.appendChild(createGoalElement(goal));
    });
}

$("goalForm").addEventListener("submit", event => {
    event.preventDefault();

    const title = $("goalInput").value.trim();

    if (!title) return;

    goals.unshift({
        id: Date.now(),
        title,
        completed: false
    });

    saveData(STORAGE.goals, goals);

    $("goalInput").value = "";

    renderGoals();
});


/* THEME */

function applyTheme() {
    const theme = loadData(STORAGE.theme, "dark");

    document.body.classList.toggle("light", theme === "light");
}

applyTheme();

$("themeToggle").addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light");

    saveData(STORAGE.theme, isLight ? "light" : "dark");
});


/* INITIAL RENDER */

renderTasks();
renderOverview();
renderHabits();
renderOverviewHabits();
renderPlanner();
renderGoals();
updateStats();
updateTimerDisplay();

console.log("DAYFLOW successfully initialized 🚀");
