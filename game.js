/**
 * R6 Siege: Guess Who? - Serverless PeerJS & Tactical AI Engine
 */

const PEER_PREFIX = "r6guesswho-";

const state = {
  mode: "online", // 'online' | 'solo'
  role: null, // 'host' | 'guest'
  peer: null,
  conn: null,
  roomId: null,

  phase: "lobby", // 'lobby' | 'setup' | 'playing' | 'gameover'
  roster: [], // 24 randomized operators for the current match
  eliminatedIds: new Set(),

  mySecretId: null,
  myLocked: false,
  oppSecretId: null,
  oppLocked: false,

  isMyTurn: false,
  guessMode: false,
  rematchRequested: false,
  oppRematchRequested: false,

  // Solo AI tracking
  aiPossibleIds: new Set()
};

// DOM References
const dom = {
  connDot: document.getElementById("connDot"),
  connStatus: document.getElementById("connStatus"),
  roomPill: document.getElementById("roomPill"),
  displayRoomId: document.getElementById("displayRoomId"),

  lobbyView: document.getElementById("lobbyView"),
  gameView: document.getElementById("gameView"),

  createRoomBtn: document.getElementById("createRoomBtn"),
  hostWaitBox: document.getElementById("hostWaitBox"),
  hostCodeDisplay: document.getElementById("hostCodeDisplay"),
  copyCodeBtn: document.getElementById("copyCodeBtn"),

  joinCodeInput: document.getElementById("joinCodeInput"),
  joinRoomBtn: document.getElementById("joinRoomBtn"),
  joinError: document.getElementById("joinError"),
  soloModeBtn: document.getElementById("soloModeBtn"),

  gameBanner: document.getElementById("gameBanner"),
  phaseTag: document.getElementById("phaseTag"),
  bannerTitle: document.getElementById("bannerTitle"),
  setupActions: document.getElementById("setupActions"),
  playActions: document.getElementById("playActions"),
  randomSecretBtn: document.getElementById("randomSecretBtn"),
  lockSecretBtn: document.getElementById("lockSecretBtn"),
  finalGuessBtn: document.getElementById("finalGuessBtn"),
  endTurnBtn: document.getElementById("endTurnBtn"),

  operatorGrid: document.getElementById("operatorGrid"),
  remainingCount: document.getElementById("remainingCount"),
  secretOpDisplay: document.getElementById("secretOpDisplay"),
  opponentReadyBadge: document.getElementById("opponentReadyBadge"),

  chatLog: document.getElementById("chatLog"),
  quickReplyBar: document.getElementById("quickReplyBar"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),

  intelModal: document.getElementById("intelModal"),
  intelContent: document.getElementById("intelContent"),
  closeIntelBtn: document.getElementById("closeIntelBtn"),

  endModal: document.getElementById("endModal"),
  endResultBadge: document.getElementById("endResultBadge"),
  endTitle: document.getElementById("endTitle"),
  endSubtitle: document.getElementById("endSubtitle"),
  revealGrid: document.getElementById("revealGrid"),
  rematchBtn: document.getElementById("rematchBtn"),
  backLobbyBtn: document.getElementById("backLobbyBtn"),
  rematchStatus: document.getElementById("rematchStatus")
};

/* ==========================================================================
   UTILITIES
   ========================================================================== */

function generateRoomCode(length = 5) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getBalancedRoster24() {
  const attackers = OPERATORS.filter((op) => op.side === "Attacker");
  const defenders = OPERATORS.filter((op) => op.side === "Defender");

  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
  const picked = [...shuffle(attackers).slice(0, 12), ...shuffle(defenders).slice(0, 12)];
  return shuffle(picked);
}

function getOpById(id) {
  return state.roster.find((op) => op.id === id) || OPERATORS.find((op) => op.id === id);
}

function setConnectionStatus(statusText, dotType) {
  dom.connStatus.textContent = statusText;
  dom.connDot.className = "status-dot";
  if (dotType) dom.connDot.classList.add(dotType);
}

