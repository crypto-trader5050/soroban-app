
/* ===== 合格演出の調査ログ（調査後に削除） ===== */
window.sorobanDebugLog = function (message, details = "") {
  let panel = document.getElementById("sorobanDebugPanel");

  if (!panel) {
    panel = document.createElement("div");
    panel.id = "sorobanDebugPanel";

    Object.assign(panel.style, {
      position: "fixed",
      top: "8px",
      left: "8px",
      right: "8px",
      zIndex: "100001",
      maxHeight: "35vh",
      overflowY: "auto",
      padding: "10px",
      background: "#111827",
      color: "#ffffff",
      border: "2px solid #facc15",
      borderRadius: "8px",
      fontSize: "12px",
      lineHeight: "1.5",
      whiteSpace: "pre-wrap",
      overflowWrap: "anywhere",
      pointerEvents: "none"
    });

    document.body.appendChild(panel);
  }

  const time = performance.now().toFixed(1);
  panel.textContent +=
    `[${time}ms] ${message}` +
    (details ? ` ${details}` : "") + "\n";
};

// =====================
// 状態管理
// =====================
let state = {
  type: null,
  level: null,
  numbers: [],
  index: 0,
  answer: 0,
  speed: 1000,
  questionCount: 15,
  currentQuestion: 0,
  correctCount: 0,
  timers: [],
  nextTimer: null,
  answerLocked: false,
  runId: 0,
};

let levelList = [];
let currentLevelIndex = 0;

const PASS_SCORE = 10;

// =====================
// スマホ縦向き判定
// =====================

function isMobilePortrait() {
  return window.matchMedia(
    "(max-width: 600px) and (orientation: portrait)"
  ).matches;
}

// =====================
// 音
// =====================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// ① 基本音（先に定義）
function beepAt(time, freq = 800, duration = 0.1) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.frequency.value = freq;
  osc.type = "square";

  gain.gain.setValueAtTime(0.3, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  osc.start(time);
  osc.stop(time + duration);
}

// ② それを使う関数（後）
function tapSound() {
  beepAt(audioCtx.currentTime, 500, 0.02);
}

// ③ 正解音
function playCorrectSound() {
  beepAt(audioCtx.currentTime, 1000, 0.08);
  beepAt(audioCtx.currentTime + 0.08, 1400, 0.1);
}

// カウントダウン音

function countdownBeep(callback) {

  const start = audioCtx.currentTime + 0.2;

  const countdown = ["③", "②", "①"];

  // ③②①を音と同時に表示
  countdown.forEach((mark, i) => {

    const t = start + i;

    // 音を正確に予約
    beepAt(t, 600);

    // 表示タイミングを音に合わせる
    const delay =
      (t - audioCtx.currentTime) * 1000;

    const timer = setTimeout(() => {

      if (state.isFinished) return;

      const display = document.getElementById("display");

      display.textContent = mark;
      display.classList.add("countdown-display");
      display.style.opacity = 1;
      display.style.fontSize = "160px";

    }, delay);

    state.timers.push(timer);

  });

  // ①の1秒後に問題開始
  const delay =
    (start + 3 - audioCtx.currentTime) * 1000;

  const timer = setTimeout(callback, delay);

  state.timers.push(timer);

}

// =====================
// フラッシュ暗算画面へ
// =====================

function goFlash() {

  document.getElementById("home").style.display = "none";

  document.getElementById("flashSelect").style.display = "block";

}


function selectType(type) {

  state.type = type;

  // トレーニングモードをリセット
  state.trainingMode = null;

  document.getElementById("flashSelect").style.display = "none";

  // =====================================
  // みとり暗算の場合
  // =====================================
  if (type === "mitori") {

    document.getElementById("mitoriTrainingSelect").style.display = "block";

    document.getElementById("levelSelect").style.display = "none";
    document.getElementById("flashLevelHomeButton").style.display = "none";

    return;
  }

  // =====================================
  // かけ暗算・わり暗算の場合（従来どおり）
  // =====================================
  document.getElementById("levelSelect").style.display = "block";
  document.getElementById("flashLevelHomeButton").style.display = "block";

  createLevelButtons();
}


