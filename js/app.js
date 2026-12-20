import {
    loadState,
    saveState,
    emptyState,
    createId
} from "./storage.js";

import {
    createDemoData
} from "./demo-data.js";

let state = loadState();
let currentPage = "dashboard";
let editingGoal = null;
let editingTask = null;

const $ = id => document.getElementById(id);

const pageNames = {
    dashboard: "Dashboard",
    goals: "Goals",
    tasks: "Tasks",
    alignment: "Goal Alignment",
    momentum: "Momentum",
    reflect: "Reflect"
};

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]
    );
}

const e = escapeHTML;

function persist() {
    if (!saveState(state)) {
        alert("Data could not be saved. Changes may be lost after refreshing.");
    }
    renderAll();
}

function navigateTo(pageId) {
    if (!Object.hasOwn(pageNames, pageId)) {
        pageId = "dashboard";
    }

    currentPage = pageId;

    document.querySelectorAll(".page").forEach(page => {
        const active = page.id === pageId;
        page.hidden = !active;
        page.classList.toggle("active", active);
    });

    document.querySelectorAll(".nav-item").forEach(item => {
        const active = item.dataset.page === pageId;
        item.classList.toggle("active", active);

        if (active) {
            item.setAttribute("aria-current", "page");
        } else {
            item.removeAttribute("aria-current");
        }
    });

    $("page-title").textContent = pageNames[pageId];
    document.title = `H.E.L.I.X. | ${pageNames[pageId]}`;

    renderAll();
    window.scrollTo(0, 0);
}

function ratingOptions(selected = 3) {
    return [1, 2, 3, 4, 5].map(value =>
        `<option value="${value}"
        ${Number(selected) === value ? "selected" : ""}>
        ${value}
        </option>`
    ).join("");
}

function goalOptions(selected = "") {
    return `<option value="">No linked goal</option>`
        + state.goals.map(goal =>
            `<option value="${e(goal.id)}"
            ${goal.id === selected ? "selected" : ""}>
            ${e(goal.title)}
            </option>`
        ).join("");
}

function getGoal(id) {
    return state.goals.find(goal => goal.id === id);
}

function goalProgress(id) {
    const tasks = state.tasks.filter(
        task => task.goalId === id
    );

    const completed = tasks.filter(
        task => task.completed
    ).length;

    return {
        total: tasks.length,
        completed,
        percent: tasks.length
            ? Math.round(completed / tasks.length * 100)
            : 0
    };
}

function renderGoals() {
    const goal = state.goals.find(
        item => item.id === editingGoal
    );

    $("goals-content").innerHTML = `
        <div class="module-toolbar">
            <h3>Your Goals (${state.goals.length})</h3>
        </div>

        <form id="goal-form" class="module-form">
            <h3>${goal ? "Edit Goal" : "Create a Goal"}</h3>

            <div class="form-grid">
                <div class="form-field full">
                    <label for="goal-title">Goal title</label>
                    <input id="goal-title" name="title"
                        required maxlength="120"
                        placeholder="What do you want to achieve?"
                        value="${e(goal?.title)}">
                </div>

                <div class="form-field">
                    <label for="goal-category">Life domain</label>
                    <select id="goal-category" name="category">
                        ${["Academic", "Career", "Personal", "Other"]
                            .map(category => `
                            <option
                            ${goal?.category === category ? "selected" : ""}>
                            ${category}</option>`).join("")}
                    </select>
                </div>

                <div class="form-field">
                    <label for="goal-importance">
                        Importance (1–5)
                    </label>
                    <select id="goal-importance" name="importance">
                        ${ratingOptions(goal?.importance ?? 3)}
                    </select>
                </div>

                <div class="form-field full">
                    <label for="goal-description">Description</label>
                    <textarea id="goal-description"
                        name="description" maxlength="500"
                        placeholder="Why does this goal matter?"
                    >${e(goal?.description)}</textarea>
                </div>
            </div>

            <div class="button-group">
                <button class="btn btn-primary" type="submit">
                    ${goal ? "Save Changes" : "Add Goal"}
                </button>
                ${goal ? `<button type="button"
                    class="btn" data-action="cancel-goal">
                    Cancel</button>` : ""}
            </div>
        </form>

        <div class="item-grid">
            ${state.goals.length
                ? state.goals.map(renderGoalCard).join("")
                : `<p class="empty-state">
                    No goals yet. Create your first goal.
                   </p>`}
        </div>
    `;
}

