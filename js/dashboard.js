import {
  authState,
  loadProfile,
  loadProjects,
  addProject,
  submitProject,
  approveProject,
  rejectProject,
  deleteProject,
  loadBadges,
  updateStreak
} from "./firebase.js";
import { showToast } from "./site.js";

const currentEl = document.getElementById("current");
const pendingEl = document.getElementById("pending");
const completedEl = document.getElementById("completed");
const badgesEl = document.getElementById("badges");
const streakEl = document.getElementById("streak");
const quoteEl = document.getElementById("quote");

const modal = document.getElementById("modal");
const submissionModal = document.getElementById("submissionModal");
const approvalModal = document.getElementById("approvalModal");
const customModal = document.getElementById("customModal");

const submissionForm = document.getElementById("submissionForm");
const submitBtn = document.getElementById("submitBtn");
const customForm = document.getElementById("customForm");
const addCustomBtn = document.getElementById("addCustomBtn");
const openCustomBtn = document.getElementById("openCustomBtn");

const approvedMode = document.getElementById("approvedMode");
const rejectedMode = document.getElementById("rejectedMode");
const approvedFields = document.getElementById("approvedFields");
const rejectedFields = document.getElementById("rejectedFields");
const approveBtn = document.getElementById("approveBtn");
const rejectBtn = document.getElementById("rejectBtn");

let selectedProject = null;

function openDialog(el) {
  if (!el) return;
  el.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeDialog(el) {
  if (!el) return;
  el.classList.remove("open");
  const stillOpen = [modal, submissionModal, approvalModal, customModal].some(
    (d) => d && d.classList.contains("open")
  );
  if (!stillOpen) {
    document.body.style.overflow = "";
  }
}

function safeHref(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function makeEmptyBox(text, showCatalogLink = false) {
  const box = document.createElement("p");
  box.className = "empty-box";
  box.textContent = text + (showCatalogLink ? " " : "");
  if (showCatalogLink) {
    const link = document.createElement("a");
    link.href = "projects.html";
    link.textContent = "Browse Hack Club programs";
    box.appendChild(link);
  }
  return box;
}

authState(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  try {
    const profile = await loadProfile();
    const usernameEl = document.getElementById("username");
    if (usernameEl) {
      usernameEl.textContent = profile?.username || profile?.name || "Builder";
    }
    await renderDashboard();
  } catch (err) {
    console.error("Dashboard load error:", err);
    showToast("Could not load dashboard data. Please refresh.", "error");
  }
});

async function renderDashboard() {
  const allProjects = await loadProjects();

  currentEl.innerHTML = "";
  pendingEl.innerHTML = "";
  completedEl.innerHTML = "";

  const groups = {
    current: [],
    pending: [],
    completed: []
  };

  allProjects.forEach((p) => {
    if (p.status === "pending") groups.pending.push(p);
    else if (p.status === "completed") groups.completed.push(p);
    else groups.current.push(p);
  });

  function renderGroup(container, list, emptyText, linkToCatalog = false) {
    if (list.length === 0) {
      container.appendChild(makeEmptyBox(emptyText, linkToCatalog));
      return;
    }

    list.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "project-row";

      const name = document.createElement("strong");
      name.textContent = p.name || "Untitled Project";

      const meta = document.createElement("span");
      meta.textContent = [p.difficulty, p.reward].filter(Boolean).join(" • ") || "View details";

      btn.appendChild(name);
      btn.appendChild(meta);
      btn.addEventListener("click", () => openProject(p));
      container.appendChild(btn);
    });
  }

  renderGroup(currentEl, groups.current, "No active projects yet.", true);
  renderGroup(pendingEl, groups.pending, "No submissions waiting for approval.");
  renderGroup(completedEl, groups.completed, "Completed builds and approvals appear here.");

  await renderBadges();
  await renderStreak();
}

function addMetaField(dl, label, value) {
  if (!value) return;
  const item = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;
  item.appendChild(dt);
  item.appendChild(dd);
  dl.appendChild(item);
}