// =====================
// みとり暗算のトレーニング方法選択
// =====================

function selectTrainingMode(mode) {

  state.trainingMode = mode;

  // トレーニング選択画面を隠す
  document.getElementById("mitoriTrainingSelect").style.display = "none";

  // 桁数トレーニング
  if (mode === "digit") {

    document.getElementById("levelSelect").style.display = "block";
    document.getElementById("flashLevelHomeButton").style.display = "block";

    createLevelButtons();
    return;
  }

  // 速度トレーニング
  if (mode === "speed") {

    document.getElementById("levelSelect").style.display = "block";
    document.getElementById("flashLevelHomeButton").style.display = "block";

    createSpeedLevelButtons();

    return;
  }
}


// =====================
// トレーニング選択画面へ戻る
// =====================

function backToFlashSelect() {

  document.getElementById("mitoriTrainingSelect").style.display = "none";
  document.getElementById("flashSelect").style.display = "block";

}

// =====================
// 問題作成・基本設定画面へ
// =====================
function goPrint() {

  document.getElementById("home").style.display = "none";
  document.getElementById("flashSelect").style.display = "none";
  document.getElementById("readSelect").style.display = "none";

  document.getElementById("problemPrintSelect").style.display = "none";
  document.getElementById("problemBasicSetup").style.display = "block";

}

// =====================
// 問題作成・基本設定の表示更新
// =====================
function updateProblemBasicOptions() {

  const selectedTypes = Array.from(
    document.querySelectorAll(
      'input[name="problemBasicType"]:checked'
    )
  ).map(input => input.value);

  // 自由設定の名称欄
  const standard = document.querySelector(
    'input[name="problemStandard"]:checked'
  )?.value;

  document.getElementById("problemFreeNameArea").style.display =
    standard === "free" ? "block" : "none";

  // 選択された種目ごとに級の欄を表示
  document.getElementById("problemGradeSection").style.display =
    selectedTypes.length > 0 ? "block" : "none";

  document.getElementById("problemGradeKake").style.display =
    selectedTypes.includes("kake") ? "block" : "none";

  document.getElementById("problemGradeWari").style.display =
    selectedTypes.includes("wari") ? "block" : "none";

  document.getElementById("problemGradeMitori").style.display =
    selectedTypes.includes("mitori") ? "block" : "none";

  // 問題生成ボタン
  document.getElementById(
    "problemGenerateFromBasicButton"
  ).style.display =
    selectedTypes.length > 0 ? "block" : "none";
}

// ========================================
// 問題作成・基本設定の選択処理
// ========================================
function updateProblemBasicOptions() {

  const types = [
    { key: "kake", area: "problemGradeKake", select: "problemGradeKakeSelect" },
    { key: "kakeAnzan", area: "problemGradeKakeAnzan", select: "problemGradeKakeAnzanSelect" },
    { key: "wari", area: "problemGradeWari", select: "problemGradeWariSelect" },
    { key: "wariAnzan", area: "problemGradeWariAnzan", select: "problemGradeWariAnzanSelect" },
    { key: "mitori", area: "problemGradeMitori", select: "problemGradeMitoriSelect" },
    { key: "mitoriAnzan", area: "problemGradeMitoriAnzan", select: "problemGradeMitoriAnzanSelect" }
  ];

  // 検定・競技の基準
  const standard = document.querySelector(
    'input[name="problemStandard"]:checked'
  )?.value;

  const freeNameArea = document.getElementById("problemFreeNameArea");

  if (freeNameArea) {
    freeNameArea.style.display =
      standard === "free" ? "block" : "none";
  }

  // 級・段の選択肢
  const grades = [
    "10級", "9級", "8級", "7級", "6級",
    "5級", "4級", "3級", "2級", "1級",
    "初段", "弐段", "参段", "四段", "五段",
    "六段", "七段", "八段", "九段", "十段"
  ];

  let selectedCount = 0;

  // 選択された種目だけ級・段を表示
  types.forEach(item => {

    const checkbox = document.querySelector(
      `input[name="problemBasicType"][value="${item.key}"]`
    );

    const area = document.getElementById(item.area);
    const select = document.getElementById(item.select);

    if (!checkbox || !area || !select) return;

    if (checkbox.checked) {

      selectedCount++;

      area.style.display = "block";

      // 選択肢がまだ入っていない場合だけ追加
      if (select.options.length <= 1) {

        grades.forEach(grade => {

          const option = document.createElement("option");

          option.value = grade;
          option.textContent = grade;

          select.appendChild(option);

        });

      }

    } else {

      area.style.display = "none";

    }

  });

  // 級・段設定エリア全体の表示
  const gradeSelections = document.getElementById(
    "problemGradeSelections"
  );

  if (gradeSelections) {
    gradeSelections.style.display =
      selectedCount > 0 ? "block" : "none";
  }

  // 問題生成ボタンの表示
  const generateButton = document.getElementById(
    "problemGenerateFromBasicButton"
  );

  if (generateButton) {
    generateButton.style.display =
      selectedCount > 0 ? "block" : "none";
  }

}


