// =====================
// かけ算・級段設定
// =====================

const MUL_LEVEL_CONFIG = [
  { level: "13級", aDigits: 2, bDigits: 1 },
  { level: "12級", aDigits: 3, bDigits: 1 },
  { level: "11級", aDigits: 4, bDigits: 1 },
  { level: "10級", aDigits: 2, bDigits: 2 },
  { level: "9級",  aDigits: 3, bDigits: 2 },
  { level: "8級",  aDigits: 4, bDigits: 2 },
  { level: "7級",  aDigits: 3, bDigits: 3 },
  { level: "6級",  aDigits: 4, bDigits: 3 },
  { level: "5級",  aDigits: 5, bDigits: 3 },
  { level: "4級",  aDigits: 4, bDigits: 4 },
  { level: "3級",  aDigits: 5, bDigits: 4 },
  { level: "2級",  aDigits: 6, bDigits: 4 },
  { level: "1級",  aDigits: 5, bDigits: 5 },

  { level: "初段", aDigits: 6, bDigits: 5 },
  { level: "弐段", aDigits: 7, bDigits: 5 },
  { level: "参段", aDigits: 6, bDigits: 6 },
  { level: "四段", aDigits: 7, bDigits: 6 },
  { level: "五段", aDigits: 8, bDigits: 6 },
  { level: "六段", aDigits: 7, bDigits: 7 },
  { level: "七段", aDigits: 8, bDigits: 7 },
  { level: "八段", aDigits: 9, bDigits: 7 },
  { level: "九段", aDigits: 8, bDigits: 8 },
  { level: "十段", aDigits: 9, bDigits: 8 }
];

// =====================
// 状態（共通前提）
// =====================
// ※ state はみとり側と共通でOK
// state = { currentQuestion, questionCount, correctCount, isFinished など }

// =====================
// かけ算：問題生成
// =====================
function startMultiplication() {

  if (state.isFinished) return;

  // 新しい問題では回答ロックを解除
  state.answerLocked = false;

  const answerInput = document.getElementById("answerInput");
  if (answerInput) {
    answerInput.disabled = false;
  }

  if (state.currentQuestion > state.questionCount) {
    showResult();
    return;
  }

  console.log(
    "現在:",
    state.currentQuestion,
    "/",
    state.questionCount
  );

  // 現在の級・段の設定を取得
  const config = MUL_LEVEL_CONFIG.find(
    item => item.level === state.level
  );

  if (!config) {
    console.error("かけ算設定が見つかりません:", state.level);
    return;
  }

  // 設定された桁数で数字を作る
  const a = generateMultiplicationNumber(config.aDigits);
  const b = generateMultiplicationNumber(config.bDigits);

  // =====================
  // 問題表示
  // =====================
  const el = document.getElementById("display");

  const problemText =
    `${a.toLocaleString()} × ${b.toLocaleString()}`;

  el.textContent = problemText;

  // 文字数に応じて問題の大きさを調整
  const length = problemText.replace(/,/g, "").length;

  if (length <= 5) {
    el.style.fontSize = "80px";
  } else if (length <= 8) {
    el.style.fontSize = "65px";
  } else if (length <= 11) {
    el.style.fontSize = "52px";
  } else if (length <= 14) {
    el.style.fontSize = "42px";
  } else if (length <= 17) {
    el.style.fontSize = "34px";
  } else {
    el.style.fontSize = "28px";
  }

  el.style.opacity = "1";
  el.style.fontFamily = '"Soloburn", monospace';

  // =====================
  // 正解
  // =====================
  state.answer = BigInt(a) * BigInt(b);

  // =====================
  // 回答欄・キーパッドを隠す
  // =====================
  document.getElementById("answerArea").style.display = "none";

  // 解答するボタンは使用しない
  document.getElementById("solveBtn").style.display = "none";

  // =====================
  // 問題番号
  // =====================
  document.getElementById("questionInfo").style.display = "block";

  document.getElementById("questionInfo").textContent =
    `${state.currentQuestion} / ${state.questionCount}`;

  document.getElementById("homeBtn").style.display = "block";

  // =====================
  // 判定表示をリセット
  // =====================
  document.getElementById("judge").textContent = "";

  const correctResult = document.getElementById("correctResult");
  const answerResult = document.getElementById("answerResult");
  const answerProgress = document.getElementById("answerProgress");
  const answerProgressBar = document.getElementById("answerProgressBar");

  if (correctResult) correctResult.style.display = "none";
  if (answerResult) answerResult.style.display = "none";
  if (answerProgress) answerProgress.style.display = "none";

  if (answerProgressBar) {
    answerProgressBar.style.transition = "none";
    answerProgressBar.style.width = "0%";
  }

  // =====================
  // 入力欄をクリア
  // =====================
  document.getElementById("answerInput").value = "";

  // 制限時間スタート
  startMultiplicationDisplayTimer();

}

// =====================
// かけ算用・ランダム数字生成
// =====================
function generateMultiplicationNumber(digits) {

  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;

  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
}