function openProject(project) {
  selectedProject = project;
  modal.innerHTML = "";

  const panel = document.createElement("div");
  panel.className = "modal-panel";

  const header = document.createElement("div");
  header.className = "modal-header";

  const titleWrap = document.createElement("div");
  const title = document.createElement("h2");
  title.id = "modalTitle";
  title.style.fontSize = "22px";
  title.textContent = project.name || "Project";

  const statusTag = document.createElement("span");
  statusTag.className =
    project.status === "completed"
      ? "tag tag-green"
      : project.status === "pending"
      ? "tag tag-amber"
      : "tag tag-blue";
  statusTag.style.marginTop = "8px";
  statusTag.textContent = project.status || "current";

  titleWrap.appendChild(title);
  titleWrap.appendChild(statusTag);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "modal-close";
  closeBtn.setAttribute("aria-label", "Close project details");
  closeBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  closeBtn.addEventListener("click", () => closeDialog(modal));

  header.appendChild(titleWrap);
  header.appendChild(closeBtn);
  panel.appendChild(header);

  if (project.description) {
    const desc = document.createElement("p");
    desc.style.color = "var(--muted)";
    desc.style.fontSize = "14.5px";
    desc.textContent = project.description;
    panel.appendChild(desc);
  }

  const dl = document.createElement("dl");
  dl.className = "project-meta";
  dl.style.marginTop = "16px";
  addMetaField(dl, "Track", project.difficulty);
  addMetaField(dl, "Window", project.time);
  addMetaField(dl, "Format", project.reward);
  addMetaField(dl, "Added", project.addedAt);
  addMetaField(dl, "Submitted", project.submittedAt);
  addMetaField(dl, "Completed", project.completedAt);
  panel.appendChild(dl);

  if (project.rejectReason) {
    const note = document.createElement("p");
    note.className = "form-msg error";
    note.style.marginTop = "14px";
    note.textContent = "Feedback: " + project.rejectReason;
    panel.appendChild(note);
  }

  if (project.approvalMessage) {
    const note = document.createElement("p");
    note.className = "form-msg success";
    note.style.marginTop = "14px";
    note.textContent = "Review note: " + project.approvalMessage;
    panel.appendChild(note);
  }

  const actions = document.createElement("div");
  actions.style.display = "grid";
  actions.style.gap = "10px";
  actions.style.marginTop = "20px";

  const programUrl = safeHref(project.link);
  if (programUrl) {
    const openLink = document.createElement("a");
    openLink.className = "btn btn-outline";
    openLink.href = programUrl;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.textContent = "Open Program Guide";
    actions.appendChild(openLink);
  }

  if (project.status === "current") {
    const submitAction = document.createElement("button");
    submitAction.type = "button";
    submitAction.className = "btn btn-primary";
    submitAction.textContent = "Submit for Approval";
    submitAction.addEventListener("click", () => {
      document.getElementById("githubLink").value = project.github || "";
      document.getElementById("demoLink").value = project.demo || "";
      document.getElementById("hackatimeProject").value = project.hackatime || "";
      document.getElementById("submittedImage").value = project.submittedImage || "";
      document.getElementById("submissionDesc").value = project.description || "";
      openDialog(submissionModal);
    });
    actions.appendChild(submitAction);
  } else if (project.status === "pending") {
    const reviewAction = document.createElement("button");
    reviewAction.type = "button";
    reviewAction.className = "btn btn-primary";
    reviewAction.textContent = "Review Submission";
    reviewAction.addEventListener("click", () => {
      approvedFields.style.display = "none";
      rejectedFields.style.display = "none";
      openDialog(approvalModal);
    });
    actions.appendChild(reviewAction);
  }

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "btn btn-danger";
  removeBtn.textContent = "Remove Project";
  removeBtn.addEventListener("click", async () => {
    removeBtn.disabled = true;
    removeBtn.textContent = "Removing...";
    try {
      await deleteProject(selectedProject.id);
      closeDialog(modal);
      await renderDashboard();
      showToast("Project removed from dashboard.", "info");
    } catch (err) {
      removeBtn.disabled = false;
      removeBtn.textContent = "Remove Project";
      showToast("Could not remove project.", "error");
    }
  });
  actions.appendChild(removeBtn);

  panel.appendChild(actions);
  modal.appendChild(panel);
  openDialog(modal);
}

// Modal close listeners
[modal, submissionModal, approvalModal, customModal].forEach((backdrop) => {
  if (!backdrop) return;
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeDialog(backdrop);
  });
});

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.closeModal);
    if (target) closeDialog(target);
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeDialog(submissionModal);
    closeDialog(approvalModal);
    closeDialog(customModal);
    closeDialog(modal);
  }
});

// Add custom project directly from dashboard
if (openCustomBtn && customModal) {
  openCustomBtn.addEventListener("click", () => openDialog(customModal));
}

if (customForm) {
  customForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    addCustomBtn.disabled = true;
    addCustomBtn.textContent = "Adding...";

    try {
      await addProject({
        name: document.getElementById("customName").value.trim(),
        desc: document.getElementById("customDesc").value.trim(),
        difficulty: document.getElementById("customArena").value,
        time: "Self-paced",
        reward: "Club Ship",
        link: document.getElementById("customLink").value.trim()
      });

      customForm.reset();
      closeDialog(customModal);
      await renderDashboard();
      showToast("Custom project added to your active queue!", "success");
    } catch (err) {
      showToast("Could not add project. Please try again.", "error");
    } finally {
      addCustomBtn.disabled = false;
      addCustomBtn.textContent = "Add Project";
    }
  });
}

