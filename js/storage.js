const STORAGE_KEY = "helix-intelligence-v1";

export function emptyState() {
    return {
        version: 1,
        goals: [],
        tasks: [],
        reflections: []
    };
}

export function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);

        if (!raw) return emptyState();

        const data = JSON.parse(raw);

        return {
            version: 1,
            goals: Array.isArray(data.goals) ? data.goals : [],
            tasks: Array.isArray(data.tasks) ? data.tasks : [],
            reflections: Array.isArray(data.reflections)
                ? data.reflections : []
        };
    } catch (error) {
        console.error("Unable to load HELIX data:", error);
        return emptyState();
    }
}

export function saveState(state) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(state)
        );
        return true;
    } catch (error) {
        console.error("Unable to save HELIX data:", error);
        return false;
    }
}

export function createId() {
    return globalThis.crypto?.randomUUID?.()
        || Date.now().toString(36)
        + Math.random().toString(36).slice(2);
}

export function resetState() {
    return saveState(emptyState());
}
