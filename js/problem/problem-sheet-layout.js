(() => {
  "use strict";

  // ========================================
  // 基本設定
  // ========================================

  const output = document.getElementById("problemSheetOutput");

  if (!output) {
    console.error("problemSheetOutput が見つかりません。");
    return;
  }

  console.log("★ problem-sheet-layout.js 実行開始 ★");

  alert("problem-sheet-layout.js が読み込まれました");

  const paperDimensions = {
    A4: [210, 297],
    B5: [182, 257],
    A3: [297, 420],
    B4: [257, 364]
  };

  const PAGE_GAP = 12;
  const ITEM_GAP = 4;
  const MIN_ITEM_WIDTH = 55;
  const MIN_RESIZE_WIDTH = 40;

  let sheetItems = [];
  let answerSheet = null;
  let pageRoot = null;

  // ========================================
  // 問題データの読み込み
  // ========================================

  const savedHTML = sessionStorage.getItem("generatedProblemSheets");

  console.log("保存データ:", savedHTML);
  console.log("保存データの文字数:", savedHTML ? savedHTML.length : 0);

  if (!savedHTML) {
    const message = document.createElement("p");
    message.className = "problem-sheet-message";
    message.textContent =
      "問題用紙がありません。設定画面に戻って問題を生成してください。";

    output.replaceChildren(message);
    return;
  }

  output.innerHTML = savedHTML;

  // ========================================
  // みとり算の段組みを復元
  // ========================================

  function preserveMitoriRows() {
    const lists = output.querySelectorAll(".problem-generated-list");

    lists.forEach(list => {
      if (list.querySelector(":scope > .mitori-print-row")) {
        return;
      }

      const items = Array.from(list.children).filter(item =>
        item.classList.contains("problem-generated-item")
      );

      if (!items.length) return;

      const rows = [];
      let currentRow = null;

      items.forEach(item => {
        if (
          !currentRow ||
          item.classList.contains("mitori-row-left")
        ) {
          currentRow = document.createElement("div");
          currentRow.className = "mitori-print-row";
          rows.push(currentRow);
        }

        currentRow.appendChild(item);

        if (item.classList.contains("mitori-row-right")) {
          currentRow = null;
        }
      });

      if (rows.length) {
        list.classList.add("mitori-print-list");
        list.replaceChildren(...rows);
      }
    });
  }

  preserveMitoriRows();

  // ========================================
  // 問題用紙を取得
  // ========================================

  function getSheetType(element) {
    if (element.classList.contains("kake-print-sheet")) {
      return "かけ算";
    }

    if (element.classList.contains("wari-print-sheet")) {
      return "わり算";
    }

    return "みとり算";
  }

  function collectSheets() {
    const mitoriContainer =
      output.querySelector("#problemGeneratedSheets");

    const kakeSheets = Array.from(
      output.querySelectorAll(
        ":scope > .kake-print-sheet:not(.wari-print-sheet)"
      )
    );

    const wariSheets = Array.from(
      output.querySelectorAll(":scope > .wari-print-sheet")
    );

    const mitoriSheets = mitoriContainer
      ? Array.from(mitoriContainer.children).filter(sheet =>
          sheet.id === "problemGeneratedSheet"
        )
      : [];

    answerSheet = output.querySelector(
      ":scope > .combined-answer-sheet"
    );

    sheetItems = [
      ...kakeSheets,
      ...wariSheets,
      ...mitoriSheets
    ].map((element, index) => ({
      id: `sheet-${index + 1}`,
      element,
      type: getSheetType(element)
    }));

    if (mitoriContainer) {
      mitoriContainer.style.display = "none";
    }

    if (answerSheet) {
      answerSheet.remove();
    }
  }

  collectSheets();

  // ========================================
  // 用紙サイズ
  // ========================================

  function getPageDimensions() {
    const size =
      document.getElementById("paperSize")?.value || "A4";

    const orientation =
      document.getElementById("paperOrientation")?.value || "portrait";

    const [width, height] =
      paperDimensions[size] || paperDimensions.A4;

    return orientation === "landscape"
      ? { width: height, height: width }
      : { width, height };
  }

  function mmToPx(mm) {
    return mm * 96 / 25.4;
  }

  function pxToMm(px) {
    return px * 25.4 / 96;
  }

  // ========================================
  // 印刷・画面表示用CSS
  // ========================================

  const layoutStyle = document.createElement("style");
  layoutStyle.id = "problemSheetLayoutRuntime";

  layoutStyle.textContent = `
    #problemSheetOutput {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
      width: 100%;
      max-width: none;
      box-sizing: border-box;
    }

    #layoutPages {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
      width: 100%;
    }

    .layout-page {
      position: relative;
      flex: none;
      box-sizing: border-box;
      background: #fff;
      overflow: hidden;
      box-shadow: 0 2px 14px rgba(0,0,0,.16);
      outline: 1px solid #d4dce4;
    }

    .layout-item {
      position: absolute;
      box-sizing: border-box;
      background: #fff;
      border: 1px dashed transparent;
    }

    .layout-item:hover {
      border-color: #1683e6;
    }

    .layout-item.is-moving {
      z-index: 40;
      border: 1px solid #1683e6;
      box-shadow: 0 3px 12px rgba(22,131,230,.2);
    }

    .layout-item-handle {
      position: absolute;
      z-index: 30;
      top: 0;
      left: 0;
      transform: translateY(-100%);
      padding: 3px 8px;
      border: 0;
      border-radius: 4px 4px 0 0;
      background: #1683e6;
      color: #fff;
      font: 11px/1.6 sans-serif;
      cursor: grab;
      user-select: none;
      touch-action: none;
    }

    .layout-item-handle:active {
      cursor: grabbing;
    }

    .layout-item-content {
      width: 100%;
      box-sizing: border-box;
    }

    .layout-item-content > .kake-print-sheet,
    .layout-item-content > .wari-print-sheet,
    .layout-item-content > #problemGeneratedSheet {
      display: block !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      height: auto !important;
      min-height: 0 !important;
      margin: 0 !important;
      box-sizing: border-box !important;
      zoom: 1 !important;
      break-after: auto !important;
      page-break-after: auto !important;
    }

    .layout-item-content > .kake-print-sheet,
    .layout-item-content > .wari-print-sheet {
      padding: 7mm !important;
    }

    .layout-item-content > #problemGeneratedSheet {
      padding: 4mm !important;
    }

    .layout-item-content .problem-generated-list.mitori-print-list {
      display: flex !important;
      flex-direction: column !important;
      flex-wrap: nowrap !important;
      row-gap: 2mm !important;
      width: 100% !important;
    }

    .layout-item-content .mitori-print-row {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      width: 100% !important;
      gap: 0 !important;
      align-items: stretch !important;
    }

    .layout-item-content .mitori-print-row > .problem-generated-item {
      flex: 1 1 0 !important;
      width: 0 !important;
      max-width: none !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }

    .layout-resize-handle {
      position: absolute;
      z-index: 35;
      right: -1px;
      bottom: -1px;
      width: 17px;
      height: 17px;
      padding: 0;
      border: 1px solid #fff;
      border-radius: 3px;
      background: #1683e6;
      cursor: nwse-resize;
      touch-action: none;
    }

    .layout-resize-handle::after {
      content: "";
      display: block;
      width: 7px;
      height: 7px;
      margin: auto;
      border-right: 2px solid #fff;
      border-bottom: 2px solid #fff;
    }

    .layout-status {
      max-width: 1100px;
      margin: 0 auto 12px;
      color: #526b80;
      font-size: 14px;
    }

    @media print {
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
      }

      .problem-sheet-toolbar,
      #printEditor,
      .layout-item-handle,
      .layout-resize-handle,
      .layout-status {
        display: none !important;
      }

      #problemSheetOutput,
      #layoutPages {
        display: block !important;
        width: auto !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      .layout-page {
        width: var(--page-width) !important;
        height: var(--page-height) !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
        box-shadow: none !important;
        outline: none !important;
        break-after: page !important;
        page-break-after: always !important;
      }

      .layout-page:last-child {
        break-after: auto !important;
        page-break-after: auto !important;
      }

      .layout-item {
        border: 0 !important;
        box-shadow: none !important;
      }

      .layout-page.show-page-number::after {
        content: counter(page);
        position: absolute;
        right: 0;
        bottom: 2mm;
        left: 0;
        color: #333;
        font: 9pt/1 sans-serif;
        text-align: center;
      }

      .combined-answer-sheet {
        break-before: page !important;
        page-break-before: always !important;
      }
    }
  `;

  document.head.appendChild(layoutStyle);

  // ========================================
  // 測定用エリア
  // ========================================

  const measureBox = document.createElement("div");
  measureBox.className = "layout-measure-box";
  measureBox.style.cssText = `
    position: fixed;
    left: -100000px;
    top: 0;
    visibility: hidden;
    display: block;
    overflow: visible;
    z-index: -1;
  `;
  document.body.appendChild(measureBox);

  function measureSheet(element, widthMm) {
    const clone = element.cloneNode(true);

    clone.style.setProperty("display", "block", "important");
    clone.style.setProperty("position", "static", "important");
    clone.style.setProperty("width", `${widthMm}mm`, "important");
    clone.style.setProperty("max-width", "none", "important");
    clone.style.setProperty("min-width", "0", "important");
    clone.style.setProperty("height", "auto", "important");
    clone.style.setProperty("min-height", "0", "important");
    clone.style.setProperty("margin", "0", "important");
    clone.style.setProperty("box-sizing", "border-box", "important");
    clone.style.setProperty("zoom", "1", "important");

    clone.style.setProperty(
      "padding",
      element.id === "problemGeneratedSheet" ? "4mm" : "7mm",
      "important"
    );

    measureBox.appendChild(clone);

    const height = pxToMm(
      clone.getBoundingClientRect().height
    );

    let widthOkay =
      clone.scrollWidth <= clone.clientWidth + 2;

    clone.querySelectorAll("*").forEach(child => {
      if (child.scrollWidth > child.clientWidth + 3) {
        widthOkay = false;
      }
    });

    clone.remove();

    return { height, widthOkay };
  }

  // ========================================
  // 自動配置する列数を決定
  // ========================================

  function chooseColumnCount(pageWidth) {
    const maxColumns = Math.max(
      1,
      Math.floor(
        (pageWidth + ITEM_GAP) /
        (MIN_ITEM_WIDTH + ITEM_GAP)
      )
    );

    for (let columns = maxColumns; columns >= 1; columns--) {
      const itemWidth =
        (pageWidth - ITEM_GAP * (columns - 1)) / columns;

      const allFit = sheetItems.every(item => {
        return measureSheet(item.element, itemWidth).widthOkay;
      });

      if (allFit) return columns;
    }

    return 1;
  }

  // ========================================
  // ページ作成
  // ========================================

  function createPage(dimensions, pageNumber) {
    const page = document.createElement("section");

    page.className = "layout-page";
    page.style.width = `${dimensions.width}mm`;
    page.style.height = `${dimensions.height}mm`;
    page.style.setProperty("--page-width", `${dimensions.width}mm`);
    page.style.setProperty("--page-height", `${dimensions.height}mm`);

    if (
      (document.getElementById("pageNumber")?.value || "show") === "show"
    ) {
      page.classList.add("show-page-number");
    }

    page.dataset.page = String(pageNumber);

    return page;
  }

  // ========================================
  // 問題用紙の空白だけを縮める
  // ========================================

  const blankSpacingMap = new WeakMap();
  const blankSizeMap = new WeakMap();

  function captureBlankSpacing(content) {
    const elements = [
      content,
      ...content.querySelectorAll("*")
    ];

    elements.forEach(element => {
      const style = getComputedStyle(element);

      const properties = [
        "columnGap",
        "rowGap",
        "marginLeft",
        "marginRight",
        "marginTop",
        "marginBottom",
        "paddingLeft",
        "paddingRight",
        "paddingTop",
        "paddingBottom"
      ];

      const values = {};

      properties.forEach(property => {
        const value = parseFloat(style[property]);
        values[property] = Number.isFinite(value) ? value : null;
      });

      blankSpacingMap.set(element, values);

      // 最初の寸法を保存する
      const sizes = {
        gridTemplateColumns: style.gridTemplateColumns,
        minHeight: parseFloat(style.minHeight),
        width: parseFloat(style.width),
        height: parseFloat(style.height),

        // 空欄・演算記号などの元のインライン寸法
        inlineWidth: parseFloat(element.style.width),
        inlineHeight: parseFloat(element.style.height)
      };

      blankSizeMap.set(element, sizes);
    });
  }

  function applyBlankSpacingRatio(card, ratioX, ratioY) {
    const content = card.querySelector(".layout-item-content");
    if (!content) return;

    const elements = [
      content,
      ...content.querySelectorAll("*")
    ];

    elements.forEach(element => {
      const base = blankSpacingMap.get(element);
      const sizes = blankSizeMap.get(element);

      if (base) {
        const horizontal = [
          "columnGap",
          "marginLeft",
          "marginRight",
          "paddingLeft",
          "paddingRight"
        ];

        const vertical = [
          "rowGap",
          "marginTop",
          "marginBottom",
          "paddingTop",
          "paddingBottom"
        ];

        horizontal.forEach(property => {
          if (base[property] === null) return;

          element.style.setProperty(
            property.replace(/[A-Z]/g, m => "-" + m.toLowerCase()),
            `${base[property] * ratioX}px`,
            "important"
          );
        });

        vertical.forEach(property => {
          if (base[property] === null) return;

          element.style.setProperty(
            property.replace(/[A-Z]/g, m => "-" + m.toLowerCase()),
            `${base[property] * ratioY}px`,
            "important"
          );
        });
      }

      if (!sizes) return;

      // 問題番号の列幅を横方向の倍率で変更
      if (
        element.matches('[data-answer-key="true"]') &&
        sizes.gridTemplateColumns
      ) {
        const firstColumn = parseFloat(
          sizes.gridTemplateColumns
        );

        if (Number.isFinite(firstColumn)) {
          element.style.setProperty(
            "grid-template-columns",
            `${firstColumn * ratioX}px minmax(0, 1fr)`,
            "important"
          );
        }
      }

      // 問題番号を含む各行の高さを縦方向の倍率で変更
      if (
        element.matches('[data-answer-key="true"]') &&
        Number.isFinite(sizes.minHeight) &&
        sizes.minHeight > 0
      ) {
        element.style.setProperty(
          "min-height",
          `${sizes.minHeight * ratioY}px`,
          "important"
        );
      }

      // 固定幅・固定高さを持つ空欄や演算記号の寸法を変更
      if (element.tagName === "SPAN") {
        const originalWidth = sizes.inlineWidth;
        const originalHeight = sizes.inlineHeight;

        if (
          Number.isFinite(originalWidth) &&
          originalWidth > 0
        ) {
          element.style.setProperty(
            "width",
            `${originalWidth * ratioX}px`,
            "important"
          );
        }

        if (
          Number.isFinite(originalHeight) &&
          originalHeight > 0
        ) {
          element.style.setProperty(
            "height",
            `${originalHeight * ratioY}px`,
            "important"
          );
        }
      }
    });
  }


  // ========================================
  // 用紙のサイズと位置を設定
  // ========================================

  function setCardGeometry(card, x, y, width, height) {
    card.style.left = `${x}mm`;
    card.style.top = `${y}mm`;
    card.style.width = `${width}mm`;
    card.style.height = `${height}mm`;

    card.dataset.x = String(x);
    card.dataset.y = String(y);
    card.dataset.width = String(width);
    card.dataset.height = String(height);

    const content = card.querySelector(".layout-item-content");

    if (content) {
      const baseWidth = Number(card.dataset.baseWidth);
      const baseHeight = Number(card.dataset.baseHeight);

      const ratioX = width / baseWidth;
      const ratioY = height / baseHeight;

      content.style.width = `${width}mm`;
      content.style.height = `${height}mm`;
      content.style.transform = "none";

      applyBlankSpacingRatio(card, ratioX, ratioY);
    }
  }

  function createCard(item, x, y, width, height) {
    const card = document.createElement("div");
    card.className = "layout-item";
    card.dataset.sheetId = item.id;

    // 元の問題用紙サイズを保存
    card.dataset.baseWidth = String(width);
    card.dataset.baseHeight = String(height);

    const moveLabel = document.createElement("div");
    moveLabel.className = "layout-item-move-label";
    moveLabel.textContent = "↕ ドラッグして移動";

    const content = document.createElement("div");
    content.className = "layout-item-content";
    content.appendChild(item.element);

    // 横方向のつまみ
    const resizeX = document.createElement("button");
    resizeX.type = "button";
    resizeX.className = "layout-resize-handle resize-x";
    resizeX.dataset.axis = "x";
    resizeX.title = "横幅を変更";

    // 縦方向のつまみ
    const resizeY = document.createElement("button");
    resizeY.type = "button";
    resizeY.className = "layout-resize-handle resize-y";
    resizeY.dataset.axis = "y";
    resizeY.title = "高さを変更";

    // 右下の縦横同時変更つまみ
    const resizeXY = document.createElement("button");
    resizeXY.type = "button";
    resizeXY.className = "layout-resize-handle resize-xy";
    resizeXY.dataset.axis = "xy";
    resizeXY.title = "縦横を同時に変更";

    card.append(
      moveLabel,
      content,
      resizeX,
      resizeY,
      resizeXY
    );

    setCardGeometry(card, x, y, width, height);

    enableMove(card, card);

    enableResize(card, resizeX);
    enableResize(card, resizeY);
    enableResize(card, resizeXY);

    return card;
  }

  // ========================================
  // 重なり判定
  // ========================================

  function overlaps(a, b) {
    const ax = Number(a.dataset.x);
    const ay = Number(a.dataset.y);
    const aw = Number(a.dataset.width);
    const ah = Number(a.dataset.height);

    const bx = Number(b.dataset.x);
    const by = Number(b.dataset.y);
    const bw = Number(b.dataset.width);
    const bh = Number(b.dataset.height);

    return !(
      ax + aw <= bx ||
      bx + bw <= ax ||
      ay + ah <= by ||
      by + bh <= ay
    );
  }

  function hasCollision(card, page) {
    return Array.from(page.querySelectorAll(".layout-item"))
      .some(other => other !== card && overlaps(card, other));
  }


  // ========================================
  // ドラッグ移動
  // ========================================

  function enableMove(card, handle) {
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      if (event.target.closest(".layout-resize-handle")) return;

      event.preventDefault();

      const originalPage = card.parentElement;

      const original = {
        x: Number(card.dataset.x),
        y: Number(card.dataset.y),
        width: Number(card.dataset.width),
        height: Number(card.dataset.height)
      };

      const startX = event.clientX;
      const startY = event.clientY;

      const dimensions = getPageDimensions();
      const originalRect = originalPage.getBoundingClientRect();
      const scale = originalRect.width / dimensions.width;

      if (!scale) return;

      const grabX = (startX - originalRect.left) / scale - original.x;
      const grabY = (startY - originalRect.top) / scale - original.y;

      let lastValid = {
        page: originalPage,
        x: original.x,
        y: original.y
      };

      card.classList.add("is-moving");

      function move(moveEvent) {
        const pages = Array.from(
          pageRoot.querySelectorAll(".layout-page")
        );

        const targetPage = pages.find(page => {
          const rect = page.getBoundingClientRect();

          return (
            moveEvent.clientX >= rect.left &&
            moveEvent.clientX <= rect.right &&
            moveEvent.clientY >= rect.top &&
            moveEvent.clientY <= rect.bottom
          );
        });

        if (!targetPage) return;

        const rect = targetPage.getBoundingClientRect();
        const targetScale = rect.width / dimensions.width;

        if (!targetScale) return;

        const newX = Math.max(
          0,
          Math.min(
            dimensions.width - original.width,
            (moveEvent.clientX - rect.left) / targetScale - grabX
          )
        );

        const newY = Math.max(
          0,
          Math.min(
            dimensions.height - PAGE_GAP - original.height,
            (moveEvent.clientY - rect.top) / targetScale - grabY
          )
        );

        // 移動先のページへ仮配置
        if (card.parentElement !== targetPage) {
          targetPage.appendChild(card);
        }

        setCardGeometry(
          card,
          newX,
          newY,
          original.width,
          original.height
        );

        // 重なり判定
        const collision = hasCollision(card, targetPage);

        if (collision) {
          lastValid.page.appendChild(card);

          setCardGeometry(
            card,
            lastValid.x,
            lastValid.y,
            original.width,
            original.height
          );

          return;
        }

        lastValid = {
          page: targetPage,
          x: newX,
          y: newY
        };
      }

      function finish() {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", finish);
        document.removeEventListener("pointercancel", cancel);

        card.classList.remove("is-moving");
      }

      function cancel() {
        originalPage.appendChild(card);

        setCardGeometry(
          card,
          original.x,
          original.y,
          original.width,
          original.height
        );

        finish();
      }

      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", finish);
      document.addEventListener("pointercancel", cancel);
    });
  }

  // ========================================
  // 幅のサイズ変更
  // ========================================

  function enableResize(card, handle) {
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();

      const axis = handle.dataset.axis;

      const startX = event.clientX;
      const startY = event.clientY;

      const original = {
        x: Number(card.dataset.x),
        y: Number(card.dataset.y),
        width: Number(card.dataset.width),
        height: Number(card.dataset.height)
      };

      const page = card.parentElement;
      const dimensions = getPageDimensions();

      const pageRect = page.getBoundingClientRect();
      const scale = pageRect.width / dimensions.width;

      if (!scale) return;

      const pageWidth = dimensions.width;
      const pageHeight = dimensions.height - PAGE_GAP;

      let lastValid = { ...original };

      handle.setPointerCapture(event.pointerId);
      card.classList.add("is-moving");

      function resize(moveEvent) {
        const changeX = (moveEvent.clientX - startX) / scale;
        const changeY = (moveEvent.clientY - startY) / scale;

        let newWidth = original.width;
        let newHeight = original.height;

        if (axis === "x" || axis === "xy") {
          newWidth = Math.max(
            Number(card.dataset.baseWidth) * 0.25,
            Math.min(
              pageWidth - original.x,
              original.width + changeX
            )
          );
        }

        if (axis === "y" || axis === "xy") {
          newHeight = Math.max(
            Number(card.dataset.baseHeight) * 0.25,
            Math.min(
              pageHeight - original.y,
              original.height + changeY
            )
          );
        }

        const next = {
          x: original.x,
          y: original.y,
          width: newWidth,
          height: newHeight
        };

        setCardGeometry(
          card,
          next.x,
          next.y,
          next.width,
          next.height
        );

        if (hasCollision(card, page)) {
          setCardGeometry(
            card,
            lastValid.x,
            lastValid.y,
            lastValid.width,
            lastValid.height
          );
          return;
        }

        lastValid = { ...next };
      }

      function finish() {
        handle.removeEventListener("pointermove", resize);
        handle.removeEventListener("pointerup", finish);
        handle.removeEventListener("pointercancel", cancel);

        card.classList.remove("is-moving");
      }

      function cancel() {
        setCardGeometry(
          card,
          original.x,
          original.y,
          original.width,
          original.height
        );

        finish();
      }

      handle.addEventListener("pointermove", resize);
      handle.addEventListener("pointerup", finish);
      handle.addEventListener("pointercancel", cancel);
    });
  }

  // ========================================
  // 自動配置
  // ========================================


    function renderLayout() {
    const dimensions = getPageDimensions();
    const usableHeight = dimensions.height - PAGE_GAP;

    if (pageRoot) {
        pageRoot.remove();
    }

    pageRoot = document.createElement("div");
    pageRoot.id = "layoutPages";

    // 操作ガイドを作成
    const oldGuide = output.querySelector(".layout-instruction-guide");
    if (oldGuide) oldGuide.remove();

    const guide = document.createElement("div");
    guide.className = "layout-instruction-guide";

    const guideTitle = document.createElement("strong");
    guideTitle.textContent = "問題用紙の配置を自由に調整できます";

    const guideMove = document.createElement("p");
    guideMove.textContent =
      "① 移動：問題用紙をつかんでドラッグします。";

    const guideResize = document.createElement("p");
    guideResize.textContent =
      "② サイズ変更：右端で横、下端で縦、右下で縦横を同時に調整できます。";

    const guidePage = document.createElement("p");
    guidePage.textContent =
      "③ ページ移動：別のページの空いている場所へドラッグします。";

    guide.append(
      guideTitle,
      guideMove,
      guideResize,
      guidePage
    );

    const oldStatus = output.querySelector(".layout-status");
    if (oldStatus) oldStatus.remove();

    if (!sheetItems.length) {

        const diagnostic = document.createElement("div");

        diagnostic.style.cssText =
            "margin:20px;padding:20px;border:2px solid #d97706;" +
            "background:#fff7ed;color:#333;font-size:16px;line-height:2;";

        const kakeCount = output.querySelectorAll(
            ".kake-print-sheet:not(.wari-print-sheet)"
        ).length;

        const wariCount = output.querySelectorAll(
            ".wari-print-sheet"
        ).length;

        const mitoriContainer = output.querySelector(
            "#problemGeneratedSheets"
        );

        const mitoriCount = mitoriContainer
            ? Array.from(mitoriContainer.children).filter(
                item => item.id === "problemGeneratedSheet"
            ).length
            : 0;

        diagnostic.textContent =
            "問題用紙の読み込み診断：" +
            " かけ算 " + kakeCount + "枚 /" +
            " わり算 " + wariCount + "枚 /" +
            " 見取算 " + mitoriCount + "枚 /" +
            " 保存データ " + savedHTML.length + "文字";

        output.replaceChildren(diagnostic);

        return;
    }

    const columns = chooseColumnCount(dimensions.width);

    const itemWidth =
        (dimensions.width - ITEM_GAP * (columns - 1)) / columns;

    const measured = sheetItems.map(item => ({
        item,
        height: measureSheet(item.element, itemWidth).height
    }));

    let pageNumber = 1;
    let page = createPage(dimensions, pageNumber);
    let y = 0;
    let hasOversizeSheet = false;

    function finishPage() {
        if (page.querySelector(".layout-item")) {
        pageRoot.appendChild(page);
        pageNumber++;
        }
    }

    // 列数ごとに行を作り、行単位でページ分割する
    for (let i = 0; i < measured.length; i += columns) {
        const row = measured.slice(i, i + columns);

        const rowHeight = Math.max(
        ...row.map(entry => entry.height)
        );

        // 1行がページに収まらない場合は次ページへ
        if (
        y + rowHeight > usableHeight &&
        page.querySelector(".layout-item")
        ) {
        finishPage();
        page = createPage(dimensions, pageNumber);
        y = 0;
        }

        // ページの高さを超える用紙があるか確認
        if (rowHeight > usableHeight) {
        hasOversizeSheet = true;
        }

        row.forEach((entry, index) => {
        const x = index * (itemWidth + ITEM_GAP);

        const card = createCard(
            entry.item,
            x,
            y,
            itemWidth,
            entry.height
        );

        page.appendChild(card);
        });

        y += rowHeight + ITEM_GAP;
    }

    finishPage();

    // ガイドを追加
    output.appendChild(guide);

    // ページに収まらない用紙がある場合は警告
    if (hasOversizeSheet) {
        const status = document.createElement("p");
        status.className = "layout-status";
        status.textContent =
            "注意：ページの高さを超える問題用紙があります。幅を広げるか、用紙サイズを変更してください。";

        output.appendChild(status);
    }

    // 問題用紙を追加
    output.appendChild(pageRoot);

    // ページを画面に配置してから、各カードの元の寸法を記録
    pageRoot.querySelectorAll(".layout-item-content").forEach(content => {
      captureBlankSpacing(content);
    });

    // 解答用紙を追加
    if (answerSheet) {
        output.appendChild(answerSheet);
    }

  } // renderLayout() 終了

  // ========================================
  // 印刷設定
  // ========================================

  const printStyle = document.createElement("style");
  printStyle.id = "printEditorDynamicStyles";
  document.head.appendChild(printStyle);

  function applyPrintSettings() {
    const size =
      document.getElementById("paperSize")?.value || "A4";

    const orientation =
      document.getElementById("paperOrientation")?.value || "portrait";

    const pageNumber =
      document.getElementById("pageNumber")?.value || "show";

    printStyle.textContent = `
      @page {
        size: ${size} ${orientation};
        margin: 0;
      }

      @media print {
        .layout-page {
          --page-number-visible: ${pageNumber === "show" ? "1" : "0"};
        }
      }
    `;

    renderLayout();
  }

  document
    .querySelectorAll("#printEditor select, #printEditor input")
    .forEach(control => {
      control.addEventListener("change", applyPrintSettings);
    });

  // ========================================
  // ボタン
  // ========================================

  document
    .getElementById("backToSettings")
    ?.addEventListener("click", () => {
      if (history.length > 1) {
        history.back();
      } else {
        window.location.href = "index.html";
      }
    });

  document
    .getElementById("printProblemSheets")
    ?.addEventListener("click", () => {
      window.print();
    });

  // ========================================
  // 初期配置
  // ========================================

  applyPrintSettings();

})();