function appendChat(sender, text) {
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  div.textContent = text;
  dom.chatLog.appendChild(div);
  dom.chatLog.scrollTop = dom.chatLog.scrollHeight;
}

/* ==========================================================================
   PEERJS MULTIPLAYER NETWORKING
   ========================================================================== */

function sendPacket(payload) {
  if (state.mode === "online" && state.conn && state.conn.open) {
    state.conn.send(payload);
  }
}

function setupConnectionHandlers(conn) {
  state.conn = conn;

  conn.on("open", () => {
    setConnectionStatus("CONNECTED // P2P LIVE", "online");
    dom.roomPill.classList.remove("hidden");
    dom.displayRoomId.textContent = state.roomId;

    if (state.role === "host") {
      const rosterIds = getBalancedRoster24().map((op) => op.id);
      sendPacket({ type: "INIT_MATCH", rosterIds });
      startMatchSetup(rosterIds);
    }
  });

  conn.on("data", (data) => handleIncomingPacket(data));

  conn.on("close", () => {
    setConnectionStatus("OPPONENT DISCONNECTED", "");
    appendChat("sys", "⚠️ Opponent disconnected from the match.");
  });

  conn.on("error", (err) => {
    console.error("Connection error:", err);
    appendChat("sys", "⚠️ Network connection error occurred.");
  });
}

function handleIncomingPacket(data) {
  switch (data.type) {
    case "INIT_MATCH":
      startMatchSetup(data.rosterIds);
      break;

    case "LOCK_SECRET":
      state.oppSecretId = data.secretId;
      state.oppLocked = true;
      dom.opponentReadyBadge.textContent = "OPPONENT: LOCKED IN";
      dom.opponentReadyBadge.className = "badge badge-ready";
      appendChat("sys", "Opponent has locked in their secret operator.");
      checkBothLocked(data.firstTurnRole);
      break;

    case "CHAT_MSG":
      appendChat("opp", data.text);
      if (data.isQuestion) {
        dom.quickReplyBar.classList.remove("hidden");
      }
      break;

    case "END_TURN":
      state.isMyTurn = true;
      dom.quickReplyBar.classList.add("hidden");
      appendChat("sys", "Opponent ended their turn. YOUR TURN.");
      updateBannerUI();
      break;

    case "FINAL_GUESS":
      handleOpponentFinalGuess(data.guessedId);
      break;

    case "REMATCH_REQ":
      state.oppRematchRequested = true;
      appendChat("sys", "Opponent wants a rematch!");
      if (state.rematchRequested && state.role === "host") {
        const rosterIds = getBalancedRoster24().map((op) => op.id);
        sendPacket({ type: "INIT_MATCH", rosterIds });
        startMatchSetup(rosterIds);
      }
      break;
  }
}

// Host Button
dom.createRoomBtn.addEventListener("click", () => {
  dom.createRoomBtn.disabled = true;
  state.mode = "online";
  state.role = "host";
  state.roomId = generateRoomCode(5);

  setConnectionStatus("INITIALIZING ROOM...", "waiting");
  state.peer = new Peer(PEER_PREFIX + state.roomId);

  state.peer.on("open", () => {
    setConnectionStatus("WAITING FOR OPPONENT...", "waiting");
    dom.hostWaitBox.classList.remove("hidden");
    dom.hostCodeDisplay.textContent = state.roomId;
  });

  state.peer.on("connection", (conn) => {
    setupConnectionHandlers(conn);
  });

  state.peer.on("error", (err) => {
    dom.createRoomBtn.disabled = false;
    setConnectionStatus("PEER ERROR", "");
    alert("Could not create room: " + err.type);
  });
});

// Copy Code
dom.copyCodeBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(state.roomId);
  dom.copyCodeBtn.textContent = "COPIED!";
  setTimeout(() => (dom.copyCodeBtn.textContent = "COPY CODE"), 1500);
});