function renderGoalCard(goal) {
    const progress = goalProgress(goal.id);
    const categoryClass = [
        "Academic", "Career", "Personal"
    ].includes(goal.category)
        ? goal.category.toLowerCase() : "other";

    return `
        <article class="item-card">
            <span class="tag tag-${categoryClass}">
                ${e(goal.category)}
            </span>
            <h4>${e(goal.title)}</h4>
            <p>${e(goal.description || "No description")}</p>

            <div class="item-meta">
                <span class="tag">
                    Importance ${e(goal.importance)}/5
                </span>
                <span class="tag">
                    ${progress.completed}/${progress.total}
                    tasks completed
                </span>
            </div>

            <div class="progress-track"
                role="progressbar"
                aria-label="Goal task completion"
                aria-valuenow="${progress.percent}"
                aria-valuemin="0" aria-valuemax="100">
                <div class="progress-fill"
                    style="width:${progress.percent}%">
                </div>
            </div>

            <p>${progress.percent}% task completion</p>

            <div class="button-group">
                <button class="btn btn-small"
                    data-action="edit-goal"
                    data-id="${e(goal.id)}">Edit</button>
                <button class="btn btn-small btn-danger"
                    data-action="delete-goal"
                    data-id="${e(goal.id)}">Delete</button>
            </div>
        </article>
    `;
}

function renderTasks() {
    const task = state.tasks.find(
        item => item.id === editingTask
    );

    const completedCount = state.tasks.filter(
        item => item.completed
    ).length;

    $("tasks-content").innerHTML = `
        <div class="module-toolbar">
            <h3>Your Tasks (${state.tasks.length})</h3>
            <span class="tag">${completedCount} completed</span>
        </div>

        <form id="task-form" class="module-form">
            <h3>${task ? "Edit Task" : "Create a Task"}</h3>

            <div class="form-grid">
                <div class="form-field full">
                    <label for="task-title">Task title</label>
                    <input id="task-title" name="title"
                        required maxlength="120"
                        placeholder="What action will you take?"
                        value="${e(task?.title)}">
                </div>

                <div class="form-field full">
                    <label for="task-goal">Linked goal</label>
                    <select id="task-goal" name="goalId">
                        ${goalOptions(task?.goalId)}
                    </select>
                </div>

                <div class="form-field">
                    <label for="task-priority">Priority (1–5)</label>
                    <select id="task-priority" name="priority">
                        ${ratingOptions(task?.priority ?? 3)}
                    </select>
                </div>

                <div class="form-field">
                    <label for="task-impact">Impact (1–5)</label>
                    <select id="task-impact" name="impact">
                        ${ratingOptions(task?.impact ?? 3)}
                    </select>
                </div>

                <div class="form-field">
                    <label for="task-effort">Effort (1–5)</label>
                    <select id="task-effort" name="effort">
                        ${ratingOptions(task?.effort ?? 3)}
                    </select>
                </div>

                <div class="form-field">
                    <label for="task-due">Due date</label>
                    <input type="date" id="task-due"
                        name="dueDate"
                        value="${e(task?.dueDate)}">
                </div>
            </div>

            <div class="button-group">
                <button class="btn btn-primary" type="submit">
                    ${task ? "Save Changes" : "Add Task"}
                </button>
                ${task ? `<button type="button"
                    class="btn" data-action="cancel-task">
                    Cancel</button>` : ""}
            </div>
        </form>

        <div class="item-grid">
            ${state.tasks.length
                ? [...state.tasks].sort(
                    (a, b) => Number(a.completed)
                        - Number(b.completed)
                ).map(renderTaskCard).join("")
                : `<p class="empty-state">
                    No tasks yet. Create your first action.
                   </p>`}
        </div>
    `;
}

