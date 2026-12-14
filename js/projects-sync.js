import { auth, authState, addProject, loadProjects } from "./firebase.js";
import { hackClubPrograms } from "./programs-data.js";
import { showToast } from "./site.js";

let signedInUser = null;
let userProjectsMap = new Map();

const categoryTags = {
  web: { label: "Web & Sites", cls: "tag-blue" },
  hardware: { label: "Hardware & CAD", cls: "tag-green" },
  app: { label: "Apps & CLI", cls: "tag-amber" },
  game: { label: "Games", cls: "tag-red" },
  events: { label: "Hackathons & Grants", cls: "tag-blue" }
};

function updateButtonUI(btn, status) {
  if (!btn) return;
  if (status === "completed") {
    btn.textContent = "Completed";
    btn.disabled = true;
  } else if (status === "pending") {
    btn.textContent = "Pending Review";
    btn.disabled = true;
  } else if (status === "current") {
    btn.textContent = "Added to Dashboard";
    btn.disabled = true;
  } else {
    btn.textContent = "Add to Dashboard";
    btn.disabled = false;
  }
}

function createProgramCard(prog) {
  const card = document.createElement("article");
  card.className = "project-card";
  card.dataset.category = prog.category;

  const top = document.createElement("div");
  top.className = "project-top";

  const catInfo = categoryTags[prog.category] || { label: "Program", cls: "tag-blue" };
  const catTag = document.createElement("span");
  catTag.className = "tag " + catInfo.cls;
  catTag.textContent = catInfo.label;

  const statusTag = document.createElement("span");
  statusTag.className = prog.status === "upcoming" ? "tag tag-amber" : "tag tag-green";
  statusTag.textContent = prog.status === "upcoming" ? "Upcoming" : "Ongoing";

  top.appendChild(catTag);
  top.appendChild(statusTag);

  const title = document.createElement("h3");
  title.textContent = prog.name;

  const desc = document.createElement("p");
  desc.className = "project-desc";
  desc.textContent = prog.description;

  const meta = document.createElement("dl");
  meta.className = "project-meta";
  meta.innerHTML = `
    <div><dt>Format</dt><dd></dd></div>
    <div><dt>Window</dt><dd></dd></div>
    <div><dt>Source</dt><dd>Hack Club</dd></div>
  `;
  const dds = meta.querySelectorAll("dd");
  dds[0].textContent = prog.format || "Online";
  dds[1].textContent = prog.dates || "Ongoing";

  const actions = document.createElement("div");
  actions.className = "project-actions";

  const viewLink = document.createElement("a");
  viewLink.className = "btn btn-outline btn-sm";
  viewLink.href = prog.url;
  viewLink.target = "_blank";
  viewLink.rel = "noopener noreferrer";
  viewLink.textContent = "Open Program";

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "btn btn-primary btn-sm";
  addBtn.dataset.projectBtn = "true";
  addBtn.dataset.projectId = prog.id;

  const existing = userProjectsMap.get(prog.id);
  updateButtonUI(addBtn, existing ? existing.status : null);

  addBtn.addEventListener("click", () => {
    window.addToDashboard(
      {
        id: prog.id,
        name: prog.name,
        desc: prog.description,
        difficulty: prog.status === "upcoming" ? "Upcoming" : "Active YSWS",
        time: prog.dates || "Ongoing",
        reward: prog.format || "Hack Club Program",
        link: prog.url
      },
      addBtn
    );
  });

  actions.appendChild(viewLink);
  actions.appendChild(addBtn);

  card.appendChild(top);
  card.appendChild(title);
  card.appendChild(desc);
  card.appendChild(meta);
  card.appendChild(actions);

  return card;
}

function renderCatalog() {
  const catalogGrid = document.getElementById("catalogGrid");
  const arenaGrid = document.getElementById("arenaProjects");

  if (catalogGrid) {
    const activeTab = document.querySelector(".filter-tab.active");
    const filter = activeTab ? activeTab.dataset.filter : "all";
    const query = (document.getElementById("programSearch")?.value || "").trim().toLowerCase();

    catalogGrid.innerHTML = "";
    const filtered = hackClubPrograms.filter((p) => {
      const matchesCat = filter === "all" || p.category === filter;
      const matchesText =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query);
      return matchesCat && matchesText;
    });

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-box";
      empty.style.gridColumn = "1 / -1";
      empty.textContent = "No Hack Club programs matched your search.";
      catalogGrid.appendChild(empty);
      return;
    }

    filtered.forEach((prog) => catalogGrid.appendChild(createProgramCard(prog)));
  }

  if (arenaGrid) {
    const arenaKey = arenaGrid.dataset.arena;
    arenaGrid.innerHTML = "";
    const list = hackClubPrograms.filter((p) => p.arenas.includes(arenaKey));
    list.forEach((prog) => arenaGrid.appendChild(createProgramCard(prog)));
  }
}

export async function syncProjectButtons() {
  const activeUser = signedInUser || auth.currentUser;
  if (!activeUser) {
    userProjectsMap = new Map();
    document.querySelectorAll("[data-project-btn]").forEach((btn) => updateButtonUI(btn, null));
    return;
  }

  try {
    const projects = await loadProjects();
    userProjectsMap = new Map(projects.map((p) => [p.id, p]));
    document.querySelectorAll("[data-project-btn]").forEach((btn) => {
      const match = userProjectsMap.get(btn.dataset.projectId);
      updateButtonUI(btn, match ? match.status : null);
    });
  } catch (err) {
    console.error("Could not sync dashboard projects:", err);
  }
}

window.addToDashboard = async function (project, btn) {
  const activeUser = signedInUser || auth.currentUser;
  if (!activeUser) {
    showToast("Log in first to save Hack Club programs to your dashboard.", "info");
    setTimeout(() => {
      window.location.href = "login.html";
    }, 850);
    return;
  }

  const prevText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Adding...";

  try {
    const projects = await loadProjects();
    const exists = projects.find((p) => p.id === project.id);

    if (exists) {
      userProjectsMap.set(exists.id, exists);
      updateButtonUI(btn, exists.status);
      showToast(`${project.name} is already on your dashboard.`, "info");
      return;
    }

    await addProject(project);
    userProjectsMap.set(project.id, { ...project, status: "current" });
    updateButtonUI(btn, "current");
    showToast(`${project.name} added to your dashboard!`, "success");
  } catch (err) {
    btn.disabled = false;
    btn.textContent = prevText;
    showToast("Failed to add project. Please try again.", "error");
  }
};

// Setup catalog filters & search
const filterTabs = document.querySelectorAll(".filter-tab");
const searchInput = document.getElementById("programSearch");

filterTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    filterTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    renderCatalog();
  });
});

if (searchInput) {
  searchInput.addEventListener("input", renderCatalog);
}

renderCatalog();

authState(async (user) => {
  signedInUser = user;
  await syncProjectButtons();
});
