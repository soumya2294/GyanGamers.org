// ===== DOM refs =====
const scoreEl = document.getElementById("score");
const streakEl = document.getElementById("streak");
const leaderboardList = document.getElementById("leaderboardList");

// Profile modal
const profileBtn = document.getElementById("profileBtn");
const profileModal = document.getElementById("profileModal");
const closeModal = document.getElementById("closeModal");
const profileName = document.getElementById("profileName");
const profileClass = document.getElementById("profileClass");
const profileScore = document.getElementById("profileScore");
const profilePic = document.getElementById("profilePic");
const uploadPhoto = document.getElementById("uploadPhoto");

// Quiz
const quizContainer = document.getElementById("quizContainer");
const questionEl = document.getElementById("question");
const optionsEl = document.getElementById("options");
const nextBtn = document.getElementById("nextBtn");

// Submit button (created once)
const submitBtn = document.createElement("button");
submitBtn.id = "submitBtn";
submitBtn.style.display = "none";
submitBtn.disabled = true;
quizContainer.appendChild(submitBtn);

// Selectors
const classSelect = document.getElementById("classSelect");
const languageSelect = document.getElementById("languageSelect");
const startBtn = document.getElementById("startBtn");

// ===== Translation Dictionary =====
const translations = {
  English: {
    submit: "Submit Answer",
    next: "Next",
    start: "Start Quiz",
    score: "Score",
    streak: "Streak",
    leaderboard: "Leaderboard",
    rank: "Rank",
    selectSubject: "⚠️ Please select a subject first!",
    finished: "🎉 Quiz finished! Final Score: ",
    error: "❌ Error connecting to server",
  },
  Hindi: {
    submit: "उत्तर जमा करें",
    next: "आगे",
    start: "क्विज़ शुरू करें",
    score: "अंक",
    streak: "लगातार सही",
    leaderboard: "लीडरबोर्ड",
    rank: "[translate:रैंक]",
    selectSubject: "⚠️ कृपया पहले विषय चुनें!",
    finished: "🎉 क्विज़ समाप्त! अंतिम स्कोर: ",
    error: "❌ सर्वर से कनेक्ट करने में त्रुटि",
  },
  Bengali: {
    submit: "উত্তর জমা দিন",
    next: "পরবর্তী",
    start: "কুইজ শুরু করুন",
    score: "স্কোর",
    streak: "ধারাবাহিক",
    leaderboard: "লিডারবোর্ড",
    rank: "[translate:র‌্যাঙ্ক]",
    selectSubject: "⚠️ অনুগ্রহ করে প্রথমে একটি বিষয় নির্বাচন করুন!",
    finished: "🎉 কুইজ শেষ! চূড়ান্ত স্কোর: ",
    error: "❌ সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে",
  },
};

// ===== State =====
let score = 0;
let streak = 0;
let leaderboardData = JSON.parse(localStorage.getItem("leaderboard")) || [];
let playerName = "Player";
let playerClass = "6";
let photoData = localStorage.getItem("profilePic") || "";
let selectedSubject = "";
let currentQuestionIndex = 0;
let quizData = [];
let selectedOption = null;
let correctAnswerCache = null;
let locked = false;
let currentLanguage = localStorage.getItem("appLanguage") || "English";

// ===== Rank system =====
const RANKS = [
  { name: "Bronze I", min: 0 },
  { name: "Bronze II", min: 50 },
  { name: "Bronze III", min: 100 },
  { name: "Silver I", min: 150 },
  { name: "Silver II", min: 200 },
  { name: "Silver III", min: 250 },
  { name: "Gold I", min: 300 },
  { name: "Gold II", min: 350 },
  { name: "Gold III", min: 400 },
  { name: "Platinum I", min: 450 },
  { name: "Platinum II", min: 500 },
  { name: "Platinum III", min: 550 },
  { name: "Diamond I", min: 600 },
  { name: "Diamond II", min: 650 },
  { name: "Diamond III", min: 700 },
  { name: "Godlike", min: 750 },
];

function getRank(v) {
  let rank = RANKS[0].name;
  for (const r of RANKS) {
    if (v >= r.min) rank = r.name;
    else break;
  }
  return rank;
}

function rankIcon(rankName) {
  if (rankName.startsWith("Bronze")) return "🥉";
  if (rankName.startsWith("Silver")) return "🥈";
  if (rankName.startsWith("Gold")) return "🥇";
  if (rankName.startsWith("Platinum")) return "💠";
  if (rankName.startsWith("Diamond")) return "🔷";
  if (rankName === "Godlike") return "⚡";
  return "⭐";
}