function renderTaskCard(task) {
    const goal = getGoal(task.goalId);

    return `
        <article class="item-card
            ${task.completed ? "task-completed" : ""}">

            <span class="tag">
                ${task.completed ? "Completed" : "Open"}
            </span>

            <h4>${e(task.title)}</h4>
            <p>${goal
                ? "Goal: " + e(goal.title)
                : "No linked goal"}</p>

            <div class="item-meta">
                <span class="tag">Priority ${e(task.priority)}/5</span>
                <span class="tag">Impact ${e(task.impact)}/5</span>
                <span class="tag">Effort ${e(task.effort)}/5</span>
                <span class="tag">
                    Due: ${e(task.dueDate || "Not set")}
                </span>
            </div>

            <div class="button-group">
                <button class="btn btn-small btn-primary"
                    data-action="toggle-task"
                    data-id="${e(task.id)}">
                    ${task.completed ? "Reopen" : "Complete"}
                </button>

                <button class="btn btn-small"
                    data-action="edit-task"
                    data-id="${e(task.id)}">Edit</button>

                <button class="btn btn-small btn-danger"
                    data-action="delete-task"
                    data-id="${e(task.id)}">Delete</button>
            </div>
        </article>
    `;
}

function renderDashboard() {
    const openTasks = state.tasks.filter(
        task => !task.completed
    );

    const linked = openTasks.filter(
        task => getGoal(task.goalId)
    ).length;

    $("goal-count").textContent = state.goals.length;
    $("task-count").textContent = openTasks.length;

    const alignment = calculateAlignment();
    $("alignment-score").textContent =
        alignment.score === null ? "—" : `${alignment.score}%`;

    $("dashboard-insight").textContent =
        !state.goals.length
        ? "Define your goals and tasks to begin building your personal execution system."
        : !openTasks.length
        ? "Your goals are established. Add an action to move forward."
        : `${linked} of your ${openTasks.length} open tasks are linked to a defined goal.`;

    const priorities = [...openTasks].sort(
        (a, b) => b.priority - a.priority
    ).slice(0, 5);

    $("priority-list").classList.toggle(
        "empty-state", !priorities.length
    );

    $("priority-list").innerHTML = priorities.length
        ? priorities.map(task => `
            <div class="priority-row">
                <div>
                    <strong>${e(task.title)}</strong>
                    <p>${e(getGoal(task.goalId)?.title
                        || "No linked goal")}</p>
                </div>
                <span class="tag">
                    Priority ${e(task.priority)}/5
                </span>
            </div>
        `).join("")
        : "No open tasks available.";
}


// HELIX demonstration analytics: deterministic, explainable heuristics.
function calculateAlignment() {
    const open = state.tasks.filter(t => !t.completed);
    let totalWeight = 0;
    let linkedWeight = 0;
    let linked = 0;

    for (const task of open) {
        const goal = getGoal(task.goalId);
        const rating = v => Math.min(5, Math.max(1, Number(v) || 3));
        const weight = rating(task.priority) * rating(task.impact)
            * rating(goal?.importance);
        totalWeight += weight;
        if (goal) {
            linkedWeight += weight;
            linked++;
        }
    }

    return {
        score: totalWeight ? Math.round(100 * linkedWeight / totalWeight) : null,
        linked,
        total: open.length
    };
}

