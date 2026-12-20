
/* =========================================================
   かけ算・かけ暗算 問題作成
   ファイル：js/problem/problem-kake.js

   既存の problem-create.js は変更しない
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const kakeCard = document.querySelector(
    '.problem-type-card[data-problem-type="kake"]'
  );

  if (!kakeCard) return;

  const detail = kakeCard.querySelector(".problem-type-detail");
  const generateButton = document.querySelector("#problemGenerateButton");

  if (!detail || !generateButton) return;

  let sheetCount = 1;

  const labels = ["①", "②", "③", "④", "⑤"];

  function problemLabel(n) {
    return labels[n - 1] || String(n);
  }

  function options(min, max, suffix = "") {
    return Array.from(
      { length: max - min + 1 },
      (_, i) => `<option value="${min + i}">${min + i}${suffix}</option>`
    ).join("");
  }

  function selectOptions(items) {
    return items.map(item =>
      `<option value="${item.value}">${item.label}</option>`
    ).join("");
  }

  function makeSettings() {
    detail.innerHTML = `
      <div class="problem-create-panel kake-problem-create-panel">

        <section class="problem-count-area">
          <h3 class="problem-create-heading">作成枚数</h3>
          <div class="problem-count-buttons">
            ${[1, 2, 3, 4, 5].map(n => `
              <button type="button"
                class="problem-sheet-count-button ${n === 1 ? "selected" : ""}"
                data-sheets="${n}">${n}枚</button>
            `).join("")}
          </div>
        </section>

        <section class="problem-individual-settings-area"
          id="kakeIndividualSettings"></section>

      </div>
    `;

    const area = detail.querySelector("#kakeIndividualSettings");

    function drawSheets() {
      area.innerHTML = "";

      for (let i = 1; i <= sheetCount; i++) {
        const block = document.createElement("div");
        block.className = "individual-problem-block kake-individual-problem-block";
        block.dataset.problemNumber = i;

        block.innerHTML = `
          <section class="individual-problem-settings">
            <h3 class="problem-create-heading">
              問題${problemLabel(i)}
            </h3>

            <section class="mitori-paper-settings">
              <h3 class="problem-create-heading">問題用紙情報</h3>
              <div class="problem-paper-info">

                <div class="problem-form-item">
                  <label class="problem-form-label">タイトル</label>
                  <input class="problem-form-input individual-paper-input"
                    data-field="title" placeholder="例：かけ算">
                </div>

                <div class="problem-form-item">
                  <label class="problem-form-label">時間（分）</label>
                  <input type="number" min="1"
                    class="problem-form-input individual-paper-input"
                    data-field="time" placeholder="例：7">
                </div>

                <div class="problem-form-item">
                  <label class="problem-form-label">級・段位</label>
                  <input class="problem-form-input individual-paper-input"
                    data-field="grade" placeholder="例：10級、1級、初段">
                </div>

                <div class="problem-form-item">
                  <label class="problem-form-label">回数</label>
                  <input class="problem-form-input individual-paper-input"
                    data-field="round" placeholder="例：第1回">
                </div>

                <div class="problem-form-item full">
                  <label class="problem-form-label">自由文</label>
                  <input class="problem-form-input individual-paper-input"
                    data-field="freeText" maxlength="100"
                    placeholder="必要な場合のみ入力してください">
                </div>

              </div>
            </section>

            <section class="problem-count-area">
              <h3 class="problem-create-heading">総問題数</h3>
              <div class="problem-count-buttons">
                ${[10, 15, 20, 30, 40, 50, 60].map(n => `
                  <button type="button"
                    class="problem-count-button individual-count-button"
                    data-count="${n}">${n}問</button>
                `).join("")}
              </div>
            </section>

            <section class="problem-count-area">
              <h3 class="problem-create-heading">小数を含む問題数</h3>
              <select class="problem-form-select decimal-question-count">
                <option value="0">0問</option>
              </select>
              <p class="problem-section-status">
                総問題数を選択すると、選べる問題数が表示されます。
              </p>
            </section>

            <section class="problem-section-area">
              <h3 class="problem-create-heading">問題設定</h3>
              <div class="problem-section-list individual-section-list"></div>
              <button type="button"
                class="problem-add-section-button individual-add-section-button">
                ＋ 区間を追加
              </button>
              <div class="problem-section-status individual-section-status">
                総問題数を選択してください。
              </div>
            </section>

            ${i === 1 && sheetCount > 1 ? `
              <div class="problem-copy-settings-area">
                <button type="button"
                  class="problem-copy-settings-button kake-copy-button">
                  問題①の設定を問題②以降にコピー
                </button>
              </div>
            ` : ""}
          </section>
        `;

        area.appendChild(block);
        initializeSheet(block);
      }

      const copyButton = area.querySelector(".kake-copy-button");

      let hasShownCopyNote = false;

      if (copyButton) {
        copyButton.addEventListener("click", () => {
          const source = area.querySelector(
            '.individual-problem-block[data-problem-number="1"]'
          );

          for (let i = 2; i <= sheetCount; i++) {
            const target = area.querySelector(
              `.individual-problem-block[data-problem-number="${i}"]`
            );
            if (source && target) copySettings(source, target);
          }

          const roundInput = source.querySelector(
            '[data-field="round"]'
          );

          const roundValue = roundInput
            ? roundInput.value
            : "";

          if (!roundValue.includes("回") && !hasShownCopyNote) {
            alert(
              "問題①の設定を、問題②以降にコピーしました。\n\n" +
              "※回数に「回」を付けて入力すると、コピー先で自動的に連番になります。"
            );

            hasShownCopyNote = true;

          } else {

            alert(
              "問題①の設定を、問題②以降にコピーしました。"
            );

            if (roundValue.includes("回")) {
              hasShownCopyNote = true;
            }
          }
        });
      }
    }

    function initializeSheet(block) {
      const countButtons = block.querySelectorAll(".individual-count-button");
      const sectionList = block.querySelector(".individual-section-list");
      const addButton = block.querySelector(".individual-add-section-button");
      const status = block.querySelector(".individual-section-status");

      let totalQuestions = 0;

      const decimalCountSelect = block.querySelector(".decimal-question-count");

      function updateDecimalCountOptions() {
        const previous = Number(decimalCountSelect.value) || 0;

        decimalCountSelect.innerHTML = Array.from(
          { length: totalQuestions + 1 },
          (_, n) => `<option value="${n}">${n}問</option>`
        ).join("");

        decimalCountSelect.value = String(
          Math.min(previous, totalQuestions)
        );
      }

      countButtons.forEach(button => {
        button.addEventListener("click", () => {
          countButtons.forEach(b => b.classList.remove("selected"));
          button.classList.add("selected");

          totalQuestions = Number(button.dataset.count);
          updateDecimalCountOptions();
          sectionList.innerHTML = "";
          addSection();
          updateStatus();
        });
      });

      addButton.addEventListener("click", () => {
        if (!totalQuestions) {
          alert("先に総問題数を選択してください。");
          return;
        }

        const last = sectionList.querySelector(".problem-section:last-child");
        const lastEnd = last
          ? Number(last.querySelector(".section-end").value) || 0
          : 0;

        if (lastEnd >= totalQuestions) {
          alert("すべての問題が設定されています。");
          return;
        }

        addSection();
        updateStatus();
      });

      function addSection() {
        const previous = sectionList.querySelector(".problem-section:last-child");
        const start = previous
          ? Number(previous.querySelector(".section-end").value) + 1
          : 1;

        const section = document.createElement("div");
        section.className = "problem-section";

        section.innerHTML = `
          <h4 class="problem-section-title">
            区間 ${sectionList.children.length + 1}
          </h4>

          <div class="problem-section-range">
            <div class="problem-form-item">
              <label class="problem-form-label">開始問題</label>
              <input type="number" min="1" class="problem-form-input section-start"
                value="${start}">
            </div>
            <div class="problem-form-item">
              <label class="problem-form-label">終了問題</label>
              <input type="number" min="1" class="problem-form-input section-end"
                value="${totalQuestions}">
            </div>
          </div>

          <div class="problem-section-settings">

            <div class="problem-form-item">
              <label class="problem-form-label">かけられる数・総桁数</label>
              <div class="problem-digit-range">
                <select class="problem-form-select a-int-min">
                  ${options(1, 10, "桁")}
                </select>
                <span>～</span>
                <select class="problem-form-select a-int-max">
                  ${options(1, 10, "桁")}
                </select>
              </div>
            </div>

            <div class="problem-form-item">
              <label class="problem-form-label">かける数・総桁数</label>
              <div class="problem-digit-range">
                <select class="problem-form-select b-int-min">
                  ${options(1, 10, "桁")}
                </select>
                <span>～</span>
                <select class="problem-form-select b-int-max">
                  ${options(1, 10, "桁")}
                </select>
              </div>
            </div>

            <p class="problem-section-status">
              ※小数点と先頭の0は桁数に含みません。
            </p>

            <div class="problem-form-item">
              <label class="problem-form-label">小数の表記</label>
              <select class="problem-form-select leading-zero">
                <option value="no" selected>先頭の0を付けない</option>
                <option value="point-zero">0. の形式を含める</option>
                <option value="point-zero-one">0.0 の形式を含める</option>
                <option value="point-zero-two">0.00 の形式を含める</option>
              </select>
            </div>

            <div class="problem-form-item">
              <label class="problem-form-label">答えの処理方法</label>
              <select class="problem-form-select rounding-mode">
                <option value="round" selected>四捨五入</option>
                <option value="truncate">切り捨て</option>
              </select>
            </div>

            <div class="problem-form-item rounding-place-area">
              <label class="problem-form-label">処理する位</label>
              <select class="problem-form-select rounding-place">
                <option value="-1">整数未満</option>
                <option value="1">小数第1位未満</option>
                <option value="2" selected>小数第2位未満</option>
                <option value="3">小数第3位未満</option>
                <option value="4">小数第4位未満</option>
                <option value="5">小数第5位未満</option>
              </select>
            </div>

          </div>
        `;

        sectionList.appendChild(section);

        const rounding = section.querySelector(".rounding-mode");
        const placeArea = section.querySelector(".rounding-place-area");

        function updateRounding() {
          placeArea.style.display =
            rounding.value === "exact" ? "none" : "";
        }

        rounding.addEventListener("change", updateRounding);
        updateRounding();

        section.querySelectorAll("input, select").forEach(input => {
          input.addEventListener("change", updateStatus);
        });
      }

      function updateStatus() {
        if (!totalQuestions) {
          status.textContent = "総問題数を選択してください。";
          status.classList.remove("warning");
          return;
        }

        const sections = [...sectionList.querySelectorAll(".problem-section")];
        const last = sections.length
          ? Number(sections[sections.length - 1].querySelector(".section-end").value) || 0
          : 0;

        if (last === totalQuestions) {
          status.textContent = `第1問～第${totalQuestions}問まで設定されています。`;
          status.classList.remove("warning");
        } else {
          status.textContent = `未設定の問題があります。現在は第${last}問まで設定されています。`;
          status.classList.add("warning");
        }
      }
    }

    function incrementRoundValue(value, increment) {
      const match = String(value).match(
        /^(.*?)([0-9０-９]+)(回)$/
      );

      if (!match) return value;

      const prefix = match[1];
      const digits = match[2];
      const suffix = match[3];

      const number = Number(
        digits.replace(/[０-９]/g, char =>
          String(char.charCodeAt(0) - 0xFF10)
        )
      ) + increment;

      let result = String(number).padStart(
        digits.length,
        "0"
      );

      if (/[０-９]/.test(digits)) {
        result = result.replace(/[0-9]/g, char =>
          String.fromCharCode(char.charCodeAt(0) + 0xFEE0)
        );
      }

      return prefix + result + suffix;
    }

    function copySettings(source, target) {
      // ① 総問題数を先に選択し、コピー先の区間を初期化する
      const selectedCount = source.querySelector(
        ".individual-count-button.selected"
      );

      if (selectedCount) {
        const targetCount = [
          ...target.querySelectorAll(".individual-count-button")
        ].find(
          button => button.dataset.count === selectedCount.dataset.count
        );

        if (targetCount) targetCount.click();
      }

      // ② 区間以外の設定をコピーする
      source.querySelectorAll("input, select").forEach(input => {
        if (input.closest(".problem-section")) return;
        if (input.closest(".individual-count-button")) return;

        const inputs = [
          ...target.querySelectorAll("input, select")
        ].filter(el =>
          !el.closest(".problem-section") &&
          !el.closest(".individual-count-button")
        );

        const index = [
          ...source.querySelectorAll("input, select")
        ].filter(el =>
          !el.closest(".problem-section") &&
          !el.closest(".individual-count-button")
        ).indexOf(input);

        const targetInput = inputs[index];

        if (targetInput) {
          if (input.dataset.field === "round") {
            const sourceNumber =
              Number(source.dataset.problemNumber);

            const targetNumber =
              Number(target.dataset.problemNumber);

            targetInput.value = incrementRoundValue(
              input.value,
              targetNumber - sourceNumber
            );
          } else {
            targetInput.value = input.value;
          }

          targetInput.dispatchEvent(
            new Event("change", { bubbles: true })
          );
        }
      });

      // ③ 元の区間を取得する
      const sourceSections = [
        ...source.querySelectorAll(".problem-section")
      ];

      const targetList = target.querySelector(".individual-section-list");
      const targetAdd = target.querySelector(
        ".individual-add-section-button"
      );

      if (!targetList || !targetAdd) return;

      // 総問題数の選択によって、コピー先には最初の区間が作成済み

      // ④ 各区間を順番に作成して設定をコピーする
      sourceSections.forEach((sourceSection, index) => {
        if (index > 0) {
          const previousTarget = targetList.querySelector(
            ".problem-section:last-child"
          );
          const previousSource = sourceSections[index - 1];

          if (!previousTarget || !previousSource) return;

          // 次の区間を追加できるよう、直前の終了問題を設定
          const targetEnd = previousTarget.querySelector(".section-end");
          const sourceEnd = previousSource.querySelector(".section-end");

          targetEnd.value = sourceEnd.value;
          targetEnd.dispatchEvent(
            new Event("change", { bubbles: true })
          );

          targetAdd.click();
        }

        const targetSections = targetList.querySelectorAll(".problem-section");
        const targetSection = targetSections[index];

        if (!targetSection) return;

        const sourceInputs = sourceSection.querySelectorAll("input, select");
        const targetInputs = targetSection.querySelectorAll("input, select");

        sourceInputs.forEach((input, j) => {
          if (!targetInputs[j]) return;

          targetInputs[j].value = input.value;
          targetInputs[j].dispatchEvent(
            new Event("change", { bubbles: true })
          );
        });
      });
    }




    detail.querySelectorAll("[data-sheets]").forEach(button => {
      button.addEventListener("click", () => {
        detail.querySelectorAll("[data-sheets]").forEach(b => b.classList.remove("selected"));
        button.classList.add("selected");
        sheetCount = Number(button.dataset.sheets);
        drawSheets();
      });
    });

    drawSheets();
  }

  /* 既存カードの開閉後に設定画面を作成 */
  kakeCard.querySelector(".problem-type-card-button")
    ?.addEventListener("click", () => {
      setTimeout(() => {
        if (kakeCard.classList.contains("expanded")) {
          makeSettings();
        }
      }, 0);
    });

  /* =========================================================
     かけ算の問題生成
     既存のみとり算の生成処理には触れない
  ========================================================= */

  window.generateKakeSheets = () => {
    if (!kakeCard.classList.contains("expanded")) return;

    const blocks = [...detail.querySelectorAll(".individual-problem-block")];

    if (!blocks.length) {
      alert("かけ算の設定を開いてください。");
      return;
    }

    const sheets = [];

    for (const block of blocks) {
      const countButton = block.querySelector(".individual-count-button.selected");
      const total = countButton ? Number(countButton.dataset.count) : 0;

      if (!total) {
        alert(`問題${problemLabel(Number(block.dataset.problemNumber))}の総問題数を選択してください。`);
        return;
      }

      const sections = [...block.querySelectorAll(".problem-section")];

      if (!sections.length) {
        alert("問題設定の区間がありません。");
        return;
      }

      const decimalQuestionCount = Number(
        block.querySelector(".decimal-question-count").value
      );

      const ranges = sections.map(section => ({
        start: Number(section.querySelector(".section-start").value),
        end: Number(section.querySelector(".section-end").value),
        aIntMin: Number(section.querySelector(".a-int-min").value),
        aIntMax: Number(section.querySelector(".a-int-max").value),
        bIntMin: Number(section.querySelector(".b-int-min").value),
        bIntMax: Number(section.querySelector(".b-int-max").value),
        leadingZero: section.querySelector(".leading-zero").value,
        roundingMode: section.querySelector(".rounding-mode").value,
        roundingPlace: Number(section.querySelector(".rounding-place").value)
      }));

      ranges.sort((a, b) => a.start - b.start);

      let expectedStart = 1;

      for (const r of ranges) {
        if (
          !Number.isInteger(r.start) ||
          !Number.isInteger(r.end) ||
          r.start !== expectedStart ||
          r.end < r.start ||
          r.end > total
        ) {
          alert("区間の開始問題・終了問題を確認してください。区間に抜けや重複がないように設定してください。");
          return;
        }

        if (
          r.aIntMin > r.aIntMax ||
          r.bIntMin > r.bIntMax
        ) {
          alert("総桁数の最小値と最大値を確認してください。");
          return;
        }

        expectedStart = r.end + 1;
      }

      if (expectedStart !== total + 1) {
        alert("総問題数の最後まで区間を設定してください。");
        return;
      }

      const getField = name =>
        block.querySelector(`[data-field="${name}"]`)?.value.trim() || "";

      const problems = [];

      // 全問題を小数問題の候補にする
      const decimalEligible = Array.from(
        { length: total },
        (_, index) => index + 1
      );

      // 指定された小数問題数を実現できるか確認
      if (
        !Number.isInteger(decimalQuestionCount) ||
        decimalQuestionCount < 0 ||
        decimalQuestionCount > total
      ) {
        alert("小数を含む問題数を確認してください。");
        return;
      }

      // 小数を含める問題番号をランダムに選ぶ
      for (let i = decimalEligible.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [decimalEligible[i], decimalEligible[j]] =
          [decimalEligible[j], decimalEligible[i]];
      }

      const decimalQuestionNumbers = new Set(
        decimalEligible.slice(0, decimalQuestionCount)
      );

      // 問題を生成する
      for (let q = 1; q <= total; q++) {
        const r = ranges.find(x => q >= x.start && q <= x.end);

        const useDecimal = decimalQuestionNumbers.has(q);

        // 最初の小数問題では、0.xxx形式を優先する
        const firstDecimalQuestion =
          useDecimal &&
          q === Math.min(...decimalQuestionNumbers);

        const decimalSide = Math.random() < 0.5 ? "a" : "b";
        const bothDecimal = useDecimal && Math.random() < 0.25;

        const a = makeOperand(
          r,
          "a",
          useDecimal && (bothDecimal || decimalSide === "a"),
          firstDecimalQuestion && (bothDecimal || decimalSide === "a")
        );

        const b = makeOperand(
          r,
          "b",
          useDecimal && (bothDecimal || decimalSide === "b"),
          firstDecimalQuestion && (bothDecimal || decimalSide === "b")
        );

        const rawAnswer = a.value * b.value;
        const answer = processAnswer(
          rawAnswer,
          r.roundingMode,
          r.roundingPlace
        );

        problems.push({
          number: q,
          a: a.text,
          b: b.text,
          answer,
          instruction: makeInstruction(r)
        });
      }

      sheets.push({
        title: getField("title") || "かけ算",
        time: getField("time"),
        grade: getField("grade"),
        round: getField("round"),
        freeText: getField("freeText"),
        problems
      });
    }

    const html = sheets.map(renderSheet).join("");

    return html;
  };
  
  /* =========================================================
     共通の問題生成・個別確定・印刷画面への受け渡し
     問題用紙1枚ごとに確定状態を管理
  ========================================================= */

  const generationState = {
    mitori: [],
    kake: [],
    wari: []
  };

  const mitoriCard = document.querySelector(
    '.problem-type-card[data-problem-type="mitori"]'
  );

  const wariCard = document.querySelector(
    '.problem-type-card[data-problem-type="wari"]'
  );

  // 確認画面
  const previewArea = document.createElement("div");
  previewArea.id = "problemGenerationPreview";
  previewArea.className = "problem-generation-preview";

  generateButton.insertAdjacentElement("afterend", previewArea);

  /*
   * 生成HTMLを1枚ずつに分割する
   *
   * みとり算：#problemGeneratedSheets の子要素
   * かけ算　：.kake-print-sheet
   * わり算　：.wari-print-sheet
   */
  function splitGeneratedSheets(html, type) {
    const template = document.createElement("template");
    template.innerHTML = html;

    if (type === "mitori") {
      const wrapper = template.content.querySelector(
        "#problemGeneratedSheets"
      );

      if (!wrapper) return [];

      return Array.from(wrapper.children).map(
        sheet => sheet.outerHTML
      );
    }

    const selector = type === "wari"
      ? ".wari-print-sheet"
      : ".kake-print-sheet";

    return Array.from(
      template.content.querySelectorAll(selector)
    ).map(sheet => sheet.outerHTML);
  }

  /*
   * 新しい生成結果を反映する
   * 決定済みの用紙は以前のHTMLを維持する
   */
  function updateGeneratedSheets(type, newSheets) {
    const oldSheets = generationState[type];
    const updatedSheets = [];

    newSheets.forEach((html, index) => {
      const oldSheet = oldSheets[index];

      if (oldSheet && oldSheet.confirmed) {
        updatedSheets.push(oldSheet);
      } else {
        updatedSheets.push({
          html,
          confirmed: false
        });
      }
    });

    // 新しい生成枚数より前の確定済み用紙がある場合は保持
    oldSheets.forEach((oldSheet, index) => {
      if (
        index >= newSheets.length &&
        oldSheet.confirmed
      ) {
        updatedSheets.push(oldSheet);
      }
    });

    generationState[type] = updatedSheets;
  }

  /*
   * 確認画面を描画
   */
  function renderGenerationPreview() {
    previewArea.innerHTML = "";

    const types = [
      ["kake", "かけ算"],
      ["wari", "わり算"],
      ["mitori", "みとり算"]
    ];

    let hasSheets = false;
    let allConfirmed = true;

    types.forEach(([type, label]) => {
      const sheets = generationState[type];

      sheets.forEach((item, index) => {
        hasSheets = true;

        if (!item.confirmed) {
          allConfirmed = false;
        }

        const section = document.createElement("section");
        section.className = "problem-generation-result";
        section.dataset.problemType = type;
        section.dataset.sheetIndex = index;

        const heading = document.createElement("div");
        heading.className = "problem-generation-result-heading";

        const title = document.createElement("strong");
        title.textContent =
          `${label} ${index + 1}枚目`;

        heading.appendChild(title);
        section.appendChild(heading);

        // 問題用紙
        const content = document.createElement("div");
        content.className = "problem-generation-result-content";
        content.innerHTML = item.html;

        section.appendChild(content);

        // 問題用紙の下に確定・取り消しボタンを配置
        const confirmButton = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.className = "problem-confirm-button";
        confirmButton.dataset.confirmType = type;
        confirmButton.dataset.sheetIndex = index;

        confirmButton.textContent = item.confirmed
          ? "決定を取り消す"
          : "この問題に決定";

        section.appendChild(confirmButton);

        previewArea.appendChild(section);
      });
    });

    // すべての生成済み用紙が決定された場合だけ印刷ボタンを表示
    if (hasSheets && allConfirmed) {
      const printButton = document.createElement("button");

      printButton.type = "button";
      printButton.className = "problem-proceed-print-button";
      printButton.textContent =
        "決定した問題を印刷画面へ進む";

      printButton.addEventListener(
        "click",
        moveToPrintPage
      );

      previewArea.appendChild(printButton);
    }
  }

  /*
   * 印刷画面へ移動
   */
  function moveToPrintPage() {
    const allSheets = [
      ...generationState.kake,
      ...generationState.wari,
      ...generationState.mitori
    ];

    if (
      allSheets.length === 0 ||
      allSheets.some(item => !item.confirmed)
    ) {
      alert("すべての問題用紙を決定してください。");
      return;
    }

    /*
    * 回数ごとに解答をまとめる
    */
    const roundGroups = new Map();

    let duplicateError = "";

    function collectAnswers(sheets, subjectKey, subjectTitle) {
      for (let i = 0; i < sheets.length; i++) {
        const holder = document.createElement("div");
        holder.innerHTML = sheets[i].html;

        const sheetRoot = holder.querySelector(
          "[data-sheet-round]"
        );

        const rows = holder.querySelectorAll(
          '[data-answer-key="true"]'
        );

        if (
          !sheetRoot ||
          !rows.length ||
          Array.from(rows).some(row =>
            !row.hasAttribute("data-problem-number") ||
            !row.hasAttribute("data-answer")
          )
        ) {
          return false;
        }

        // 入力された回数をそのまま取得
        const round = sheetRoot.getAttribute("data-sheet-round") ?? "";

        // 同じ回数のグループを取得
        let group = roundGroups.get(round);

        if (!group) {
          group = {
            round,
            subjects: {
              kake: null,
              wari: null,
              mitori: null
            }
          };

          roundGroups.set(round, group);
        }

        // 同じ種目・同じ回数がすでに存在する場合はエラー
        if (group.subjects[subjectKey]) {
          duplicateError =
            `${round ? `「${round}」の` : ""}${subjectTitle}が重複しています。\n` +
            "同じ種目・同じ回数の問題用紙は複数作成できません。\n" +
            "問題用紙を確認してください。";

          return false;
        }

        group.subjects[subjectKey] = {
          title: subjectTitle,
          answers: []
        };

        // 解答を追加
        const answers = Array.from(rows).map(row => ({
          number: row.dataset.problemNumber,
          answer: row.dataset.answer
        }));

        group.subjects[subjectKey].answers.push(...answers);
      }

      return true;
    }

    /*
    * 科目ごとに解答を収集
    * グループの順番は最初に見つかった順
    */
    const collected =
      collectAnswers(generationState.kake, "kake", "かけ算") &&
      collectAnswers(generationState.wari, "wari", "わり算") &&
      collectAnswers(generationState.mitori, "mitori", "みとり算");

    if (!collected) {
      alert(
        duplicateError ||
        "解答データを読み取れませんでした。\n" +
        "問題用紙を再生成して、もう一度決定してください。"
      );
      return;
    }

    /*
    * HTMLに安全に表示するための処理
    */
    function escapeAnswerText(value) {
      return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[c]);
    }

    /*
    * 答えの整数部分に3桁区切りを付ける
    */
    function formatAnswerNumber(value) {
      const raw = String(value).trim();
      const normalized = raw.replace(/,/g, "");

      if (!/^-?\d+(?:\.\d+)?$/.test(normalized)) {
        return raw;
      }

      const parts = normalized.split(".");
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return parts.join(".");
    }

    /*
    * 解答ページを作成
    */
    const roundHtml = Array.from(roundGroups.values()).map(group => {

      // 科目の表示順を指定
      const subjects = [
        group.subjects.kake,
        group.subjects.wari,
        group.subjects.mitori
      ].filter(Boolean);

      return `
        <section style="
          border:3px solid #222;
          padding:14px 16px 16px;
          margin:0 0 22px;
          box-sizing:border-box;
        ">
          <h2 style="
            text-align:center;
            font-size:22px;
            margin:0 0 14px;
            padding:0 0 9px;
            border-bottom:2px solid #555;
          ">${escapeAnswerText(group.round || "")}</h2>

          <div style="
            display:grid;
            grid-template-columns:repeat(${subjects.length}, minmax(0, 1fr));
            gap:0 18px;
            align-items:start;
          ">
            ${subjects.map(subject => `
              <div style="min-width:0;">
                <h3 style="
                  text-align:center;
                  font-size:17px;
                  margin:0 0 9px;
                  padding:7px 4px;
                  background:#eee;
                  border-bottom:2px solid #777;
                ">${subject.title}</h3>

              ${subject.answers.map((answer, answerIndex) => {
                const answerText =
                  formatAnswerNumber(answer.answer);

                const answerFontSize = Math.min(
                  15,
                  145 / Math.max(1, answerText.length * 0.62)
                );

                return `
                  <div style="
                    display:flex;
                    align-items:center;
                    gap:7px;
                    min-height:32px;
                    border-bottom:1px solid #ccc;
                    padding:3px 4px;
                    box-sizing:border-box;
                    font-size:15px;
                    break-inside:avoid;
                  ">
                    <span style="
                      min-width:25px;
                      text-align:right;
                      color:#555;
                      font-family:sans-serif;
                      flex-shrink:0;
                    ">${answerIndex + 1}.</span>

                    <strong style="
                      display:block;
                      flex:1 1 auto;
                      min-width:0;
                      font-family:'Soloburn', sans-serif;
                      font-variant-numeric:tabular-nums;
                      white-space:nowrap;
                      overflow-wrap:normal;
                      word-break:normal;
                      font-size:${answerFontSize}px;
                      font-weight:normal;
                    ">${escapeAnswerText(answerText)}</strong>
                  </div>
                `;
              }).join("")}

              </div>
            `).join("")}
          </div>
        </section>
      `;
    }).join("");

    /*
    * 解答ページのHTMLを作成
    */
    const answerHtml = `
      <section class="combined-answer-sheet" style="
        background:#fff;
        color:#111;
        max-width:1000px;
        margin:0 auto;
        padding:28px;
        box-sizing:border-box;
        page-break-before:always;
        break-before:page;
        font-family:sans-serif;
      ">
        <h1 style="
          text-align:center;
          font-size:28px;
          margin:0 0 28px;
          padding-bottom:12px;
          border-bottom:3px solid #222;
        ">解答</h1>

        ${roundHtml}
      </section>
    `;

    /*
    * 問題用紙のHTML
    */
    const mitoriHtml = generationState.mitori
      .map(item => item.html)
      .join("");

    const kakeHtml = generationState.kake
      .map(item => item.html)
      .join("");

    const wariHtml = generationState.wari
      .map(item => item.html)
      .join("");

    /*
    * 問題用紙の後ろに解答ページを追加
    */
    const combinedHtml =
      kakeHtml +
      wariHtml +
      (
        generationState.mitori.length
          ? `<div id="problemGeneratedSheets">${mitoriHtml}</div>`
          : ""
      ) +
      answerHtml;

    /*
    * 印刷画面へ保存
    */
    try {
      sessionStorage.setItem(
        "generatedProblemSheets",
        combinedHtml
      );
    } catch (error) {
      alert(
        "問題用紙を保存できませんでした。\n" +
        "問題数を減らして、もう一度お試しください。"
      );
      return;
    }

    window.location.href = "problem-sheet.html";
  }

  /*
   * 問題生成ボタン
   * かけ算 → わり算 → みとり算の順番で生成
   */
  generateButton.addEventListener("click", () => {
    const mitoriIsOpen =
      !!mitoriCard &&
      mitoriCard.classList.contains("expanded");

    const kakeIsOpen =
      kakeCard.classList.contains("expanded");

    const wariIsOpen =
      !!wariCard &&
      wariCard.classList.contains("expanded");

    if (!mitoriIsOpen && !kakeIsOpen && !wariIsOpen) {
      alert("みとり算・かけ算・わり算のいずれかの設定を開いてください。");
      return;
    }

    // ① かけ算を生成
    if (kakeIsOpen) {
      const kakeHtml =
        window.generateKakeSheets?.();

      if (!kakeHtml) {
        renderGenerationPreview();
        return;
      }

      const kakeSheets = splitGeneratedSheets(
        kakeHtml,
        "kake"
      );

      if (!kakeSheets.length) {
        alert("かけ算の問題用紙を取得できませんでした。");
        return;
      }

      updateGeneratedSheets("kake", kakeSheets);
    }

    // ② わり算を生成
    if (wariIsOpen) {
      const wariHtml =
        window.generateWariSheets?.();

      if (!wariHtml) {
        renderGenerationPreview();
        return;
      }

      const wariSheets = splitGeneratedSheets(
        wariHtml,
        "wari"
      );

      if (!wariSheets.length) {
        alert("わり算の問題用紙を取得できませんでした。");
        return;
      }

      updateGeneratedSheets("wari", wariSheets);
    }

    // ③ みとり算を生成
    if (mitoriIsOpen) {
      const mitoriHtml =
        window.generateMitoriSheets?.();

      if (!mitoriHtml) {
        renderGenerationPreview();
        return;
      }

      const mitoriSheets = splitGeneratedSheets(
        mitoriHtml,
        "mitori"
      );

      if (!mitoriSheets.length) {
        alert("みとり算の問題用紙を取得できませんでした。");
        return;
      }

      updateGeneratedSheets("mitori", mitoriSheets);
    }

    renderGenerationPreview();
  });

  /*
   * 問題用紙ごとの確定・取り消し
   */
  previewArea.addEventListener("click", event => {
    const button = event.target.closest(
      ".problem-confirm-button"
    );

    if (!button) return;

    const type = button.dataset.confirmType;
    const index = Number(button.dataset.sheetIndex);

    const item = generationState[type]?.[index];

    if (!item) return;

    // 決定状態を反転
    item.confirmed = !item.confirmed;

    renderGenerationPreview();
  });

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }


function makeOperand(r, side, useDecimal = false, forceZeroInteger = false) {
  const minDigits = r[`${side}IntMin`];
  const maxDigits = r[`${side}IntMax`];

  // 総桁数は、有効数字の桁数として扱う
  const totalDigits = randomInt(minDigits, maxDigits);

  // 整数の場合
  if (!useDecimal) {
    const min = totalDigits === 1
      ? 1
      : 10 ** (totalDigits - 1);

    const max = 10 ** totalDigits - 1;
    const value = randomInt(min, max);

    return {
      text: formatNumber(value),
      value
    };
  }

  const style = r.leadingZero || "no";

  const maxLeadingFractionZeros = {
    "no": -1,
    "point-zero": 0,
    "point-zero-one": 1,
    "point-zero-two": 2
  }[style] ?? -1;

  // 0.xxx形式を使用できるか
  const canUseZeroInteger =
    maxLeadingFractionZeros >= 0;

  const useZeroInteger =
    canUseZeroInteger &&
    (forceZeroInteger || Math.random() < 0.35);

  let textValue;

  if (useZeroInteger) {
    // 0.xxx形式
    // 小数部の先頭の0は総桁数に含めない
    const leadingFractionZeros = randomInt(
      0,
      maxLeadingFractionZeros
    );

    // 指定された総桁数の有効数字を作る
    // 最後の数字は必ず0以外にする
    const prefix = totalDigits === 1
      ? String(randomInt(1, 9))
      : (
          String(
            randomInt(
              10 ** (totalDigits - 2),
              10 ** (totalDigits - 1) - 1
            )
          ) +
          String(randomInt(1, 9))
        );

    const fraction =
      "0".repeat(leadingFractionZeros) + prefix;

    textValue = `0.${fraction}`;

  } else {
    // 整数部が1以上の小数
    // 小数を含めるには最低2桁必要
    if (totalDigits < 2) {
      const value = randomInt(1, 9);

      return {
        text: String(value),
        value
      };
    }

    // 総桁数を維持して整数部と小数部に分ける
    const decimalDigits = randomInt(
      1,
      totalDigits - 1
    );

    const integerDigits =
      totalDigits - decimalDigits;

    const integerMin = integerDigits === 1
      ? 1
      : 10 ** (integerDigits - 1);

    const integerMax =
      10 ** integerDigits - 1;

    const integerPart = randomInt(
      integerMin,
      integerMax
    );

    // 小数部の最後は必ず0以外にする
    const fractionPrefix = decimalDigits > 1
      ? String(
          randomInt(
            0,
            10 ** (decimalDigits - 1) - 1
          )
        ).padStart(decimalDigits - 1, "0")
      : "";

    const fraction =
      fractionPrefix + randomInt(1, 9);

    textValue = `${integerPart}.${fraction}`;
  }

  const value = Number(textValue);

  // 表示用の文字列を整える
  let display = String(value);

  if (display.includes(".")) {
    display = display.replace(/0+$/, "");
    display = display.replace(/\.$/, "");
  }

  // 先頭の0を補う
  if (display.startsWith(".")) {
    display = "0" + display;
  }

  // カンマは整数部にだけ付ける
  const parts = display.split(".");
  parts[0] = parts[0].replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ","
  );

  display = parts.join(".");

  return {
    text: display,
    value
  };
}

  function processAnswer(value, mode, places) {
    const digits = Math.max(0, places);
    const factor = 10 ** digits;

    const adjusted = mode === "round"
      ? Math.round((value + Number.EPSILON) * factor)
      : Math.trunc(value * factor);

    return formatNumber(adjusted / factor);
  }

  function formatNumber(value) {
    if (!Number.isFinite(Number(value))) return String(value);

    let text = Number(Number(value).toPrecision(12)).toString();

    if (text.includes(".")) {
      text = text.replace(/0+$/, "");
      text = text.replace(/\.$/, "");
    }

    const parts = text.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    return parts.join(".");
  }


  function makeInstruction(r) {
    const place = r.roundingPlace === -1
      ? "整数未満"
      : `小数第${r.roundingPlace}位未満`;

    const method = r.roundingMode === "round"
      ? "四捨五入"
      : "切り捨て";

    return `答えは${place}を${method}して答えなさい。`;
  }


  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[c]);
  }


  function renderSheet(sheet) {
    const useTwoColumns =
      sheet.problems.length >= 30 &&
      !sheet.problems.some(p =>
        String(p.a).replace(/\D/g, "").length +
        String(p.b).replace(/\D/g, "").length >= 10
      );

    const middle = Math.ceil(sheet.problems.length / 2);

    const problemColumns = useTwoColumns
      ? [
          sheet.problems.slice(0, middle),
          sheet.problems.slice(middle)
        ]
      : [sheet.problems];

    return `
      <section class="kake-print-sheet"
        data-sheet-round="${escapeHtml(sheet.round || "")}"
        style="
        background:#fff;
        color:#111;
        max-width:1000px;
        margin:0 auto 24px;
        padding:28px;
        box-sizing:border-box;
        page-break-after:always;
        font-family:sans-serif;
      ">

        <header style="
          border-bottom:2px solid #222;
          padding-bottom:10px;
          margin-bottom:18px;
        ">
          <h1 style="
            text-align:center;
            margin:0 0 14px;
            font-size:26px;
          ">
            ${escapeHtml(sheet.title)}
          </h1>

          <div style="
            display:flex;
            flex-wrap:wrap;
            gap:20px;
            justify-content:space-between;
            font-size:14px;
          ">
            <span>時間：${escapeHtml(sheet.time || "　　　　")} 分</span>
            <span>級・段位：${escapeHtml(sheet.grade || "　　　　　　")}</span>
            ${sheet.round
              ? `<span>${escapeHtml(sheet.round)}</span>`
              : ""}
          </div>

          ${sheet.freeText
            ? `<p style="margin:10px 0 0;">${escapeHtml(sheet.freeText)}</p>`
            : ""}

          ${[...new Set(sheet.problems.map(p => p.instruction).filter(Boolean))]
            .map(instruction => `
              <p style="margin:10px 0 0;">
                ${escapeHtml(instruction)}
              </p>
            `).join("")}

          <p style="margin:12px 0 0;">
            氏名：________________________________
          </p>
        </header>

        <div style="
          display:grid;
          grid-template-columns:${useTwoColumns ? "repeat(2, minmax(0, 1fr))" : "1fr"};
          gap:${useTwoColumns ? "12px" : "0"};
          width:100%;
          box-sizing:border-box;
        ">

          ${problemColumns.map(column => `
            <div style="
              border:2px solid #222;
              min-width:0;
              box-sizing:border-box;
            ">

              ${column.map(p => `
                <div
                  data-answer-key="true"
                  data-problem-number="${p.number}"
                  data-answer="${escapeHtml(p.answer)}"
                  style="
                  display:grid;
                  grid-template-columns:${useTwoColumns ? "34px minmax(0, 1fr)" : "60px minmax(0, 1fr)"};
                  min-height:${useTwoColumns ? "42px" : "48px"};
                  border-bottom:1px solid #777;
                  box-sizing:border-box;
                  break-inside:avoid;
                ">

                  <div style="
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    border-right:1px solid #777;
                    font-size:${useTwoColumns ? "12px" : "15px"};
                    font-weight:600;
                  ">
                    ${p.number}
                  </div>

                  <div style="
                    display:flex;
                    align-items:center;
                    justify-content:flex-start;
                    padding:${useTwoColumns ? "4px 5px" : "5px 18px"};
                    box-sizing:border-box;
                    font-size:${useTwoColumns ? "15px" : "21px"};
                    font-weight:600;
                    font-variant-numeric:tabular-nums;
                    white-space:nowrap;
                    min-width:0;
                  ">

                    <span style="
                      display:inline-block;
                      flex:1;
                      min-width:0;
                      text-align:right;
                      font-family:'Soloburn', sans-serif;
                      font-weight:500;
                    ">
                      ${escapeHtml(p.a)}
                    </span>

                    <span style="
                      display:inline-block;
                      width:${useTwoColumns ? "18px" : "42px"};
                      flex-shrink:0;
                      text-align:center;
                      font-weight:400;
                    ">×</span>

                    <span style="
                      display:inline-block;
                      flex:1;
                      min-width:0;
                      text-align:right;
                      font-family:'Soloburn', sans-serif;
                      font-weight:500;
                    ">
                      ${escapeHtml(p.b)}
                    </span>

                    <span style="
                      display:inline-block;
                      width:${useTwoColumns ? "18px" : "42px"};
                      flex-shrink:0;
                      text-align:center;
                      font-weight:400;
                    ">＝</span>

                    <span style="
                      display:inline-block;
                      width:${useTwoColumns ? "35px" : "150px"};
                      flex-shrink:0;
                      height:28px;
                    "></span>

                  </div>
                </div>
              `).join("")}

            </div>
          `).join("")}

        </div>

      </section>
    `;
  }

});
