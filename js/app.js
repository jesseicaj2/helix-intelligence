const navigationItems = document.querySelectorAll(".nav-item");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("page-title");

const pageNames = {
    dashboard: "Dashboard",
    goals: "Goals",
    tasks: "Tasks",
    alignment: "Goal Alignment",
    momentum: "Momentum",
    reflect: "Reflect"
};

function navigateTo(pageId) {
    if (!Object.hasOwn(pageNames, pageId)) {
        pageId = "dashboard";
    }

    pages.forEach(page => {
        const active = page.id === pageId;
        page.hidden = !active;
        page.classList.toggle("active", active);
    });

    navigationItems.forEach(item => {
        const active = item.dataset.page === pageId;
        item.classList.toggle("active", active);

        if (active) {
            item.setAttribute("aria-current", "page");
        } else {
            item.removeAttribute("aria-current");
        }
    });

    pageTitle.textContent = pageNames[pageId];
    document.title = `H.E.L.I.X. | ${pageNames[pageId]}`;
}

navigationItems.forEach(item => {
    item.addEventListener("click", () => {
        navigateTo(item.dataset.page);
    });
});

navigateTo("dashboard");

console.log("H.E.L.I.X. V1.0 application shell initialized.");