// ========================================
// 選択項目の変更を監視
// ========================================
document.querySelectorAll(
  'input[name="problemStandard"], input[name="problemBasicType"]'
).forEach(input => {

  input.addEventListener("change", updateProblemBasicOptions);

});


// ========================================
// 初期表示
// ========================================
updateProblemBasicOptions();


// =====================
// 読み上げ画面へ
// =====================

function goRead() {

  document.getElementById("home").style.display = "none";

  document.getElementById("readSelect").style.display = "block";

}

// =====================
// 読み上げ種類選択
// =====================

function selectReadType(type) {

  state.readType = type;

  document.getElementById("readSelect").style.display = "none";
  document.getElementById("levelSelect").style.display = "block";
  document.getElementById("flashLevelHomeButton").style.display = "none";

  createReadLevelButtons();

}

// =====================
// 読み上げ用 レベルボタン作成
// =====================

function createReadLevelButtons() {

  const area = document.getElementById("levelButtons");
  area.innerHTML = "";

  levelList = LEVEL_CONFIG.map(item => item.level);

  levelList.forEach(lv => {

    const btn = document.createElement("button");

    // 級・段位
    const levelName = document.createElement("span");
    levelName.className = "level-name";
    levelName.textContent = lv;

    // 問題仕様
    const levelSpec = document.createElement("span");
    levelSpec.className = "level-spec";

    const config = LEVEL_CONFIG.find(item => item.level === lv);

    levelSpec.textContent =
      `${config.digit}桁・${config.length}口`;

    btn.appendChild(levelName);
    btn.appendChild(levelSpec);

    btn.onclick = () => selectReadLevel(lv);

    area.appendChild(btn);

  });

}

function createLevelButtons() {
  const area = document.getElementById("levelButtons");
  area.innerHTML = "";

  // =====================
  // みとり算
  // =====================
  if (state.type === "mitori") {

    levelList = LEVEL_CONFIG.map(item => item.level);

  // =====================
  // かけ算
  // =====================
  } else if (state.type === "kake") {

    levelList = MUL_LEVEL_CONFIG.map(item => item.level);

  // =====================
  // わり算
  // =====================
  } else if (state.type === "wari") {

    levelList = DIV_LEVEL_CONFIG.map(item => item.level);

  }

  // =====================
  // ボタン作成
  // =====================
  levelList.forEach(lv => {
    const btn = document.createElement("button");

    // 級・段位
    const levelName = document.createElement("span");
    levelName.className = "level-name";
    levelName.textContent = lv;

    // 問題仕様
    const levelSpec = document.createElement("span");
    levelSpec.className = "level-spec";

    if (state.type === "mitori") {

      const config = LEVEL_CONFIG.find(item => item.level === lv);

      levelSpec.textContent =
        `${config.digit}桁・${config.length}口`;

    } else if (state.type === "kake") {

      const config = MUL_LEVEL_CONFIG.find(item => item.level === lv);

      levelSpec.textContent =
        `${config.aDigits}桁 × ${config.bDigits}桁`;

    } else if (state.type === "wari") {

      const config = DIV_LEVEL_CONFIG.find(item => item.level === lv);

      levelSpec.textContent =
        `${config.aDigits}桁 ÷ ${config.bDigits}桁`;
    }

    btn.appendChild(levelName);
    btn.appendChild(levelSpec);

    btn.onclick = () => selectLevel(lv);

    area.appendChild(btn);
  });
}

