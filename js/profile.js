import {
  authState,
  saveProfile,
  loadProfile,
  loadProjects,
  loadBadges
} from "./firebase.js";
import { showToast } from "./site.js";

const profileForm = document.getElementById("profileForm");
const saveBtn = document.getElementById("saveBtn");

const usernameInput = document.getElementById("username");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const dobInput = document.getElementById("dob");
const ageInput = document.getElementById("age");
const foodInput = document.getElementById("food");
const skillInput = document.getElementById("skill");
const sportInput = document.getElementById("sport");
const hobbyInput = document.getElementById("hobby");
const goalInput = document.getElementById("goal");
const bioInput = document.getElementById("bio");

const avatarEl = document.getElementById("avatar");
const profileUsernameEl = document.getElementById("profileUsername");
const profileBioEl = document.getElementById("profileBio");

const currentCountEl = document.getElementById("currentCount");
const pendingCountEl = document.getElementById("pendingCount");
const completedCountEl = document.getElementById("completedCount");
const badgeCountEl = document.getElementById("badgeCount");
const currentStreakEl = document.getElementById("currentStreak");
const highestStreakEl = document.getElementById("highestStreak");

authState(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  try {
    await loadEverything();
  } catch (err) {
    console.error("Profile load error:", err);
    showToast("Could not load profile details.", "error");
  }
});

function updatePreview(nameVal, bioVal) {
  const display = nameVal?.trim() || "Builder";
  profileUsernameEl.textContent = display;
  avatarEl.textContent = display[0].toUpperCase();
  profileBioEl.textContent = bioVal?.trim() || "Building with Elyra Club";
}

async function loadEverything() {
  const profile = await loadProfile();

  if (profile) {
    usernameInput.value = profile.username || "";
    nameInput.value = profile.name || "";
    emailInput.value = profile.email || "";
    phoneInput.value = profile.phone || "";
    dobInput.value = profile.dob || "";
    ageInput.value = profile.age || "";
    foodInput.value = profile.food || "";
    skillInput.value = profile.skill || "";
    sportInput.value = profile.sport || "";
    hobbyInput.value = profile.hobby || "";
    goalInput.value = profile.goal || "";
    bioInput.value = profile.bio || "";

    updatePreview(profile.username || profile.name, profile.bio);

    currentStreakEl.textContent = profile.currentStreak || 1;
    highestStreakEl.textContent = profile.highestStreak || 1;
  }

  const projects = await loadProjects();
  currentCountEl.textContent = projects.filter((p) => p.status === "current").length;
  pendingCountEl.textContent = projects.filter((p) => p.status === "pending").length;
  completedCountEl.textContent = projects.filter((p) => p.status === "completed").length;

  const badges = await loadBadges();
  badgeCountEl.textContent = badges.length;
}

usernameInput.addEventListener("input", () => {
  updatePreview(usernameInput.value, bioInput.value);
});

bioInput.addEventListener("input", () => {
  updatePreview(usernameInput.value || nameInput.value, bioInput.value);
});

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    await saveProfile({
      username: usernameInput.value.trim(),
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput.value.trim(),
      dob: dobInput.value,
      age: ageInput.value.trim(),
      food: foodInput.value.trim(),
      skill: skillInput.value.trim(),
      sport: sportInput.value.trim(),
      hobby: hobbyInput.value.trim(),
      goal: goalInput.value.trim(),
      bio: bioInput.value.trim()
    });

    showToast("Profile updated!");
    saveBtn.textContent = "Saved";
    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 850);
  } catch (err) {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Profile";
    showToast("Could not save profile. Please try again.");
  }
});