function renderAlignment() {
    const result = calculateAlignment();

    const cards = state.goals.map(goal => {
        const tasks = state.tasks.filter(t => t.goalId === goal.id);
        const completed = tasks.filter(t => t.completed).length;
        const percent = tasks.length
            ? Math.round(100 * completed / tasks.length) : 0;

        return `<article class="item-card">
            <h4>${e(goal.title)}</h4>
            <p>${e(goal.category)} · Importance ${e(goal.importance)}/5</p>
            <p>${completed}/${tasks.length} tasks completed</p>
            <div class="progress-track">
                <div class="progress-fill" style="width:${percent}%"></div>
            </div>
            <p>${percent}% complete</p>
            <p>${tasks.length
                ? "Supporting actions have been defined."
                : "Add a linked task to support this goal."}</p>
        </article>`;
    }).join("");

    $("alignment-content").innerHTML = `
        <h3>Explainable Goal Alignment</h3>
        <p><strong>${result.score === null
            ? "Not assessed" : result.score + "%"}</strong>
            weighted task-to-goal coverage</p>
        <p>${result.linked} of ${result.total}
            open tasks are linked to defined goals.</p>
        <p><small>Method: priority × impact × goal importance.
            Unlinked tasks use neutral importance 3.
            This measures task coverage, not compatibility
            between goals. It is not a trained AI model.</small></p>
        <div class="item-grid">${cards ||
            '<p class="empty-state">Create a goal to begin.</p>'}</div>
    `;
}

function renderMomentum() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const percent = total ? Math.round(100 * completed / total) : 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdue = state.tasks.filter(t => {
        if (t.completed || !/^\d{4}-\d{2}-\d{2}$/.test(t.dueDate || "")) return false;
        const [y, m, d] = t.dueDate.split("-").map(Number);
        const date = new Date(y, m - 1, d);
        return date.getFullYear() === y
            && date.getMonth() === m - 1
            && date.getDate() === d
            && date < today;
    });

    $("momentum-content").innerHTML = `
        <h3>Execution Momentum</h3>
        <div class="metrics-grid">
            <article class="metric-card"><p>Completed</p>
                <strong>${completed}/${total}</strong></article>
            <article class="metric-card"><p>Completion Rate</p>
                <strong>${percent}%</strong></article>
            <article class="metric-card"><p>Overdue</p>
                <strong>${overdue.length}</strong></article>
        </div>
        <div class="progress-track">
            <div class="progress-fill" style="width:${percent}%"></div>
        </div>
        <p>${total - completed} open tasks remain.</p>
        <p>${overdue.length
            ? "Overdue: " + overdue.map(t => e(t.title)).join(", ")
            : "No overdue tasks detected."}</p>
    `;
}

function renderReflect() {
    const open = state.tasks.filter(t => !t.completed);
    const alignment = calculateAlignment();
    const ranked = [...open].sort((a, b) => {
        const score = t => (Number(t.priority) || 3)
            * (Number(t.impact) || 3)
            / Math.max(1, Number(t.effort) || 3);
        return score(b) - score(a);
    });

    const next = ranked[0];
    const observations = [
        `${state.goals.length} goals currently defined.`,
        `${alignment.linked} of ${alignment.total} open tasks support a defined goal.`,
        `${state.tasks.filter(t => t.completed).length} tasks completed.`,
        next
            ? `Suggested next action: ${next.title}`
            : "No open tasks. Define your next action."
    ];

    $("reflect-content").innerHTML = `
        <h3>Reflection & Next Actions</h3>
        <p>Insights generated from your current goals and tasks.</p>
        <div class="item-grid">
            ${observations.map(item =>
                `<article class="item-card"><p>${e(item)}</p></article>`
            ).join("")}
        </div>
        <p><small>Next actions use priority × impact ÷ effort.
            These are rule-based suggestions, not AI-model predictions.</small></p>
    `;
}

function renderAll() {
    renderDashboard();
    renderGoals();
    renderTasks();
    renderAlignment();
    renderMomentum();
    renderReflect();
}