function selectLevel(level) {
  state.level = level;

  state.isFinished = false;

  currentLevelIndex = levelList.indexOf(level);

  state.correctCount = 0;
  state.currentQuestion = 0;

  document.getElementById("levelSelect").style.display = "none";
  document.getElementById("app").style.display = "block";

  audioCtx.resume();

  // スマホ縦向きなら、横向きになるまで待つ
  if (isMobilePortrait()) {
    showOrientationMessage();
    return;
  }

  startSelectedLevel();
}

function showOrientationMessage() {

  const message =
    document.getElementById("orientationNotice");

  if (!message) return;

  message.style.display = "flex";

}

// =====================
// 選択した級を開始
// =====================
function startSelectedLevel() {

  const orientationMessage =
    document.getElementById("orientationNotice");

  if (orientationMessage) {
    orientationMessage.style.display = "none";
  }

  // =====================
  // かけ算
  // =====================
  if (state.type === "kake") {

    startMultiplicationGame();
    return;

  }

  // =====================
  // わり算
  // =====================
  if (state.type === "wari") {

    startDivisionGame();
    return;

  }

  // =====================
  // みとり算
  // =====================
  document.fonts.ready.then(() => {

    requestAnimationFrame(() => {

      requestAnimationFrame(() => {

        startEngine();

      });

    });

  });
}

// =====================
// スマホの向きが変わった時
// =====================

function checkOrientation() {

  if (isMobilePortrait()) {
    return;
  }

  const app = document.getElementById("app");

  if (
    app.style.display !== "none" &&
    state.level &&
    state.currentQuestion === 0
  ) {

    audioCtx.resume();

    startSelectedLevel();
  }
}


// スマホの向き変更
window.addEventListener("orientationchange", checkOrientation);

// 画面サイズ変更
window.addEventListener("resize", checkOrientation);

// =====================
// メイン処理
// =====================
function getConfig(levelName) {
  return LEVEL_CONFIG.find(l => l.level === levelName);
}

function startEngine() {

  state.isFinished = false;

  state.currentQuestion = 1;
  state.correctCount = 0;

  // 👇ここが超重要
  if (state.type === "kake") {
    startMultiplication(); // ← かけ算へ
    return;
  }

  if (state.type === "wari") {
    startDivision(); // ← 将来用
    return;
  }

  // デフォルト（みとり算）
  generateQuestion();
}