dom.roomPill.addEventListener("click", () => {
  if (state.roomId) navigator.clipboard.writeText(state.roomId);
});

// Join Button
dom.joinRoomBtn.addEventListener("click", () => {
  const code = dom.joinCodeInput.value.trim().toUpperCase();
  if (code.length < 4) {
    dom.joinError.textContent = "Enter a valid room code.";
    return;
  }

  dom.joinError.textContent = "";
  dom.joinRoomBtn.disabled = true;
  state.mode = "online";
  state.role = "guest";
  state.roomId = code;

  setConnectionStatus("CONNECTING...", "waiting");
  state.peer = new Peer();

  state.peer.on("open", () => {
    const conn = state.peer.connect(PEER_PREFIX + code, { reliable: true });
    setupConnectionHandlers(conn);
  });

  state.peer.on("error", (err) => {
    dom.joinRoomBtn.disabled = false;
    setConnectionStatus("CONNECTION FAILED", "");
    dom.joinError.textContent = `Could not connect (${err.type}). Check the code.`;
  });
});

// Solo / Local Mode Button
dom.soloModeBtn.addEventListener("click", () => {
  state.mode = "solo";
  state.role = "host";
  setConnectionStatus("SOLO PRACTICE // VS AI", "online");
  const rosterIds = getBalancedRoster24().map((op) => op.id);
  startMatchSetup(rosterIds);
});

/* ==========================================================================
   MATCH SETUP & BOARD RENDERING
   ========================================================================== */

function startMatchSetup(rosterIds) {
  state.phase = "setup";
  state.roster = rosterIds.map((id) => getOpById(id));
  state.eliminatedIds.clear();
  state.mySecretId = null;
  state.myLocked = false;
  state.oppSecretId = null;
  state.oppLocked = false;
  state.guessMode = false;
  state.rematchRequested = false;
  state.oppRematchRequested = false;

  // Reset UI
  dom.lobbyView.classList.add("hidden");
  dom.gameView.classList.remove("hidden");
  dom.endModal.classList.add("hidden");
  dom.rematchStatus.classList.add("hidden");
  dom.rematchBtn.disabled = false;

  dom.setupActions.classList.remove("hidden");
  dom.playActions.classList.add("hidden");
  dom.lockSecretBtn.disabled = true;
  dom.randomSecretBtn.disabled = false;
  dom.chatLog.innerHTML = "";
  dom.quickReplyBar.classList.add("hidden");

  dom.secretOpDisplay.innerHTML = `<div class="empty-secret">Select an operator on the grid</div>`;
  dom.opponentReadyBadge.textContent = "OPPONENT: PICKING";
  dom.opponentReadyBadge.className = "badge badge-wait";

  // If Solo mode, AI picks a secret operator right away
  if (state.mode === "solo") {
    const randomAiOp = state.roster[Math.floor(Math.random() * state.roster.length)];
    state.oppSecretId = randomAiOp.id;
    state.oppLocked = true;
    state.aiPossibleIds = new Set(state.roster.map((o) => o.id));
    dom.opponentReadyBadge.textContent = "AI: LOCKED IN";
    dom.opponentReadyBadge.className = "badge badge-ready";
    appendChat("sys", "Solo Practice started. Select your secret operator and click Lock In.");
  } else {
    appendChat("sys", "Connected! Pick your secret operator to begin.");
  }

  updateBannerUI();
  renderBoard();
}