// ===== Profile save/load (no badges persisted) =====
function saveProfileData() {
  const profileData = {
    name: playerName,
    class: playerClass,
    score,
    photo: photoData,
  };
  localStorage.setItem("profileData", JSON.stringify(profileData));
}

function loadProfileData() {
  const saved = JSON.parse(localStorage.getItem("profileData"));
  if (saved) {
    profileName.textContent = saved.name;
    profileClass.textContent = saved.class;
    profileScore.textContent = saved.score || 0;
    if (saved.photo) profilePic.src = saved.photo;
  }
}

// ===== Apply UI Translations =====
function updateUITranslations() {
  const t = translations[currentLanguage] || translations.English;

  submitBtn.textContent = t.submit;
  nextBtn.textContent = t.next;
  if (startBtn) startBtn.textContent = t.start;

  document.getElementById("scoreLabel").textContent = t.score + ":";
  document.getElementById("streakLabel").textContent = t.streak + ":";
  document.getElementById("leaderboardTitle").textContent = t.leaderboard;
  const rl = document.getElementById("rankLabel");
  if (rl) rl.textContent = (t.rank || "Rank") + ":";
}

// ===== Language handling =====
if (languageSelect) {
  languageSelect.value = currentLanguage;
  languageSelect.addEventListener("change", () => {
    currentLanguage = languageSelect.value;
    localStorage.setItem("appLanguage", currentLanguage);
    updateUITranslations();

    if (quizData.length && quizContainer.style.display !== "none") {
      if (confirm("Change language and reload questions?")) {
        startMission(true);
      }
    }
  });
}

// ===== Subject selection (no popup; highlight only) =====
const subjectButtons = document.querySelectorAll(".subject");
subjectButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedSubject = btn.innerText.replace(/[^a-zA-Z ]/g, "").trim();
    subjectButtons.forEach((b) => b.classList.remove("selected-subject"));
    btn.classList.add("selected-subject");
  });
});

// ===== Start mission (fetch questions) =====
startBtn.addEventListener("click", () => startMission(false));

async function startMission(forceReload) {
  playerName = document.getElementById("heroName").value || "Player";
  playerClass = classSelect ? classSelect.value : "6";

  if (!selectedSubject) {
    alert(translations[currentLanguage].selectSubject);
    return;
  }

  try {
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: selectedSubject,
        studentClass: playerClass,
        language: currentLanguage,
      }),
    });

    const data = await res.json();

    if (data.questions) {
      quizData = data.questions;
      currentQuestionIndex = 0;
      score = 0;
      streak = 0;
      updateStatsUI();
      showQuestion();
    } else {
      alert("⚠️ Failed to load questions");
    }
  } catch (err) {
    console.error("Error fetching quiz:", err);
    alert(translations[currentLanguage].error);
  }
}

// ===== Render current question =====
function showQuestion() {
  const q = quizData[currentQuestionIndex];
  if (!q) {
    endQuiz();
    return;
  }

  quizContainer.style.display = "block";
  locked = false;
  selectedOption = null;
  correctAnswerCache = q.answer;

  questionEl.innerHTML = q.question;

  // Build options
  optionsEl.innerHTML = "";
  q.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt;
    btn.type = "button";
    btn.addEventListener("click", () => onOptionClick(btn, opt));
    optionsEl.appendChild(btn);
  });

  // Controls
  submitBtn.style.display = "inline-block";
  submitBtn.disabled = true;
  nextBtn.style.display = "none";
}

// ===== Option click (select only) =====
function onOptionClick(btn, value) {
  if (locked) return;

  [...optionsEl.children].forEach((b) => b.classList.remove("selected"));
  btn.classList.add("selected");
  selectedOption = value;
  submitBtn.disabled = false;
}

// ===== Submit selected answer =====
submitBtn.addEventListener("click", () => {
  if (locked || !selectedOption) return;

  locked = true;
  submitBtn.disabled = true;

  // Lock options
  [...optionsEl.children].forEach((b) => (b.disabled = true));

  const isCorrect = selectedOption === correctAnswerCache;

  if (isCorrect) {
    score += 10;
    streak++;
  } else {
    streak = 0;
  }

  // Feedback
  [...optionsEl.children].forEach((b) => {
    if (b.textContent === correctAnswerCache) b.classList.add("correct");
    if (b.textContent === selectedOption && !isCorrect) b.classList.add("incorrect");
  });

  updateStatsUI();
  nextBtn.style.display = "inline-block";
});