function initializeDashboardActions() {
    const actions = document.createElement("div");
    actions.className = "dashboard-actions";

    actions.innerHTML = `
        <button class="btn btn-primary"
            data-action="load-demo">Load Demo Data</button>
        <button class="btn"
            data-action="go-to-goals">Create Goal</button>
        <button class="btn"
            data-action="go-to-tasks">Create Task</button>
        <button class="btn btn-danger"
            data-action="reset-data">Reset Data</button>
    `;

    $("dashboard").querySelector(".hero").after(actions);
}

document.addEventListener("submit", event => {
    const form = event.target;

    if (!["goal-form", "task-form"].includes(form.id)) {
        return;
    }

    event.preventDefault();

    const data = new FormData(form);
    const title = String(data.get("title") || "").trim();

    if (!title) {
        alert("Please enter a title.");
        return;
    }

    if (form.id === "goal-form") {
        const existing = getGoal(editingGoal);

        const goal = {
            id: existing?.id || createId(),
            title,
            category: String(data.get("category")),
            description: String(
                data.get("description") || ""
            ).trim(),
            importance: Number(data.get("importance")),
            createdAt: existing?.createdAt
                || new Date().toISOString()
        };

        if (existing) {
            state.goals = state.goals.map(
                item => item.id === goal.id ? goal : item
            );
        } else {
            state.goals.push(goal);
        }

        editingGoal = null;
    }

    if (form.id === "task-form") {
        const existing = state.tasks.find(
            item => item.id === editingTask
        );

        const task = {
            id: existing?.id || createId(),
            title,
            goalId: String(data.get("goalId") || ""),
            priority: Number(data.get("priority")),
            impact: Number(data.get("impact")),
            effort: Number(data.get("effort")),
            dueDate: String(data.get("dueDate") || ""),
            completed: existing?.completed || false,
            completedAt: existing?.completedAt || null,
            createdAt: existing?.createdAt
                || new Date().toISOString()
        };

        if (existing) {
            state.tasks = state.tasks.map(
                item => item.id === task.id ? task : item
            );
        } else {
            state.tasks.push(task);
        }

        editingTask = null;
    }

    persist();
});

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    switch (action) {
        case "go-to-goals":
            navigateTo("goals");
            break;

        case "go-to-tasks":
            navigateTo("tasks");
            break;

        case "edit-goal":
            editingGoal = id;
            renderGoals();
            $("goal-title").focus();
            break;

        case "cancel-goal":
            editingGoal = null;
            renderGoals();
            break;

        case "delete-goal":
            if (confirm("Delete this goal? Linked tasks will be retained but unlinked.")) {
                state.goals = state.goals.filter(
                    goal => goal.id !== id
                );

                state.tasks.forEach(task => {
                    if (task.goalId === id) task.goalId = "";
                });

                editingGoal = null;
                persist();
            }
            break;

        case "edit-task":
            editingTask = id;
            renderTasks();
            $("task-title").focus();
            break;

        case "cancel-task":
            editingTask = null;
            renderTasks();
            break;

        case "toggle-task": {
            const task = state.tasks.find(
                item => item.id === id
            );

            if (task) {
                task.completed = !task.completed;
                task.completedAt = task.completed
                    ? new Date().toISOString() : null;
                persist();
            }
            break;
        }

        case "delete-task":
            if (confirm("Delete this task?")) {
                state.tasks = state.tasks.filter(
                    task => task.id !== id
                );
                editingTask = null;
                persist();
            }
            break;

        case "load-demo":
            if (
                !state.goals.length &&
                !state.tasks.length &&
                !state.reflections.length
                || confirm("Replace current data with fictional demo data?")
            ) {
                state = createDemoData();
                editingGoal = null;
                editingTask = null;
                persist();
            }
            break;

        case "reset-data":
            if (confirm("Permanently clear all HELIX data stored in this browser?")) {
                state = emptyState();
                editingGoal = null;
                editingTask = null;
                persist();
            }
            break;
    }
});

document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
        navigateTo(item.dataset.page);
    });
});

initializeDashboardActions();
navigateTo("dashboard");

console.log("H.E.L.I.X. Phase IV initialized.");