function renderBoard() {
  dom.operatorGrid.innerHTML = "";
  const activeFilter = document.querySelector(".filter-chip.active")?.dataset.filter || "all";

  state.roster.forEach((op) => {
    const card = document.createElement("div");
    card.className = "op-card";
    card.dataset.id = op.id;

    if (state.eliminatedIds.has(op.id)) card.classList.add("eliminated");
    if (state.mySecretId === op.id) card.classList.add("selected-secret");
    if (state.guessMode && !state.eliminatedIds.has(op.id)) card.classList.add("guess-target");

    // Highlight filter logic
    if (activeFilter !== "all") {
      const matches =
        (activeFilter === "Attacker" && op.side === "Attacker") ||
        (activeFilter === "Defender" && op.side === "Defender") ||
        (activeFilter === "speed-3" && op.speed === 3) ||
        (activeFilter === "speed-1" && op.speed === 1);
      if (!matches) card.classList.add("dimmed-filter");
    }

    card.innerHTML = `
      <div class="op-side-bar ${op.side}"></div>
      <div class="op-visual">
        <span class="op-ctu-badge">${op.ctu}</span>
        <button class="inspect-btn" title="Inspect Intel">i</button>
        <img src="${op.resolvedImage}" alt="${op.name}" loading="lazy" />
      </div>
      <div class="op-footer">
        <div class="op-name">${op.name}</div>
        <div class="op-meta">${op.side.slice(0, 3).toUpperCase()} • ${op.speed} SPD / ${op.armor} ARM</div>
      </div>
    `;

    // Left Click Handler
    card.addEventListener("click", (e) => {
      if (e.target.closest(".inspect-btn")) {
        openIntelModal(op);
        return;
      }
      handleCardClick(op);
    });

    // Right Click to Inspect Intel
    card.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      openIntelModal(op);
    });

    dom.operatorGrid.appendChild(card);
  });

  const remaining = 24 - state.eliminatedIds.size;
  dom.remainingCount.textContent = `${remaining} ACTIVE`;
}

function handleCardClick(op) {
  if (state.phase === "setup") {
    if (state.myLocked) return;
    selectSecretOperator(op);
  } else if (state.phase === "playing") {
    if (state.guessMode) {
      executeFinalGuess(op);
      return;
    }
    // Toggle elimination
    if (state.eliminatedIds.has(op.id)) {
      state.eliminatedIds.delete(op.id);
    } else {
      state.eliminatedIds.add(op.id);
    }
    renderBoard();
  }
}

function selectSecretOperator(op) {
  state.mySecretId = op.id;
  dom.lockSecretBtn.disabled = false;

  dom.secretOpDisplay.innerHTML = `
    <img src="${op.resolvedImage}" alt="${op.name}" />
    <div class="secret-details">
      <h4>${op.name}</h4>
      <p>${op.side} • ${op.ctu}<br/>${op.speed} Speed / ${op.armor} Armor • ${op.headgear}</p>
    </div>
  `;
  renderBoard();
}

dom.randomSecretBtn.addEventListener("click", () => {
  if (state.myLocked) return;
  const randomOp = state.roster[Math.floor(Math.random() * state.roster.length)];
  selectSecretOperator(randomOp);
});

dom.lockSecretBtn.addEventListener("click", () => {
  if (!state.mySecretId || state.myLocked) return;
  state.myLocked = true;
  dom.lockSecretBtn.disabled = true;
  dom.randomSecretBtn.disabled = true;

  // Host decides who goes first randomly
  const firstTurnRole = Math.random() < 0.5 ? "host" : "guest";

  sendPacket({
    type: "LOCK_SECRET",
    secretId: state.mySecretId,
    firstTurnRole: state.role === "host" ? firstTurnRole : null
  });

  appendChat("sys", `You locked in ${getOpById(state.mySecretId).name}.`);
  checkBothLocked(firstTurnRole);
});