function generateQuestion() {

  // 速度トレーニングの場合
  if (state.trainingMode === "speed") {
    generateSpeedQuestion();
    return;
  }

  if (state.isFinished) {
    console.log("完全停止中");
    return;
  }

  if (state.currentQuestion > state.questionCount) {
    console.log("生成停止：結果表示中");
    return;
  }

  console.log("現在:", state.currentQuestion, "/", state.questionCount);

  // 新しい問題では回答ロックを解除
  state.answerLocked = false;

  const answerInput = document.getElementById("answerInput");
  if (answerInput) {
    answerInput.disabled = false;
  }

  state.runId++;

  if (state.nextTimer) {
    clearTimeout(state.nextTimer);
    state.nextTimer = null;
  }

  state.timers.forEach(t => clearTimeout(t));
  state.timers = [];

  // =====================================================
  // フラッシュの問題番号表示
  // =====================================================

  document.getElementById("questionInfo").style.display = "block";

  document.getElementById("questionInfo").textContent =
    `${state.currentQuestion} / ${state.questionCount}`;

  document.getElementById("homeBtn").style.display = "block";

  // =====================================================
  // フラッシュでは読み上げ用表示を出さない
  // =====================================================

  document.getElementById("questionTitle").style.display = "none";
  document.getElementById("readingConditionDisplay").style.display = "none";

  state.numbers = [];
  state.index = 0;

  // ✅ 修正①
  state.answer = BigInt(0);

  document.getElementById("answerArea").style.display = "none";
  document.getElementById("judge").textContent = "";
  const correctResult = document.getElementById("correctResult");
  if (correctResult) correctResult.style.display = "none";
  document.getElementById("answerInput").value = "";

  const config = getConfig(state.level);

  state.speed = config.speed;

  for (let i = 0; i < config.length; i++) {
    const n = randDigit(config.digit);
    state.numbers.push(n);

    // ✅ 修正②
    state.answer += BigInt(n);
  }

  countdownBeep(() => {
    runFlash();
  });
}

// =====================
// フラッシュ表示
// =====================
function runFlash() {

  if (state.isFinished) {
    console.log("runFlash停止");
    return;
  }

  document.getElementById("answerArea").style.display = "none";

  if (!state.numbers.length) return;

  const myRun = state.runId;

  const el = document.getElementById("display");

    // ★フォント強制適用
  el.style.fontFamily = '"Soloburn", monospace';
  el.textContent = "0";
  el.offsetHeight; // ←これで強制反映
  el.textContent = "";

  const startAudioTime = audioCtx.currentTime + 0.2;

  state.numbers.forEach((num, i) => {
    const t = startAudioTime + i * (state.speed / 1000);

    // =====================
    // 音を正確に予約
    // =====================
    beepAt(t, 1200, 0.05);

    const delay = (t - audioCtx.currentTime) * 1000;

    // =====================
    // 表示を同期
    // =====================
    const timer = setTimeout(() => {

      if (state.isFinished) return;
      if (myRun !== state.runId) return;
      const numStr = num.toLocaleString();
      el.textContent = numStr;

      // 桁に応じてサイズ
      const len = numStr.length;

      if (window.innerWidth <= 600) {

        // スマートフォン
        if (len <= 3) el.style.fontSize = "60px";
        else if (len <= 6) el.style.fontSize = "52px";
        else if (len <= 9) el.style.fontSize = "44px";
        else if (len <= 12) el.style.fontSize = "36px";
        else if (len <= 15) el.style.fontSize = "30px";
        else el.style.fontSize = "24px";

      } else {

        // PC・タブレット
        if (len <= 4) el.style.fontSize = "100px";
        else if (len <= 8) el.style.fontSize = "80px";
        else if (len <= 12) el.style.fontSize = "60px";
        else el.style.fontSize = "45px";

      }

      el.style.opacity = 1;

      const fadeTimer = setTimeout(() => {

        if (state.isFinished) return;
        if (myRun !== state.runId) return;
        el.style.opacity = 0;
      }, state.speed * 0.4);

      state.timers.push(fadeTimer);

    }, delay);

    state.timers.push(timer);
  });

  // =====================
  // 最後
  // =====================
  const endTime = startAudioTime + state.numbers.length * (state.speed / 1000);
  const delay = (endTime - audioCtx.currentTime) * 1000;

  const timer = setTimeout(() => {

    if (state.isFinished) return;
    if (myRun !== state.runId) return;
    if (!state.numbers.length) return;

    el.textContent = "？";
    document.getElementById("answerArea").style.display = "block";
    document.getElementById("questionInfo").style.display = "none";
    document.getElementById("questionTitle").style.display = "none";
    document.getElementById("levelInfo").style.display = "none";
    document.getElementById("homeBtn").style.display = "none";
  }, delay);

    state.timers.push(timer);
  }