// ===== Next question =====
nextBtn.addEventListener("click", () => {
  currentQuestionIndex++;
  showQuestion();
});

// ===== End quiz =====
function endQuiz() {
  alert(translations[currentLanguage].finished + score);
  saveToLeaderboard(playerName, score);
  updateLeaderboard();
  quizContainer.style.display = "none";
  profileScore.textContent = score;
  saveProfileData();
}

// ===== Stats UI =====
function updateStatsUI() {
  scoreEl.textContent = String(score);
  streakEl.textContent = String(streak);

  const rank = getRank(score);
  const rv = document.getElementById("rankValue");
  if (rv) rv.textContent = `${rankIcon(rank)} ${rank}`;
}

// ===== Leaderboard =====
function saveToLeaderboard(name, scoreVal) {
  const existing = leaderboardData.find((p) => p.name === name);
  if (existing) {
    if (scoreVal > existing.score) existing.score = scoreVal;
  } else {
    leaderboardData.push({ name, score: scoreVal });
  }
  leaderboardData.sort((a, b) => b.score - a.score);
  leaderboardData = leaderboardData.slice(0, 5);
  localStorage.setItem("leaderboard", JSON.stringify(leaderboardData));
}

function updateLeaderboard() {
  leaderboardList.innerHTML = "";
  leaderboardData
    .slice()
    .sort((a, b) => b.score - a.score)
    .forEach((player, index) => {
      const li = document.createElement("li");
      const icon = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "⭐";
      li.innerHTML = `<span class="rank">${icon}</span> ${player.name} - ${player.score} pts`;
      leaderboardList.appendChild(li);
    });
}

// ===== Modal events =====
profileBtn.addEventListener("click", () => {
  loadProfileData();
  profileModal.style.display = "block";
});
closeModal.addEventListener("click", () => {
  profileModal.style.display = "none";
});
window.addEventListener("click", (e) => {
  if (e.target === profileModal) profileModal.style.display = "none";
});

// ===== Upload photo =====
uploadPhoto.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    profilePic.src = e.target.result;
    photoData = e.target.result;
    saveProfileData();
  };
  reader.readAsDataURL(file);
});

// ===== Rank info dialog wiring (runs after DOM is ready) =====
document.addEventListener("DOMContentLoaded", () => {
  const rankInfoBtn = document.getElementById("rankInfoBtn");
  const rankDialog  = document.getElementById("rankDialog");
  const rankListEl  = document.querySelector("#rankDialog ul");

  if (!rankInfoBtn || !rankDialog || !rankListEl) {
    console.warn("[RankDialog] Missing elements", { rankInfoBtn, rankDialog, rankListEl }); // diagnostic
    return;
  }

  if (typeof rankDialog.showModal !== "function") {
    console.warn("[RankDialog] dialog.showModal() not supported; using non‑modal fallback"); // feature check
    rankInfoBtn.addEventListener("click", () => {
      // Non‑modal fallback
      rankDialog.setAttribute("open", "");
      populateList();
    });
    rankDialog.addEventListener("click", (e) => {
      const rect = rankDialog.getBoundingClientRect();
      const inDialog = e.clientX >= rect.left && e.clientX <= rect.right &&
                       e.clientY >= rect.top  && e.clientY <= rect.bottom;
      if (!inDialog) rankDialog.removeAttribute("open");
    });
    return;
  }

  function populateList() {
    rankListEl.innerHTML = "";
    RANKS.forEach(r => {
      const li = document.createElement("li");
      li.innerHTML = `${rankIcon(r.name)} ${r.name} — ${r.min}+ pts`;
      rankListEl.appendChild(li);
    });
  }

  let lastFocused = null;

  rankInfoBtn.addEventListener("click", () => {
    populateList();
    lastFocused = document.activeElement;
    rankDialog.showModal(); // proper modal with backdrop + Esc [web:50]
  });

  // Click outside panel closes the dialog
  rankDialog.addEventListener("click", (e) => {
    const rect = rankDialog.getBoundingClientRect();
    const inDialog = e.clientX >= rect.left && e.clientX <= rect.right &&
                     e.clientY >= rect.top  && e.clientY <= rect.bottom;
    if (!inDialog) rankDialog.close(); // close API [web:50]
  });

  // Restore focus to trigger after close for a11y
  rankDialog.addEventListener("close", () => {
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus(); // return focus to opener [web:109]
    }
  });
});

// ===== Init =====
document.addEventListener("DOMContentLoaded", () => {
  updateUITranslations();
  updateStatsUI();
  updateLeaderboard();
});