function checkBothLocked(hostChosenFirstRole) {
  if (!state.myLocked || !state.oppLocked) {
    dom.bannerTitle.textContent = "WAITING FOR OPPONENT TO LOCK IN...";
    return;
  }

  state.phase = "playing";
  dom.setupActions.classList.add("hidden");
  dom.playActions.classList.remove("hidden");

  if (state.mode === "solo") {
    state.isMyTurn = true;
  } else if (state.role === "host") {
    state.isMyTurn = hostChosenFirstRole === "host";
  } else if (hostChosenFirstRole) {
    state.isMyTurn = hostChosenFirstRole === "guest";
  }

  appendChat(
    "sys",
    state.isMyTurn
      ? "🟢 MATCH LIVE! You have the first turn. Ask a question!"
      : "🟠 MATCH LIVE! Opponent goes first."
  );
  updateBannerUI();
}

function updateBannerUI() {
  dom.gameBanner.classList.remove("guess-mode");

  if (state.phase === "setup") {
    dom.phaseTag.textContent = "SETUP PHASE";
    dom.bannerTitle.textContent = state.myLocked
      ? "WAITING FOR OPPONENT..."
      : "SELECT YOUR SECRET OPERATOR";
    return;
  }

  if (state.guessMode) {
    dom.gameBanner.classList.add("guess-mode");
    dom.phaseTag.textContent = "FINAL GUESS ACTIVE";
    dom.bannerTitle.textContent = "CLICK AN OPERATOR TO MAKE YOUR FINAL ACCUSATION!";
    dom.finalGuessBtn.textContent = "CANCEL GUESS";
    return;
  }

  dom.finalGuessBtn.textContent = "🎯 MAKE FINAL GUESS";
  dom.phaseTag.textContent = state.isMyTurn ? "YOUR TURN" : "OPPONENT'S TURN";
  dom.bannerTitle.textContent = state.isMyTurn
    ? "ASK A YES/NO QUESTION OR MAKE A FINAL GUESS"
    : "ANSWER OPPONENT'S QUESTION & ELIMINATE SUSPECTS";

  dom.endTurnBtn.disabled = !state.isMyTurn;
  dom.finalGuessBtn.disabled = !state.isMyTurn;
}

/* ==========================================================================
   COMMS, TURNS & SOLO AI LOGIC
   ========================================================================== */

dom.chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = dom.chatInput.value.trim();
  if (!text) return;
  dom.chatInput.value = "";
  sendChatMessage(text, text.endsWith("?"));
});

document.querySelectorAll(".ask-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    sendChatMessage(chip.dataset.q, true);
  });
});

document.querySelectorAll(".quick-reply-bar button").forEach((btn) => {
  btn.addEventListener("click", () => {
    sendChatMessage(btn.dataset.reply, false);
    dom.quickReplyBar.classList.add("hidden");
  });
});

function sendChatMessage(text, isQuestion) {
  appendChat("me", text);

  if (state.mode === "online") {
    sendPacket({ type: "CHAT_MSG", text, isQuestion });
  } else if (state.mode === "solo" && isQuestion) {
    // AI auto-answers based on its secret operator
    setTimeout(() => answerAsSoloAI(text), 450);
  }
}

dom.endTurnBtn.addEventListener("click", () => {
  if (!state.isMyTurn) return;
  state.isMyTurn = false;
  state.guessMode = false;
  updateBannerUI();

  if (state.mode === "online") {
    sendPacket({ type: "END_TURN" });
    appendChat("sys", "Turn ended. Waiting for opponent...");
  } else {
    appendChat("sys", "AI is analyzing intel...");
    setTimeout(takeSoloAITurn, 900);
  }
});

