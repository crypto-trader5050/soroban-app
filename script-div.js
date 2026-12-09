// =====================
// わり算・級段設定
// =====================

const DIV_LEVEL_CONFIG = [
  { level: "10級", aDigits: 3, bDigits: 1 },
  { level: "9級",  aDigits: 4, bDigits: 1 },
  { level: "8級",  aDigits: 4, bDigits: 2 },
  { level: "7級",  aDigits: 5, bDigits: 2 },
  { level: "6級",  aDigits: 5, bDigits: 3 },
  { level: "5級",  aDigits: 6, bDigits: 2 },
  { level: "4級",  aDigits: 6, bDigits: 3 },
  { level: "3級",  aDigits: 6, bDigits: 4 },
  { level: "2級",  aDigits: 7, bDigits: 3 },
  { level: "1級",  aDigits: 7, bDigits: 4 },

  { level: "初段", aDigits: 8,  bDigits: 3 },
  { level: "弐段", aDigits: 8,  bDigits: 4 },
  { level: "参段", aDigits: 9,  bDigits: 4 },
  { level: "四段", aDigits: 9,  bDigits: 5 },
  { level: "五段", aDigits: 10, bDigits: 5 },
  { level: "六段", aDigits: 10, bDigits: 6 },
  { level: "七段", aDigits: 11, bDigits: 6 },
  { level: "八段", aDigits: 11, bDigits: 7 },
  { level: "九段", aDigits: 12, bDigits: 7 },
  { level: "十段", aDigits: 12, bDigits: 8 }
];


// =====================
// わり算・問題生成
// =====================

function startDivision() {

  // 新しい問題では回答ロックを解除
  state.answerLocked = false;

  const answerInput = document.getElementById("answerInput");
  if (answerInput) {
    answerInput.disabled = false;
  }

  if (state.isFinished) return;

  if (state.currentQuestion > state.questionCount) {
    showResult();
    return;
  }

  console.log(
    "わり算 現在:",
    state.currentQuestion,
    "/",
    state.questionCount
  );

  const config = DIV_LEVEL_CONFIG.find(
    item => item.level === state.level
  );

  if (!config) {
    console.error("わり算設定が見つかりません:", state.level);
    return;
  }

  const problem = generateDivisionProblem(
    config.aDigits,
    config.bDigits
  );

  const el = document.getElementById("display");

  const problemText =
    `${problem.dividend.toLocaleString()} ÷ ${problem.divisor.toLocaleString()}`;

  el.textContent = problemText;

  // 文字数に応じて問題の大きさを調整
  const length =
    problemText.replace(/,/g, "").length;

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

  // 正解
  state.answer = problem.answer;

  // 回答欄・キーパッドを隠す
  document.getElementById("answerArea").style.display = "none";

  // 解答するボタンは使用しない
  document.getElementById("solveBtn").style.display = "none";

  // 問題番号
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

  // 制限時間スタート
  startDivisionDisplayTimer();
}


// =====================
// わり算・問題生成本体
// =====================

function generateDivisionProblem(
  dividendDigits,
  divisorDigits
) {

  const divisorMin =
    10n ** BigInt(divisorDigits - 1);

  const divisorMax =
    10n ** BigInt(divisorDigits) - 1n;

  const dividendMin =
    10n ** BigInt(dividendDigits - 1);

  const dividendMax =
    10n ** BigInt(dividendDigits) - 1n;

  while (true) {

    // 割る数を生成
    const divisor =
      randomBigInt(divisorMin, divisorMax);

    // 商の最小・最大を計算
    let answerMin =
      (dividendMin + divisor - 1n) / divisor;

    let answerMax =
      dividendMax / divisor;

    if (answerMin > answerMax) {
      continue;
    }

    // 商をランダム生成
    const answer =
      randomBigInt(answerMin, answerMax);

    // 割られる数
    const dividend =
      divisor * answer;

    // 桁数チェック
    if (
      dividend >= dividendMin &&
      dividend <= dividendMax
    ) {

      return {
        dividend: dividend,
        divisor: divisor,
        answer: answer
      };
    }
  }
}


// =====================
// BigIntランダム生成
// =====================

function randomBigInt(min, max) {

  if (min > max) {
    throw new Error("randomBigInt: 範囲が不正です");
  }

  const range = max - min + 1n;

  const random =
    Math.floor(Math.random() * Number(range));

  return min + BigInt(random);
}


// =====================
// わり算・ゲーム開始
// =====================

function startDivisionGame() {

  state.isFinished = false;

  state.currentQuestion = 1;
  state.correctCount = 0;

  startDivision();
}

// =====================
// わり算・回答チェック
// =====================
function checkAnswerDivision() {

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
        startDivision();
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
          startDivision();
        }, 800);
      } else {
        showResult();
      }
    }, 300);

  } else {
    // 不正解
    judge.textContent = "";

    if (yourAnswer) yourAnswer.textContent = input;
    if (correctAnswer) correctAnswer.textContent = state.answer.toLocaleString();
    if (result) result.style.display = "block";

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

        state.nextTimer = setTimeout(() => {
          if (state.isFinished) return;
          startDivision();
        }, 800);
      } else {
        showResult();
      }
    }, 3000);
  }
}

// =====================
// わり暗算：問題表示の制限時間
// =====================

function startDivisionDisplayTimer() {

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