// =====================
// 結果カード：桁数に応じた数字表示
// =====================
function setResultNumber(element, value) {
  const number = BigInt(value);

  // 3桁区切りで表示
  element.textContent = number.toLocaleString("en-US");

  // 桁数に応じてフォントサイズを調整
  const digits = number.toString().replace("-", "").length;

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
// 回答チェック（かけ算用）
// =====================
function checkAnswerMultiplication() {

  // 判定済みなら二重判定しない
  if (state.answerLocked || state.isFinished) {
    return;
  }

  const inputEl = document.getElementById("answerInput");
  const judge = document.getElementById("judge");
  const correctResult = document.getElementById("correctResult");
  const result = document.getElementById("answerResult");
  const yourAnswer = document.getElementById("yourAnswer");
  const correctAnswer = document.getElementById("correctAnswer");
  const progress = document.getElementById("answerProgress");
  const progressBar = document.getElementById("answerProgressBar");

  const input = inputEl.value;
  const clean = input.replace(/,/g, "");

  // 未入力でなければ、判定直後にロック
  if (clean !== "") {
    state.answerLocked = true;
    inputEl.disabled = true;
  }

  // 前回の表示をリセット
  if (correctResult) correctResult.style.display = "none";
  if (result) result.style.display = "none";
  if (progress) progress.style.display = "none";

  if (progressBar) {
    progressBar.style.transition = "none";
    progressBar.style.width = "0%";
  }

  // 未入力
  if (clean === "") {
    judge.textContent = "未入力";

    setTimeout(() => {
      if (state.isFinished) return;

      inputEl.value = "";

      if (state.currentQuestion < state.questionCount) {
        state.currentQuestion++;
        startMultiplication();
      } else {
        showResult();
      }
    }, 300);

    return;
  }


  // 正解
  if (BigInt(clean) === state.answer) {
    judge.textContent = "";

    if (correctResult) {
      const message = correctResult.querySelector(
        ".correct-result-message"
      );

      if (message) {
        message.textContent =
          state.currentQuestion >= state.questionCount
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
          startMultiplication();
        }, 800);
      } else {
        showResult();
      }
    }, 300);

  } else {
    // 不正解
    judge.textContent = "";

    if (yourAnswer) {
      setResultNumber(yourAnswer, clean);
    }

    if (correctAnswer) {
      setResultNumber(correctAnswer, state.answer);
    }

    if (result) {
      result.style.display = "block";
    }

    if (progress && progressBar) {
      progress.style.display = "block";

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          progressBar.style.transition = "width 3s linear";
          progressBar.style.width = "100%";
        });
      });
    }

    state.nextTimer = setTimeout(() => {
      if (state.isFinished) return;

      inputEl.style.background = "black";
      inputEl.value = "";

      if (correctResult) correctResult.style.display = "none";
      if (result) result.style.display = "none";
      if (progress) progress.style.display = "none";

      if (progressBar) {
        progressBar.style.transition = "none";
        progressBar.style.width = "0%";
      }

      if (state.currentQuestion < state.questionCount) {
        state.currentQuestion++;
        startMultiplication();
      } else {
        showResult();
      }
    }, 3000);
  }
}

// =====================
// スタート（かけ算用）
// =====================
function startMultiplicationGame() {

  // ★これ絶対必要
  state.isFinished = false;

  state.currentQuestion = 1;
  state.correctCount = 0;

  startMultiplication();
}

// =====================
// かけ暗算：問題表示の制限時間
// =====================

function startMultiplicationDisplayTimer() {

  const display = document.getElementById("display");
  const progress = document.getElementById("displayTimeProgress");
  const bar = document.getElementById("displayTimeProgressBar");

  const solveBtn = document.getElementById("solveBtn");

  const DISPLAY_TIME = 3000;

  // 前のタイマーが残っていれば停止
  if (state.displayTimer) {
    clearTimeout(state.displayTimer);
    state.displayTimer = null;
  }

  // 問題表示中の画面設定
  solveBtn.style.display = "none";
  progress.style.display = "block";

  bar.style.transition = "none";
  bar.style.width = "100%";

  // ブラウザに表示を反映させてからカウントダウン開始
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {

      bar.style.transition = `width ${DISPLAY_TIME}ms linear`;
      bar.style.width = "0%";

    });
  });

  // 3秒後に解答画面へ
  state.displayTimer = setTimeout(() => {

    if (state.isFinished) return;

    // 問題を消す
    display.textContent = "";

    // バーを隠す
    progress.style.display = "none";

    bar.style.transition = "none";
    bar.style.width = "100%";

    // 解答画面へ切り替え
    solveBtn.style.display = "none";
    document.getElementById("answerArea").style.display = "block";

    document.getElementById("homeBtn").style.display = "none";
    document.getElementById("questionInfo").style.display = "none";
    document.getElementById("questionTitle").style.display = "none";
    document.getElementById("levelInfo").style.display = "none";

    document.getElementById("answerInput").value = "";
    document.getElementById("answerInput").focus();

    state.displayTimer = null;

  }, DISPLAY_TIME);

  // ホームに戻ったときにも停止できるよう登録
  if (!Array.isArray(state.timers)) {
    state.timers = [];
  }

  state.timers.push(state.displayTimer);
}