// Solo AI Question Evaluator
function answerAsSoloAI(question) {
  const op = getOpById(state.oppSecretId);
  const q = question.toLowerCase();
  let ans = null;

  if (q.includes("attacker")) ans = op.side === "Attacker";
  else if (q.includes("defender")) ans = op.side === "Defender";
  else if (q.includes("female")) ans = op.gender === "Female";
  else if (q.includes("male")) ans = op.gender === "Male";
  else if (q.includes("3-speed") || q.includes("3 speed")) ans = op.speed === 3;
  else if (q.includes("2-speed") || q.includes("2 speed")) ans = op.speed === 2;
  else if (q.includes("1-speed") || q.includes("1 speed") || q.includes("heavy")) ans = op.speed === 1;
  else if (q.includes("helmet") || q.includes("mask"))
    ans = op.headgear === "Helmet" || op.headgear === "Mask/Balaclava";
  else if (q.includes("intel") || q.includes("trap")) ans = op.gadgetType === "Intel/Trap";
  else if (q.includes("breach")) ans = op.gadgetType === "Breach";
  else if (q.includes("north america") || q.includes("usa") || q.includes("canada"))
    ans = op.region === "North America";
  else if (q.includes("europe")) ans = op.region === "Europe";
  else if (q.includes("asia")) ans = op.region === "Asia";

  if (ans === null) {
    appendChat("opp", "AI: Please use one of the preset attribute chips so I can verify!");
  } else {
    appendChat("opp", ans ? "YES ✅" : "NO ❌");
  }
}

function takeSoloAITurn() {
  const candidates = [...state.aiPossibleIds].map((id) => getOpById(id));

  // If AI narrowed down to 1 or 2 operators, AI makes a final guess!
  if (candidates.length <= 2) {
    const guess = candidates[Math.floor(Math.random() * candidates.length)];
    appendChat("opp", `AI makes a FINAL GUESS: ${guess.name.toUpperCase()}!`);
    handleOpponentFinalGuess(guess.id);
    return;
  }

  // Pick a smart attribute question to narrow down candidates
  const myOp = getOpById(state.mySecretId);
  const questions = [
    { q: "Is your operator an Attacker?", test: (o) => o.side === "Attacker" },
    { q: "Is your operator Female?", test: (o) => o.gender === "Female" },
    { q: "Are they 3-Speed?", test: (o) => o.speed === 3 },
    { q: "Do they wear a Helmet or Mask?", test: (o) => o.headgear === "Helmet" || o.headgear === "Mask/Balaclava" },
    { q: "Are they from Europe?", test: (o) => o.region === "Europe" },
    { q: "Is their gadget Intel or Trap based?", test: (o) => o.gadgetType === "Intel/Trap" }
  ];

  const chosen = questions[Math.floor(Math.random() * questions.length)];
  const truth = chosen.test(myOp);

  appendChat("opp", chosen.q);
  setTimeout(() => {
    appendChat("sys", `(Auto-verified for AI: ${truth ? "YES" : "NO"})`);
    candidates.forEach((c) => {
      if (chosen.test(c) !== truth) state.aiPossibleIds.delete(c.id);
    });
    state.isMyTurn = true;
    updateBannerUI();
  }, 600);
}

/* ==========================================================================
   FINAL GUESS & ENDGAME REVEAL
   ========================================================================== */

dom.finalGuessBtn.addEventListener("click", () => {
  if (!state.isMyTurn) return;
  state.guessMode = !state.guessMode;
  updateBannerUI();
  renderBoard();
});

function executeFinalGuess(guessedOp) {
  state.guessMode = false;
  const isCorrect = guessedOp.id === state.oppSecretId;

  if (state.mode === "online") {
    sendPacket({ type: "FINAL_GUESS", guessedId: guessedOp.id });
  }

  showEndGameModal(
    isCorrect,
    isCorrect ? "TARGET IDENTIFIED" : "WRONG OPERATOR",
    isCorrect
      ? `You correctly deduced that your opponent was ${guessedOp.name}!`
      : `You guessed ${guessedOp.name}, but your opponent was ${getOpById(state.oppSecretId).name}.`
  );
}

function handleOpponentFinalGuess(guessedId) {
  const guessedOp = getOpById(guessedId);
  const oppWasRight = guessedId === state.mySecretId;

  showEndGameModal(
    !oppWasRight,
    oppWasRight ? "COMPROMISED" : "OPPONENT MISSED!",
    oppWasRight
      ? `Your opponent correctly guessed your operator (${guessedOp.name})!`
      : `Your opponent guessed ${guessedOp.name} and failed!`
  );
}