/* ========================================
   結果カード：桁数に応じた数字表示
======================================== */
function setResultNumber(element, value) {

  const number = BigInt(value);

  // 表示用にカンマを付ける（計算値は変更しない）
  element.textContent = number.toLocaleString("en-US");

  // カンマを除いた桁数
  const digits = number.toString().replace("-", "").length;

  // 桁数に応じたフォントサイズ
  let size;

  if (digits <= 4) {
    size = 30;
  } else if (digits <= 6) {
    size = 26;
  } else if (digits <= 8) {
    size = 22;
  } else if (digits <= 10) {
    size = 18;
  } else if (digits <= 12) {
    size = 15;
  } else {
    size = 12;
  }

  element.style.fontSize = size + "px";
}


// =====================
// 回答チェック
// =====================
function checkAnswer() {

  // 判定済みなら何もしない（二重判定防止）
  if (state.answerLocked || state.isFinished) {
    return;
  }

  const inputEl = document.getElementById("answerInput");
  const judge = document.getElementById("judge");

  // 未入力は従来どおり判定する
  const input = inputEl.value;
  const clean = input.replace(/,/g, "");

  if (clean === "") {
    judge.textContent = "未入力";

    setTimeout(() => {
      if (state.isFinished) return;

      inputEl.value = "";

      if (state.currentQuestion < state.questionCount) {
        state.currentQuestion++;
        generateQuestion();
      } else {
        showResult();
      }
    }, 300);

    return;
  }

  // 入力がある場合、ここで回答をロック
  state.answerLocked = true;
  inputEl.disabled = true;

  console.log("問題番号", state.currentQuestion);

  const result = document.getElementById("answerResult");
  const yourAnswer = document.getElementById("yourAnswer");
  const correctAnswer = document.getElementById("correctAnswer");
  const progress = document.getElementById("answerProgress");
  const progressBar = document.getElementById("answerProgressBar");
  const correctResult = document.getElementById("correctResult");

  // 前回の表示をリセット
  if (result) result.style.display = "none";
  if (progress) progress.style.display = "none";

  if (progressBar) {
    progressBar.style.transition = "none";
    progressBar.style.width = "0%";
  }

  // =====================
  // 正解の場合
  // =====================
  if (BigInt(clean) === BigInt(state.answer)) {

    judge.textContent = "";

  if (correctResult) {
    const message = correctResult.querySelector(".correct-result-message");

    if (message) {
      message.textContent =
        state.currentQuestion === state.questionCount
          ? "その調子！"
          : "その調子！ 次の問題へ進もう";
    }

    correctResult.style.display = "block";
  }

    state.correctCount++;

    playCorrectSound();
    inputEl.style.background = "#003300";

    setTimeout(() => {

      if (state.isFinished) return;

      inputEl.style.background = "black";
      inputEl.value = "";

      if (state.currentQuestion < state.questionCount) {

        state.currentQuestion++;

        state.nextTimer = setTimeout(() => {

          if (state.isFinished) return;

          generateQuestion();

        }, 800);

      } else {
        showResult();
      }

    }, 300);

  } else {


    // =====================
    // 不正解の場合
    // =====================

    // 判定文ではなく、左右のカードを表示
    judge.textContent = "";

    if (result && yourAnswer && correctAnswer) {

      setResultNumber(yourAnswer, clean);
      setResultNumber(correctAnswer, state.answer);

      result.style.display = "block";
    }

    // 緑色の進行バーを3秒で伸ばす
    if (progress && progressBar) {

      progress.style.display = "block";

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {

          progressBar.style.transition = "width 3s linear";
          progressBar.style.width = "100%";

        });
      });
    }

    // 3秒後に自動で次の問題へ
    state.nextTimer = setTimeout(() => {

      if (state.isFinished) return;

      inputEl.style.background = "black";
      inputEl.value = "";

      if (result) result.style.display = "none";
      if (progress) progress.style.display = "none";

      if (progressBar) {
        progressBar.style.transition = "none";
        progressBar.style.width = "0%";
      }

      if (state.currentQuestion < state.questionCount) {

        state.currentQuestion++;
        generateQuestion();

      } else {
        showResult();
      }

    }, 3000);

  }
}

