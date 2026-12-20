/**
 * H.E.L.I.X. V1.0
 * Core Intelligence Engine
 *
 * Phase V — Computational Foundation
 *
 * Responsibilities:
 * - Input normalization
 * - Date and deadline interpretation
 * - Goal-task relationship analysis
 * - Progress calculation
 * - Preparation for explainable decision support
 *
 * This module is independent of the DOM,
 * application state and persistent storage.
 */

// ========================================
// 1. ENGINE CONFIGURATION
// ========================================

export const ENGINE_VERSION = "1.0.0";

export const RATING_MIN = 1;
export const RATING_MAX = 5;
export const DEFAULT_RATING = 3;

const MS_PER_DAY = 86400000;

// ========================================
// 2. NUMERICAL UTILITIES
// ========================================

export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function safeNumber(value, fallback = 0) {
    if (
        value === null ||
        value === undefined ||
        typeof value === "boolean" ||
        (typeof value === "string" && value.trim() === "")
    ) {
        return fallback;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
}

export function normalizeRating(value, fallback = DEFAULT_RATING) {
    return clamp(safeNumber(value, fallback), RATING_MIN, RATING_MAX);
}

export function normalizeToUnit(value) {
    return (normalizeRating(value) - RATING_MIN) / (RATING_MAX - RATING_MIN);
}

export function roundTo(value, decimals = 2) {
    const factor = 10 ** decimals;

    return Math.round(value * factor) / factor;
}

// ========================================
// 3. DATE AND DEADLINE UTILITIES
// ========================================

export function parseLocalDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
    }

    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(0);

    date.setFullYear(year, month - 1, day);
    date.setHours(0, 0, 0, 0);

    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
        return null;
    }

    return date;
}

function calendarDay(date) {
    const utc = new Date(0);

    utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());

    utc.setUTCHours(0, 0, 0, 0);

    return utc.getTime() / MS_PER_DAY;
}

export function daysUntilDue(dueDate, referenceDate = new Date()) {
    const due = parseLocalDate(dueDate);

    if (!due || !(referenceDate instanceof Date) || !Number.isFinite(referenceDate.getTime())) {
        return null;
    }

    return calendarDay(due) - calendarDay(referenceDate);
}

export function getDeadlineStatus(dueDate, referenceDate = new Date()) {
    const days = daysUntilDue(dueDate, referenceDate);

    if (days === null) {
        return {
            status: "unscheduled",
            daysRemaining: null,
        };
    }

    if (days < 0) {
        return {
            status: "overdue",
            daysRemaining: days,
        };
    }

    if (days === 0) {
        return {
            status: "due-today",
            daysRemaining: 0,
        };
    }

    return {
        status: "upcoming",
        daysRemaining: days,
    };
}

// ========================================
// 4. GOAL AND TASK RELATIONSHIPS
// ========================================

export function findGoal(goalId, goals = []) {
    if (!goalId || !Array.isArray(goals)) {
        return null;
    }

    return goals.find((goal) => goal?.id === goalId) || null;
}

export function getLinkedTasks(goalId, tasks = []) {
    if (!goalId || !Array.isArray(tasks)) {
        return [];
    }

    return tasks.filter((task) => task?.goalId === goalId);
}

export function getActiveTasks(tasks = []) {
    if (!Array.isArray(tasks)) {
        return [];
    }

    return tasks.filter((task) => task && !task.completed);
}

export function getCompletedTasks(tasks = []) {
    if (!Array.isArray(tasks)) {
        return [];
    }

    return tasks.filter((task) => task && task.completed);
}

// ========================================
// 5. GOAL PROGRESS
// ========================================

export function calculateGoalProgress(goalId, tasks = []) {
    const linkedTasks = getLinkedTasks(goalId, tasks);

    const total = linkedTasks.length;

    const completed = getCompletedTasks(linkedTasks).length;

    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
        total,
        completed,
        remaining: total - completed,
        percent,
    };
}

// ========================================
// 6. TASK INTELLIGENCE INPUTS
// ========================================

export function getTaskInputs(task, goals = [], referenceDate = new Date()) {
    if (!task || typeof task !== "object") {
        return null;
    }

    const goal = findGoal(task.goalId, goals);

    const deadline = getDeadlineStatus(task.dueDate, referenceDate);

    return {
        taskId: task.id,
        title: task.title || "",
        goalId: goal?.id || null,
        goalTitle: goal?.title || null,

        linked: Boolean(goal),
        completed: Boolean(task.completed),

        priority: normalizeRating(task.priority),
        impact: normalizeRating(task.impact),
        effort: normalizeRating(task.effort),

        goalImportance: goal ? normalizeRating(goal.importance) : null,

        deadlineStatus: deadline.status,
        daysRemaining: deadline.daysRemaining,
    };
}

// ========================================
// END OF CORE COMPUTATIONAL FOUNDATION
// ========================================