function showEndGameModal(didIWin, title, subtitle) {
  state.phase = "gameover";
  const myOp = getOpById(state.mySecretId);
  const oppOp = getOpById(state.oppSecretId);

  dom.endResultBadge.textContent = didIWin ? "VICTORY" : "DEFEAT";
  dom.endResultBadge.className = didIWin ? "result-banner" : "result-banner defeat";
  dom.endTitle.textContent = title;
  dom.endSubtitle.textContent = subtitle;

  dom.revealGrid.innerHTML = `
    <div class="reveal-box">
      <small>YOUR SECRET OPERATOR</small>
      <img src="${myOp.resolvedImage}" alt="${myOp.name}" style="width:72px;height:72px;margin:0.5rem auto;display:block;" />
      <strong>${myOp.name}</strong>
    </div>
    <div class="reveal-box">
      <small>OPPONENT'S OPERATOR</small>
      <img src="${oppOp.resolvedImage}" alt="${oppOp.name}" style="width:72px;height:72px;margin:0.5rem auto;display:block;" />
      <strong>${oppOp.name}</strong>
    </div>
  `;

  dom.endModal.classList.remove("hidden");
}

// Rematch & Lobby Exit
dom.rematchBtn.addEventListener("click", () => {
  if (state.mode === "solo") {
    const rosterIds = getBalancedRoster24().map((op) => op.id);
    startMatchSetup(rosterIds);
    return;
  }

  state.rematchRequested = true;
  dom.rematchBtn.disabled = true;
  dom.rematchStatus.classList.remove("hidden");
  sendPacket({ type: "REMATCH_REQ" });

  if (state.oppRematchRequested && state.role === "host") {
    const rosterIds = getBalancedRoster24().map((op) => op.id);
    sendPacket({ type: "INIT_MATCH", rosterIds });
    startMatchSetup(rosterIds);
  }
});

dom.backLobbyBtn.addEventListener("click", () => {
  location.reload();
});

/* ==========================================================================
   FILTER CHIPS & INTEL INSPECT MODAL
   ========================================================================== */

document.querySelectorAll(".filter-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    renderBoard();
  });
});
// Set 'ALL' active by default
document.querySelector('.filter-chip[data-filter="all"]').classList.add("active");

function openIntelModal(op) {
  dom.intelContent.innerHTML = `
    <div style="display:flex;align-items:center;gap:1rem;">
      <img src="${op.resolvedImage}" alt="${op.name}" style="width:74px;height:74px;" />
      <div>
        <span style="color:var(--accent-gold);font-size:0.75rem;font-weight:800;">${op.side.toUpperCase()} // ${op.ctu}</span>
        <h2 style="text-transform:uppercase;">${op.name}</h2>
        <p style="color:var(--text-muted);font-size:0.82rem;">Gadget: ${op.gadgetName}</p>
      </div>
    </div>
    <div class="intel-grid">
      <div class="intel-item"><span>Speed / Armor</span><strong>${op.speed} Speed / ${op.armor} Armor</strong></div>
      <div class="intel-item"><span>Gender</span><strong>${op.gender}</strong></div>
      <div class="intel-item"><span>Headgear</span><strong>${op.headgear}</strong></div>
      <div class="intel-item"><span>Origin</span><strong>${op.origin} (${op.region})</strong></div>
      <div class="intel-item"><span>CTU</span><strong>${op.ctu}</strong></div>
      <div class="intel-item"><span>Gadget Role</span><strong>${op.gadgetType}</strong></div>
    </div>
  `;
  dom.intelModal.classList.remove("hidden");
}

dom.closeIntelBtn.addEventListener("click", () => dom.intelModal.classList.add("hidden"));
dom.intelModal.addEventListener("click", (e) => {
  if (e.target === dom.intelModal) dom.intelModal.classList.add("hidden");
});