// =====================
// 結果表示
// =====================

function showResult() {

  // 結果画面の二重表示を防ぐ
  if (state.isFinished) {
    return;
  }

  state.isFinished = true;
  state.currentQuestion = state.questionCount + 1;

  // 次の問題へのタイマーを停止
  if (state.nextTimer) {
    clearTimeout(state.nextTimer);
    state.nextTimer = null;
  }

  // 実行中のタイマーをすべて停止
  state.runId++;
  state.timers.forEach(t => clearTimeout(t));
  state.timers = [];

  const display = document.getElementById("display");
  const judge = document.getElementById("judge");
  const correctResult = document.getElementById("correctResult");
  const answerArea = document.getElementById("answerArea");

  // 合格演出中に問題の「？」を消す
  display.textContent = "";
  display.style.opacity = 1;

  // 印刷エリアを非表示
  document.getElementById("printArea").style.display = "none";

  // 合否判定と正答率計算
  const isPass = state.correctCount >= PASS_SCORE;

  const rate = state.questionCount > 0
    ? Math.round(
        (state.correctCount / state.questionCount) * 100
      )
    : 0;

  // 解答表示を非表示
  if (correctResult) {
    correctResult.style.display = "none";
  }

  answerArea.style.display = "none";

  // 問題データをクリア
  state.numbers = [];
  state.index = 0;

  // =========================================
  // 結果画面：満点・合格・不合格の3種類
  // =========================================
  if (typeof showPassCelebration === "function") {

    const resultType =
      state.correctCount === state.questionCount
        ? "perfect"
        : isPass
          ? "pass"
          : "retry";

    const levelText =
      state.level || levelList[currentLevelIndex] || "";

    showPassCelebration(levelText, {
      correctCount: state.correctCount,
      questionCount: state.questionCount,
      rate: rate,
      resultType: resultType
    });

    // 通常の結果画面へ移行しない
    return;
  }

  // =========================================
  // 演出が動作しない場合の予備表示
  // =========================================
  display.innerHTML = `
    <div style="
      font-family:sans-serif;
      font-size:28px;
      color:#00ff00;
      white-space:normal;
    ">
      結果<br>
      ${state.questionCount}問中 ${state.correctCount}問正解<br>
      正答率：${rate}%
    </div>
  `;

  judge.innerHTML = isPass ? "合格！" : "❌ 不合格";

  // ホームボタンを表示
  const homeBtn = document.getElementById("homeBtn");
  homeBtn.style.display = "block";

  // 再挑戦ボタンを表示
  const retryBtn = document.createElement("button");
  retryBtn.textContent = "もう一度挑戦";
  retryBtn.onclick = retry;

  judge.appendChild(document.createElement("br"));
  judge.appendChild(retryBtn);
}

function nextLevel() {
  state.correctCount = 0;
  state.currentQuestion = 0;

  currentLevelIndex++;

  if (currentLevelIndex >= levelList.length) {
    alert("すべてクリア！");
    backHome();
    return;
  }

  selectLevel(levelList[currentLevelIndex]);
}

function retry() {
  state.correctCount = 0;
  state.currentQuestion = 0;

  startEngine();
}