// Submit build for review
submissionForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!selectedProject) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";

  try {
    await submitProject(selectedProject.id, {
      github: document.getElementById("githubLink").value.trim(),
      demo: document.getElementById("demoLink").value.trim(),
      hackatime: document.getElementById("hackatimeProject").value.trim(),
      description: document.getElementById("submissionDesc").value.trim(),
      submittedImage: document.getElementById("submittedImage").value.trim()
    });

    closeDialog(submissionModal);
    closeDialog(modal);
    await renderDashboard();
    showToast("Submitted for club review!", "success");
  } catch (err) {
    showToast("Could not submit project. Please retry.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit for Approval";
  }
});

// Review modal actions
approvedMode.addEventListener("click", () => {
  approvedFields.style.display = "block";
  rejectedFields.style.display = "none";
});

rejectedMode.addEventListener("click", () => {
  rejectedFields.style.display = "block";
  approvedFields.style.display = "none";
});

approveBtn.addEventListener("click", async () => {
  if (!selectedProject) return;
  approveBtn.disabled = true;
  approveBtn.textContent = "Saving...";

  try {
    await approveProject(selectedProject.id, {
      approvalImage: document.getElementById("approvalImage").value.trim(),
      approvalMessage: document.getElementById("approvalMessage").value.trim(),
      approvedAt: document.getElementById("approvalDate").value
    });

    closeDialog(approvalModal);
    closeDialog(modal);
    await renderDashboard();
    showToast("Project marked as completed!", "success");
  } catch (err) {
    showToast("Could not save approval.", "error");
  } finally {
    approveBtn.disabled = false;
    approveBtn.textContent = "Save Approved Status";
  }
});

rejectBtn.addEventListener("click", async () => {
  if (!selectedProject) return;
  rejectBtn.disabled = true;
  rejectBtn.textContent = "Saving...";

  try {
    await rejectProject(selectedProject.id, {
      rejectReason: document.getElementById("rejectReason").value.trim(),
      rejectImage: document.getElementById("rejectImage").value.trim(),
      rejectedAt: document.getElementById("rejectDate").value
    });

    closeDialog(approvalModal);
    closeDialog(modal);
    await renderDashboard();
    showToast("Returned to active queue with feedback.", "info");
  } catch (err) {
    showToast("Could not update status.", "error");
  } finally {
    rejectBtn.disabled = false;
    rejectBtn.textContent = "Return to Active Queue";
  }
});

// Badges and daily streak
async function renderBadges() {
  const arr = await loadBadges();
  badgesEl.innerHTML = "";

  if (!arr.length) {
    badgesEl.appendChild(makeEmptyBox("Complete a submitted project to earn your first badge."));
    return;
  }

  arr.forEach((b) => {
    const tag = document.createElement("span");
    tag.className = "tag tag-blue";
    tag.textContent = b.title;
    badgesEl.appendChild(tag);
  });
}

async function renderStreak() {
  await updateStreak();
  const profile = await loadProfile();
  const current = profile?.currentStreak || 1;
  const highest = profile?.highestStreak || 1;

  streakEl.innerHTML = "";

  const number = document.createElement("div");
  number.className = "mono";
  number.style.fontSize = "32px";
  number.style.fontWeight = "800";
  number.textContent = `${current} Day${current === 1 ? "" : "s"}`;

  const sub = document.createElement("p");
  sub.style.marginTop = "4px";
  sub.style.fontSize = "13.5px";
  sub.style.color = "var(--muted)";
  sub.textContent = `Best streak: ${highest} day${highest === 1 ? "" : "s"}`;

  const days = document.createElement("div");
  days.className = "streak-grid";
  const activeMod = ((current - 1) % 7) + 1;
  for (let i = 1; i <= 7; i++) {
    const box = document.createElement("div");
    box.className = "streak-box" + (i <= activeMod ? " active" : "");
    box.textContent = "D" + i;
    days.appendChild(box);
  }

  streakEl.appendChild(number);
  streakEl.appendChild(sub);
  streakEl.appendChild(days);
}

const notes = [
  "Ship small prototypes early, then iterate in public.",
  "A working demo beats a perfect plan sitting in drafts.",
  "Every commit moves your build closer to the showcase.",
  "Ask another member to test your project before submitting.",
  "Track your coding time with Hackatime so every hour counts."
];

quoteEl.textContent = notes[Math.floor(Math.random() * notes.length)];

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    await logout();
    window.location.href = "index.html";
  });
}
