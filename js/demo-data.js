export function createDemoData() {
    const now = new Date().toISOString();

    function dueIn(days) {
        const date = new Date();
        date.setDate(date.getDate() + days);

        const year = date.getFullYear();
        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");
        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    const goals = [
        {
            id: "goal-academic",
            title: "Strengthen academic performance",
            category: "Academic",
            description: "Develop deeper understanding and improve academic outcomes.",
            importance: 5,
            createdAt: now
        },
        {
            id: "goal-career",
            title: "Build professional readiness",
            category: "Career",
            description: "Develop practical skills and a strong engineering portfolio.",
            importance: 4,
            createdAt: now
        },
        {
            id: "goal-personal",
            title: "Establish sustainable habits",
            category: "Personal",
            description: "Improve consistency, reflection and personal wellbeing.",
            importance: 4,
            createdAt: now
        }
    ];

    const tasks = [
        {
            id: "task-1",
            title: "Complete research presentation",
            goalId: "goal-academic",
            priority: 5,
            impact: 5,
            effort: 4,
            dueDate: dueIn(1),
            completed: false
        },
        {
            id: "task-2",
            title: "Review lecture notes",
            goalId: "goal-academic",
            priority: 4,
            impact: 4,
            effort: 2,
            dueDate: dueIn(3),
            completed: false
        },
        {
            id: "task-3",
            title: "Develop engineering portfolio",
            goalId: "goal-career",
            priority: 4,
            impact: 5,
            effort: 4,
            dueDate: dueIn(7),
            completed: false
        },
        {
            id: "task-4",
            title: "Research internship opportunities",
            goalId: "goal-career",
            priority: 3,
            impact: 4,
            effort: 2,
            dueDate: dueIn(5),
            completed: false
        },
        {
            id: "task-5",
            title: "Complete weekly reflection",
            goalId: "goal-personal",
            priority: 3,
            impact: 4,
            effort: 1,
            dueDate: dueIn(2),
            completed: false
        },
        {
            id: "task-6",
            title: "Plan a consistent exercise routine",
            goalId: "goal-personal",
            priority: 2,
            impact: 3,
            effort: 2,
            dueDate: dueIn(4),
            completed: false
        }
    ].map(task => ({
        ...task,
        createdAt: now,
        completedAt: null
    }));

    return {
        version: 1,
        goals,
        tasks,
        reflections: []
    };
}