// =====================
// その他
// =====================
function randDigit(digit) {
  const min = Math.pow(10, digit - 1);
  const max = Math.pow(10, digit) - 1;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function backHome() {

  // ==========================================
  // 読み上げを完全停止
  // ==========================================
  if (typeof readingState !== "undefined") {

    readingState.cancelled = true;
    readingState.isRunning = false;

    // 音声を完全停止
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
    }

    // 読み上げデータをクリア
    readingState.numbers = [];
    readingState.answer = 0n;
    readingState.currentQuestion = 0;
    readingState.correctCount = 0;
  }


  // ==========================================
  // フラッシュ・かけ算・わり算を完全停止
  // ==========================================

  state.isFinished = true;

  // 古いタイマーを無効化
  state.runId++;

  // 次問題タイマー停止
  if (state.nextTimer) {
    clearTimeout(state.nextTimer);
    state.nextTimer = null;
  }

  // フラッシュのタイマーを全部停止
  if (state.timers && state.timers.length > 0) {
    state.timers.forEach(timer => clearTimeout(timer));
    state.timers = [];
  }

  // データをクリア
  state.numbers = [];
  state.index = 0;
  state.answer = 0;
  state.currentQuestion = 0;
  state.correctCount = 0;


  // ==========================================
  // 実行画面をクリア
  // ==========================================

  document.getElementById("display").textContent = "";
  document.getElementById("judge").textContent = "";
  document.getElementById("answerInput").value = "";

  document.getElementById("questionInfo").style.display = "none";
  document.getElementById("questionTitle").style.display = "none";
  document.getElementById("levelInfo").style.display = "none";
  document.getElementById("answerArea").style.display = "none";
  document.getElementById("solveBtn").style.display = "none";


  // ==========================================
  // ホームへ戻る
  // ==========================================

  document.getElementById("home").style.display = "block";
  document.getElementById("flashSelect").style.display = "none";
  document.getElementById("readSelect").style.display = "none";
  document.getElementById("levelSelect").style.display = "none";
  document.getElementById("app").style.display = "none";
  document.getElementById("problemPrintSelect").style.display = "none";
  document.getElementById("problemBasicSetup").style.display = "none";

  document.getElementById("homeBtn").style.display = "block";
}

document.getElementById("answerInput")
  .addEventListener("keydown", e => {
    if (e.key === "Enter") handleOk();
  });

const inputEl = document.getElementById("answerInput");

inputEl.addEventListener("input", () => {

  let value = inputEl.value;

  // カンマを一度すべて削除
  value = value.replace(/,/g, "");

  // マイナス記号だけの場合はそのまま
  if (value === "-") {
    inputEl.value = "-";
  }

  // 数字が入力されている場合
  else if (/^-?\d+$/.test(value)) {

    const negative = value.startsWith("-");
    const digits = negative ? value.slice(1) : value;

    inputEl.value =
      (negative ? "-" : "") +
      BigInt(digits).toLocaleString();

  }

  const len =
    inputEl.value.replace(/[-,]/g, "").length;

  if (len <= 6) {
    inputEl.style.fontSize = "36px";
  }
  else if (len <= 10) {
    inputEl.style.fontSize = "28px";
  }
  else if (len <= 14) {
    inputEl.style.fontSize = "22px";
  }
  else {
    inputEl.style.fontSize = "12px";
  }

});

document.getElementById("keypad").addEventListener("click", (e) => {

  // 判定後は数字・クリア・マイナス・決定をすべて無効化
  if (
    state.answerLocked ||
    (typeof readingState !== "undefined" &&
     readingState.isRunning &&
     readingState.answerLocked)
  ) {
    return;
  }

  const num = e.target.dataset.num;

  if (num !== undefined) {
    tapSound();

    let value = inputEl.value.replace(/,/g, "");
    value += num;

    inputEl.value = BigInt(value).toLocaleString();
    inputEl.dispatchEvent(new Event("input"));
  }

if (e.target.id === "clear") {
  tapSound(); // 🔊
  inputEl.value = "";
  inputEl.dispatchEvent(new Event("input"));
}

if (e.target.id === "minus") {
  tapSound();

  // まだ何も入力していないときだけ「−」を付ける
  if (inputEl.value === "") {
    inputEl.value = "-";
    inputEl.dispatchEvent(new Event("input"));
  }
}

if (e.target.id === "ok") {
  tapSound(); // 🔊
  handleOk();
}
});

// =====================
// OKボタン・回答処理の振り分け
// =====================

function handleOk() {

  if (readingState.isRunning) {

    checkReadingAnswer();
    return;

  }


  if (state.type === "kake") {

    checkAnswerMultiplication();

  } else if (state.type === "wari") {

    checkAnswerDivision();

  } else {

    checkAnswer();

  }

}