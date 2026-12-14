import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDi1ND91tW2RP23926SoY6j9GX9vKGCSOQ",
  authDomain: "nova-club-vinayak.firebaseapp.com",
  projectId: "nova-club-vinayak",
  storageBucket: "nova-club-vinayak.firebasestorage.app",
  messagingSenderId: "515398263626",
  appId: "1:515398263626:web:bbf69430e0f960f48617b3"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export function getCurrentUser() {
  return auth.currentUser;
}

export function authState(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function logout() {
  localStorage.removeItem("elyraUser");
  await signOut(auth);
}

export function formatAuthError(error) {
  const code = error?.code || "";
  const map = {
    "auth/email-already-in-use": "An account with this email already exists. Try logging in instead.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must be at least 6 characters long.",
    "auth/user-not-found": "No member account found for that email.",
    "auth/wrong-password": "Incorrect password. Try again or reset your password.",
    "auth/invalid-credential": "Email or password did not match our records.",
    "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
    "auth/network-request-failed": "Network error. Check your internet connection and retry."
  };
  return map[code] || error?.message || "Something went wrong. Please try again.";
}

export async function registerMember(member) {
  const userCred = await createUserWithEmailAndPassword(auth, member.email, member.password);
  const today = new Date().toLocaleDateString();

  await setDoc(doc(db, "members", userCred.user.uid), {
    name: member.name || "",
    username: member.username || member.name?.split(" ")[0] || "builder",
    age: member.age || "",
    email: member.email || "",
    phone: member.phone || "",
    className: member.className || "",
    school: member.school || "",
    city: member.city || "",
    skills: Array.isArray(member.skills) ? member.skills : [],
    currentStreak: 1,
    highestStreak: 1,
    lastVisit: new Date().toDateString(),
    createdAt: today
  }, { merge: true });

  return userCred.user;
}

export async function loginMember(email, password) {
  const userCred = await signInWithEmailAndPassword(auth, email, password);
  return userCred.user;
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

// user profile
export async function saveProfile(profile) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in first");

  await setDoc(
    doc(db, "members", user.uid),
    {
      username: profile.username || "",
      name: profile.name || "",
      email: profile.email || "",
      phone: profile.phone || "",
      dob: profile.dob || "",
      age: profile.age || "",
      food: profile.food || "",
      skill: profile.skill || "",
      sport: profile.sport || "",
      hobby: profile.hobby || "",
      goal: profile.goal || "",
      bio: profile.bio || "",
      avatar: profile.avatar || "",
      updatedAt: new Date().toLocaleDateString()
    },
    { merge: true }
  );
}

export async function loadProfile() {
  const user = auth.currentUser;
  if (!user) return null;

  const snap = await getDoc(doc(db, "members", user.uid));
  return snap.exists() ? snap.data() : null;
}

// saved & active projects
export async function addProject(project) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in first");

  const profile = await loadProfile();
  const projectId =
    project.id ||
    (project.name || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now().toString().slice(-4);

  await setDoc(doc(db, "members", user.uid, "projects", projectId), {
    id: projectId,
    name: project.name,
    username: profile?.username || profile?.name || "builder",
    status: "current",
    difficulty: project.difficulty || "Custom",
    time: project.time || "Self-paced",
    reward: project.reward || "Club Showcase",
    github: "",
    demo: "",
    hackatime: "",
    description: project.desc || "",
    submittedImage: "",
    approvalImage: "",
    approvalMessage: "",
    rejectReason: "",
    rejectImage: "",
    addedAt: new Date().toLocaleDateString(),
    submittedAt: "",
    approvedAt: "",
    rejectedAt: "",
    completedAt: "",
    link: project.link || ""
  });
}

export async function loadProjects() {
  const user = auth.currentUser;
  if (!user) return [];

  const snap = await getDocs(collection(db, "members", user.uid, "projects"));
  const list = [];
  snap.forEach((d) => list.push(d.data()));
  return list;
}

export async function updateProject(projectId, data) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in first");

  await updateDoc(doc(db, "members", user.uid, "projects", projectId), data);
}

export async function deleteProject(projectId) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in first");

  await deleteDoc(doc(db, "members", user.uid, "projects", projectId));
}

// project submit & review
export async function submitProject(projectId, data) {
  await updateProject(projectId, {
    status: "pending",
    github: data.github || "",
    demo: data.demo || "",
    hackatime: data.hackatime || "",
    description: data.description || "",
    submittedImage: data.submittedImage || "",
    submittedAt: new Date().toLocaleDateString()
  });
}

export async function approveProject(projectId, data) {
  await updateProject(projectId, {
    status: "completed",
    approvalImage: data.approvalImage || "",
    approvalMessage: data.approvalMessage || "",
    approvedAt: data.approvedAt || new Date().toLocaleDateString(),
    completedAt: new Date().toLocaleDateString()
  });

  await addBadge("Completed: " + projectId);
}

export async function rejectProject(projectId, data) {
  await updateProject(projectId, {
    status: "current",
    rejectReason: data.rejectReason || "",
    rejectImage: data.rejectImage || "",
    rejectedAt: data.rejectedAt || new Date().toLocaleDateString()
  });
}

// Badges
export async function addBadge(title) {
  const user = auth.currentUser;
  if (!user) return;

  const id = title.replaceAll(" ", "-").replace(/[^a-zA-Z0-9_-]/g, "");
  await setDoc(doc(db, "members", user.uid, "badges", id), {
    title,
    earnedAt: new Date().toLocaleDateString()
  });
}

export async function loadBadges() {
  const user = auth.currentUser;
  if (!user) return [];

  const snap = await getDocs(collection(db, "members", user.uid, "badges"));
  const list = [];
  snap.forEach((d) => list.push(d.data()));
  return list;
}

// Daily visit streak
export async function updateStreak() {
  const user = auth.currentUser;
  if (!user) return;

  const profile = await loadProfile();
  const today = new Date().toDateString();

  let streak = profile?.currentStreak || 1;
  let highest = profile?.highestStreak || 1;
  const lastVisit = profile?.lastVisit || null;

  if (lastVisit === today) {
    return;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (lastVisit === yesterday.toDateString()) {
    streak++;
  } else {
    streak = 1;
  }

  if (streak > highest) {
    highest = streak;
  }

  await setDoc(
    doc(db, "members", user.uid),
    {
      currentStreak: streak,
      highestStreak: highest,
      lastVisit: today
    },
    { merge: true }
  );
}
