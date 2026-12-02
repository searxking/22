(() => {
  "use strict";

  const STORAGE_HISTORY_KEY = "searx_calc_history_v1";
  const MAX_HISTORY = 30;

  let currentTab = "calculator";
  let expression = "0";
  let justEvaluated = false;
  let angleMode = "DEG"; // DEG | RAD
  let calcHistory = loadHistory();

  // ---- Safe Mathematical Expression Evaluator (No eval / Function) ----
  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    const s = expr.replace(/\s+/g, "");
    while (i < s.length) {
      const ch = s[i];
      if ((ch >= "0" && ch <= "9") || ch === ".") {
        let num = "";
        let dotCount = 0;
        while (i < s.length && ((s[i] >= "0" && s[i] <= "9") || s[i] === ".")) {
          if (s[i] === ".") dotCount++;
          if (dotCount > 1) throw new Error("Invalid number");
          num += s[i++];
        }
        tokens.push({ type: "num", value: parseFloat(num) });
        continue;
      }
      if (ch >= "a" && ch <= "z") {
        let id = "";
        while (i < s.length && s[i] >= "a" && s[i] <= "z") {
          id += s[i++];
        }
        if (id === "pi") {
          tokens.push({ type: "num", value: Math.PI });
        } else if (id === "e") {
          tokens.push({ type: "num", value: Math.E });
        } else {
          tokens.push({ type: "fn", value: id });
        }
        continue;
      }
      if ("+-*/%^()".includes(ch)) {
        tokens.push({ type: "op", value: ch });
        i++;
        continue;
      }
      throw new Error("Unexpected character");
    }
    return tokens;
  }

  function evaluateTokens(tokens) {
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpression() {
      let left = parseTerm();
      while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/" || peek().value === "%")) {
        const op = consume().value;
        const right = parsePower();
        if (op === "*") left *= right;
        else if (op === "/") {
          if (right === 0) throw new Error("Division by zero");
          left /= right;
        } else {
          left = (left / 100) * right;
        }
      }
      return left;
    }

    function parsePower() {
      let base = parseUnary();
      if (peek() && peek().type === "op" && peek().value === "^") {
        consume();
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const val = parseUnary();
        return op === "-" ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error("Incomplete expression");
      if (tok.type === "num") {
        consume();
        let val = tok.value;
        if (peek() && peek().type === "op" && peek().value === "%") {
          consume();
          val = val / 100;
        }
        return val;
      }
      if (tok.type === "fn") {
        const fn = consume().value;
        if (!peek() || peek().value !== "(") throw new Error("Expected (");
        consume();
        const arg = parseExpression();
        if (!peek() || peek().value !== ")") throw new Error("Expected )");
        consume();
        const toRad = (v) => (angleMode === "DEG" ? (v * Math.PI) / 180 : v);
        switch (fn) {
          case "sin": return Math.sin(toRad(arg));
          case "cos": return Math.cos(toRad(arg));
          case "tan": return Math.tan(toRad(arg));
          case "sqrt":
            if (arg < 0) throw new Error("Invalid input");
            return Math.sqrt(arg);
          case "log":
            if (arg <= 0) throw new Error("Invalid input");
            return Math.log10(arg);
          case "ln":
            if (arg <= 0) throw new Error("Invalid input");
            return Math.log(arg);
          default:
            throw new Error("Unknown function");
        }
      }
      if (tok.type === "op" && tok.value === "(") {
        consume();
        const val = parseExpression();
        if (peek() && peek().value === ")") consume();
        if (peek() && peek().type === "op" && peek().value === "%") {
          consume();
          return val / 100;
        }
        return val;
      }
      throw new Error("Syntax error");
    }

    const result = parseExpression();
    if (pos < tokens.length) throw new Error("Unexpected token");
    return result;
  }

  function safeEvaluate(expr) {
    // Auto-close unmatched open parentheses for live preview
    const openCount = (expr.match(/\(/g) || []).length;
    const closeCount = (expr.match(/\)/g) || []).length;
    const balanced = openCount > closeCount ? expr + ")".repeat(openCount - closeCount) : expr;
    // Implicit multiplication: 2(3) or 2pi or )2
    const normalized = balanced
      .replace(/(\d)(pi|e|sin|cos|tan|sqrt|log|ln|\()/g, "$1*$2")
      .replace(/(\))(\d|pi|e|sin|cos|tan|sqrt|log|ln|\()/g, "$1*$2");
    const tokens = tokenize(normalized);
    const val = evaluateTokens(tokens);
    if (!Number.isFinite(val)) throw new Error("Math error");
    return Number(val.toPrecision(12));
  }

  function formatNumber(n) {
    if (!Number.isFinite(n)) return "Error";
    if (Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-8)) {
      return n.toExponential(6).replace(/\.?0+e/, "e");
    }
    return String(Number(n.toPrecision(12)));
  }

  // ---- Calculator UI ----
  const exprEl = document.getElementById("calc-expression");
  const previewEl = document.getElementById("calc-preview");
  const sciPanel = document.getElementById("sci-panel");
  const btnSciToggle = document.getElementById("btn-sci-toggle");
  const btnAngle = document.getElementById("btn-angle-mode");
  const historyModal = document.getElementById("history-modal");
  const historyListEl = document.getElementById("history-list");
  const historyBadge = document.getElementById("history-badge");

  function renderCalc() {
    exprEl.textContent = expression
      .replace(/\*/g, "×")
      .replace(/\//g, "÷")
      .replace(/pi/g, "π")
      .replace(/sqrt\(/g, "√(");
    exprEl.parentElement.scrollLeft = exprEl.parentElement.scrollWidth;
    try {
      const val = safeEvaluate(expression);
      const formatted = formatNumber(val);
      previewEl.textContent = formatted === exprEl.textContent ? "" : `= ${formatted}`;
    } catch {
      previewEl.textContent = "";
    }
    renderHistoryBadge();
  }

  function appendValue(val, isOperator = false) {
    if (justEvaluated && !isOperator) {
      expression = val;
      justEvaluated = false;
      renderCalc();
      return;
    }
    justEvaluated = false;
    if (expression === "0" && !isOperator && val !== ".") {
      expression = val;
    } else if (isOperator) {
      const last = expression.slice(-1);
      if ("+-*/^".includes(last) && "+-*/^".includes(val)) {
        expression = expression.slice(0, -1) + val;
      } else {
        expression += val;
      }
    } else {
      expression += val;
    }
    renderCalc();
  }

  document.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      const val = btn.dataset.val || "";
      switch (action) {
        case "digit":
        case "fn":
        case "const":
          appendValue(val, false);
          break;
        case "op":
          appendValue(val, true);
          break;
        case "dot": {
          if (justEvaluated) {
            expression = "0.";
            justEvaluated = false;
          } else {
            const lastNum = expression.split(/[+\-*/^()%]/).pop() || "";
            if (!lastNum.includes(".")) {
              expression += lastNum === "" ? "0." : ".";
            }
          }
          renderCalc();
          break;
        }
        case "paren": {
          const open = (expression.match(/\(/g) || []).length;
          const close = (expression.match(/\)/g) || []).length;
          const last = expression.slice(-1);
          if (expression === "0") {
            expression = "(";
          } else if (open > close && /[\d)e]|pi/.test(last)) {
            expression += ")";
          } else {
            expression += "(";
          }
          justEvaluated = false;
          renderCalc();
          break;
        }
        case "negate": {
          if (expression.startsWith("-(") && expression.endsWith(")")) {
            expression = expression.slice(2, -1);
          } else if (expression !== "0") {
            expression = expression.startsWith("-") ? expression.slice(1) : `-${expression}`;
          }
          renderCalc();
          break;
        }
        case "clear":
          expression = "0";
          justEvaluated = false;
          renderCalc();
          break;
        case "backspace":
          justEvaluated = false;
          expression = expression.length <= 1 ? "0" : expression.slice(0, -1);
          renderCalc();
          break;
        case "equals":
          try {
            const res = safeEvaluate(expression);
            const formatted = formatNumber(res);
            if (formatted !== expression) {
              saveHistoryItem(exprEl.textContent, formatted);
            }
            expression = formatted;
            justEvaluated = true;
            renderCalc();
            previewEl.textContent = "";
          } catch {
            previewEl.textContent = "Invalid expression";
          }
          break;
      }
    });
  });

  btnSciToggle.addEventListener("click", () => {
    const isHidden = sciPanel.classList.toggle("hidden");
    btnSciToggle.classList.toggle("active", !isHidden);
    btnSciToggle.setAttribute("aria-expanded", String(!isHidden));
  });

  btnAngle.addEventListener("click", () => {
    angleMode = angleMode === "DEG" ? "RAD" : "DEG";
    btnAngle.textContent = angleMode;
    renderCalc();
  });

  document.getElementById("btn-copy-calc").addEventListener("click", () => {
    const text = previewEl.textContent.replace(/^=\s*/, "") || exprEl.textContent;
    copyText(text);
  });

  // ---- History ----
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistoryItem(exprText, resText) {
    calcHistory.unshift({ expr: exprText, res: resText });
    if (calcHistory.length > MAX_HISTORY) calcHistory.length = MAX_HISTORY;
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(calcHistory));
    } catch {
      // Ignore storage quota errors
    }
    renderHistoryBadge();
  }

  function renderHistoryBadge() {
    if (calcHistory.length > 0) {
      historyBadge.textContent = String(calcHistory.length);
      historyBadge.classList.remove("hidden");
    } else {
      historyBadge.classList.add("hidden");
    }
  }

  function renderHistoryList() {
    historyListEl.innerHTML = "";
    if (calcHistory.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-history";
      empty.textContent = "No calculations yet. Tap = to save results here.";
      historyListEl.appendChild(empty);
      return;
    }
    calcHistory.forEach((item) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "history-item";
      const eDiv = document.createElement("div");
      eDiv.className = "history-expr";
      eDiv.textContent = item.expr;
      const rDiv = document.createElement("div");
      rDiv.className = "history-res";
      rDiv.textContent = `= ${item.res}`;
      row.appendChild(eDiv);
      row.appendChild(rDiv);
      row.addEventListener("click", () => {
        expression = item.res;
        justEvaluated = true;
        closeHistoryModal();
        renderCalc();
      });
      historyListEl.appendChild(row);
    });
  }

  function openHistoryModal() {
    renderHistoryList();
    historyModal.classList.remove("hidden");
  }

  function closeHistoryModal() {
    historyModal.classList.add("hidden");
  }

  document.getElementById("btn-history-open").addEventListener("click", openHistoryModal);
  document.getElementById("btn-history-close").addEventListener("click", closeHistoryModal);
  document.getElementById("btn-history-clear").addEventListener("click", () => {
    calcHistory = [];
    try {
      localStorage.removeItem(STORAGE_HISTORY_KEY);
    } catch {}
    renderHistoryList();
    renderHistoryBadge();
  });
  historyModal.addEventListener("click", (e) => {
    if (e.target === historyModal) closeHistoryModal();
  });

  // ---- Unit Converter ----
  const CONVERTER_DATA = {
    length: {
      label: "Length",
      base: "m",
      units: {
        mm: { name: "Millimeter (mm)", factor: 0.001 },
        cm: { name: "Centimeter (cm)", factor: 0.01 },
        m: { name: "Meter (m)", factor: 1 },
        km: { name: "Kilometer (km)", factor: 1000 },
        in: { name: "Inch (in)", factor: 0.0254 },
        ft: { name: "Foot (ft)", factor: 0.3048 },
        yd: { name: "Yard (yd)", factor: 0.9144 },
        mi: { name: "Mile (mi)", factor: 1609.344 },
        nmi: { name: "Nautical Mile (nmi)", factor: 1852 }
      },
      defaults: ["m", "ft"]
    },
    weight: {
      label: "Weight",
      base: "kg",
      units: {
        mg: { name: "Milligram (mg)", factor: 1e-6 },
        g: { name: "Gram (g)", factor: 0.001 },
        kg: { name: "Kilogram (kg)", factor: 1 },
        t: { name: "Metric Ton (t)", factor: 1000 },
        oz: { name: "Ounce (oz)", factor: 0.028349523125 },
        lb: { name: "Pound (lb)", factor: 0.45359237 },
        st: { name: "Stone (st)", factor: 6.35029318 }
      },
      defaults: ["kg", "lb"]
    },
    temperature: {
      label: "Temp",
      special: true,
      units: {
        c: { name: "Celsius (°C)" },
        f: { name: "Fahrenheit (°F)" },
        k: { name: "Kelvin (K)" }
      },
      defaults: ["c", "f"]
    },
    area: {
      label: "Area",
      base: "sqm",
      units: {
        sqcm: { name: "Square cm (cm²)", factor: 0.0001 },
        sqm: { name: "Square Meter (m²)", factor: 1 },
        sqkm: { name: "Square km (km²)", factor: 1e6 },
        ha: { name: "Hectare (ha)", factor: 10000 },
        sqft: { name: "Square Foot (ft²)", factor: 0.09290304 },
        sqyd: { name: "Square Yard (yd²)", factor: 0.83612736 },
        acre: { name: "Acre (ac)", factor: 4046.8564224 },
        sqmi: { name: "Square Mile (mi²)", factor: 2589988.110336 }
      },
      defaults: ["sqm", "sqft"]
    },
    volume: {
      label: "Volume",
      base: "l",
      units: {
        ml: { name: "Milliliter (mL)", factor: 0.001 },
        l: { name: "Liter (L)", factor: 1 },
        m3: { name: "Cubic Meter (m³)", factor: 1000 },
        tsp: { name: "Teaspoon (US)", factor: 0.00492892159 },
        tbsp: { name: "Tablespoon (US)", factor: 0.01478676478 },
        floz: { name: "Fluid Ounce (US)", factor: 0.02957352956 },
        cup: { name: "Cup (US)", factor: 0.2365882365 },
        gal: { name: "Gallon (US)", factor: 3.785411784 }
      },
      defaults: ["l", "gal"]
    },
    speed: {
      label: "Speed",
      base: "mps",
      units: {
        mps: { name: "Meters/sec (m/s)", factor: 1 },
        kmh: { name: "Kilometers/hr (km/h)", factor: 1 / 3.6 },
        mph: { name: "Miles/hr (mph)", factor: 0.44704 },
        knot: { name: "Knot (kn)", factor: 0.514444444 },
        fps: { name: "Feet/sec (ft/s)", factor: 0.3048 }
      },
      defaults: ["kmh", "mph"]
    },
    data: {
      label: "Data",
      base: "mb",
      units: {
        b: { name: "Byte (B)", factor: 1 / (1024 * 1024) },
        kb: { name: "Kilobyte (KB)", factor: 1 / 1024 },
        mb: { name: "Megabyte (MB)", factor: 1 },
        gb: { name: "Gigabyte (GB)", factor: 1024 },
        tb: { name: "Terabyte (TB)", factor: 1024 * 1024 }
      },
      defaults: ["gb", "mb"]
    },
    time: {
      label: "Time",
      base: "s",
      units: {
        ms: { name: "Millisecond (ms)", factor: 0.001 },
        s: { name: "Second (s)", factor: 1 },
        min: { name: "Minute (min)", factor: 60 },
        hr: { name: "Hour (hr)", factor: 3600 },
        day: { name: "Day (d)", factor: 86400 },
        wk: { name: "Week (wk)", factor: 604800 },
        yr: { name: "Year (365d)", factor: 31536000 }
      },
      defaults: ["hr", "min"]
    }
  };

  let activeCategory = "length";
  const convCatsEl = document.getElementById("converter-categories");
  const convFromSelect = document.getElementById("conv-from-select");
  const convToSelect = document.getElementById("conv-to-select");
  const convFromInput = document.getElementById("conv-from-input");
  const convToInput = document.getElementById("conv-to-input");
  const convAllList = document.getElementById("conv-all-list");

  function convertTemp(val, from, to) {
    let celsius = val;
    if (from === "f") celsius = (val - 32) * (5 / 9);
    else if (from === "k") celsius = val - 273.15;
    if (to === "c") return celsius;
    if (to === "f") return celsius * (9 / 5) + 32;
    return celsius + 273.15;
  }

  function convertValue(val, from, to, categoryKey) {
    const cat = CONVERTER_DATA[categoryKey];
    if (cat.special) return convertTemp(val, from, to);
    const baseVal = val * cat.units[from].factor;
    return baseVal / cat.units[to].factor;
  }

  function initConverterCategories() {
    convCatsEl.innerHTML = "";
    Object.entries(CONVERTER_DATA).forEach(([key, cat]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-pill${key === activeCategory ? " active" : ""}`;
      btn.textContent = cat.label;
      btn.addEventListener("click", () => {
        activeCategory = key;
        initConverterCategories();
        populateUnitSelects();
        recalcConverter(true);
      });
      convCatsEl.appendChild(btn);
    });
  }

  function populateUnitSelects() {
    const cat = CONVERTER_DATA[activeCategory];
    convFromSelect.innerHTML = "";
    convToSelect.innerHTML = "";
    Object.entries(cat.units).forEach(([code, u]) => {
      const o1 = document.createElement("option");
      o1.value = code;
      o1.textContent = u.name;
      convFromSelect.appendChild(o1);

      const o2 = document.createElement("option");
      o2.value = code;
      o2.textContent = u.name;
      convToSelect.appendChild(o2);
    });
    convFromSelect.value = cat.defaults[0];
    convToSelect.value = cat.defaults[1];
  }

  function recalcConverter(fromLeft = true) {
    const sourceInput = fromLeft ? convFromInput : convToInput;
    const targetInput = fromLeft ? convToInput : convFromInput;
    const fromUnit = fromLeft ? convFromSelect.value : convToSelect.value;
    const toUnit = fromLeft ? convToSelect.value : convFromSelect.value;

    const num = parseFloat(sourceInput.value);
    if (Number.isNaN(num)) {
      targetInput.value = "";
      convAllList.innerHTML = "";
      return;
    }

    const res = convertValue(num, fromUnit, toUnit, activeCategory);
    targetInput.value = formatNumber(res);

    // Render all units grid relative to left input
    const leftVal = parseFloat(convFromInput.value);
    convAllList.innerHTML = "";
    if (!Number.isNaN(leftVal)) {
      const cat = CONVERTER_DATA[activeCategory];
      Object.entries(cat.units).forEach(([code, u]) => {
        const item = document.createElement("div");
        item.className = "unit-chip-item";
        const nameEl = document.createElement("span");
        nameEl.className = "unit-chip-name";
        nameEl.textContent = u.name;
        const valEl = document.createElement("span");
        valEl.className = "unit-chip-val";
        valEl.textContent = formatNumber(convertValue(leftVal, convFromSelect.value, code, activeCategory));
        item.appendChild(nameEl);
        item.appendChild(valEl);
        convAllList.appendChild(item);
      });
    }
  }

  convFromInput.addEventListener("input", () => recalcConverter(true));
  convToInput.addEventListener("input", () => recalcConverter(false));
  convFromSelect.addEventListener("change", () => recalcConverter(true));
  convToSelect.addEventListener("change", () => recalcConverter(true));

  document.getElementById("btn-swap-units").addEventListener("click", () => {
    const tmp = convFromSelect.value;
    convFromSelect.value = convToSelect.value;
    convToSelect.value = tmp;
    recalcConverter(true);
  });

  document.getElementById("btn-copy-conv").addEventListener("click", () => {
    if (convToInput.value) copyText(convToInput.value);
  });

  // ---- Utility Tools ----
  document.querySelectorAll("[data-util]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-util]").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".util-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`util-${btn.dataset.util}`).classList.add("active");
    });
  });

  // 1. Discount & Tax
  function updateDiscount() {
    const price = Math.max(0, parseFloat(document.getElementById("disc-price").value) || 0);
    const disc = Math.min(100, Math.max(0, parseFloat(document.getElementById("disc-percent").value) || 0));
    const tax = Math.max(0, parseFloat(document.getElementById("disc-tax").value) || 0);
    const saved = (price * disc) / 100;
    const afterDisc = price - saved;
    const taxAmt = (afterDisc * tax) / 100;
    const finalPrice = afterDisc + taxAmt;
    document.getElementById("disc-final").textContent = finalPrice.toFixed(2);
    document.getElementById("disc-saved").textContent = saved.toFixed(2);
    document.getElementById("disc-tax-amt").textContent = taxAmt.toFixed(2);
  }
  ["disc-price", "disc-percent", "disc-tax"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateDiscount);
  });

  // 2. Tip & Split
  let tipPeople = 2;
  function updateTip() {
    const bill = Math.max(0, parseFloat(document.getElementById("tip-bill").value) || 0);
    const pct = Math.max(0, parseFloat(document.getElementById("tip-percent").value) || 0);
    const tipAmt = (bill * pct) / 100;
    const grand = bill + tipAmt;
    const perPerson = grand / tipPeople;
    document.getElementById("tip-people-val").textContent = String(tipPeople);
    document.getElementById("tip-per-person").textContent = perPerson.toFixed(2);
    document.getElementById("tip-total-tip").textContent = tipAmt.toFixed(2);
    document.getElementById("tip-grand-total").textContent = grand.toFixed(2);
  }
  ["tip-bill", "tip-percent"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateTip);
  });
  document.querySelectorAll(".tip-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("tip-percent").value = btn.dataset.tip;
      updateTip();
    });
  });
  document.getElementById("tip-people-minus").addEventListener("click", () => {
    if (tipPeople > 1) {
      tipPeople--;
      updateTip();
    }
  });
  document.getElementById("tip-people-plus").addEventListener("click", () => {
    if (tipPeople < 99) {
      tipPeople++;
      updateTip();
    }
  });

  // 3. BMI Calculator
  let bmiMode = "metric";
  const bmiMetricBtn = document.getElementById("bmi-unit-metric");
  const bmiImperialBtn = document.getElementById("bmi-unit-imperial");
  const bmiMetricFields = document.getElementById("bmi-metric-fields");
  const bmiImperialFields = document.getElementById("bmi-imperial-fields");

  function updateBmi() {
    let heightM = 0;
    let weightKg = 0;
    if (bmiMode === "metric") {
      heightM = (parseFloat(document.getElementById("bmi-cm").value) || 0) / 100;
      weightKg = parseFloat(document.getElementById("bmi-kg").value) || 0;
    } else {
      const ft = parseFloat(document.getElementById("bmi-ft").value) || 0;
      const inch = parseFloat(document.getElementById("bmi-in").value) || 0;
      const lbs = parseFloat(document.getElementById("bmi-lbs").value) || 0;
      heightM = (ft * 12 + inch) * 0.0254;
      weightKg = lbs * 0.45359237;
    }

    const scoreEl = document.getElementById("bmi-score");
    const catEl = document.getElementById("bmi-category");
    const rangeEl = document.getElementById("bmi-range");

    if (heightM <= 0 || weightKg <= 0) {
      scoreEl.textContent = "—";
      catEl.textContent = "—";
      rangeEl.textContent = "—";
      return;
    }

    const bmi = weightKg / (heightM * heightM);
    scoreEl.textContent = bmi.toFixed(1);

    catEl.className = "stat-badge";
    if (bmi < 18.5) {
      catEl.textContent = "Underweight";
      catEl.classList.add("under");
    } else if (bmi < 25) {
      catEl.textContent = "Normal";
      catEl.classList.add("normal");
    } else if (bmi < 30) {
      catEl.textContent = "Overweight";
      catEl.classList.add("over");
    } else {
      catEl.textContent = "Obese";
      catEl.classList.add("obese");
    }

    const minKg = 18.5 * heightM * heightM;
    const maxKg = 24.9 * heightM * heightM;
    if (bmiMode === "metric") {
      rangeEl.textContent = `${minKg.toFixed(1)} – ${maxKg.toFixed(1)} kg`;
    } else {
      rangeEl.textContent = `${(minKg / 0.45359237).toFixed(0)} – ${(maxKg / 0.45359237).toFixed(0)} lbs`;
    }
  }

  bmiMetricBtn.addEventListener("click", () => {
    bmiMode = "metric";
    bmiMetricBtn.classList.add("active");
    bmiImperialBtn.classList.remove("active");
    bmiMetricFields.classList.remove("hidden");
    bmiImperialFields.classList.add("hidden");
    updateBmi();
  });
  bmiImperialBtn.addEventListener("click", () => {
    bmiMode = "imperial";
    bmiImperialBtn.classList.add("active");
    bmiMetricBtn.classList.remove("active");
    bmiImperialFields.classList.remove("hidden");
    bmiMetricFields.classList.add("hidden");
    updateBmi();
  });
  ["bmi-cm", "bmi-kg", "bmi-ft", "bmi-in", "bmi-lbs"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateBmi);
  });

  // 4. Age & Date Calculator
  const ageDobEl = document.getElementById("age-dob");
  const ageTargetEl = document.getElementById("age-target");
  ageTargetEl.value = new Date().toISOString().split("T")[0];

  function updateAge() {
    const dob = new Date(ageDobEl.value + "T00:00:00");
    const target = new Date(ageTargetEl.value + "T00:00:00");
    if (Number.isNaN(dob.getTime()) || Number.isNaN(target.getTime()) || dob > target) {
      document.getElementById("age-exact").textContent = "Select valid dates";
      document.getElementById("age-days").textContent = "—";
      document.getElementById("age-next").textContent = "—";
      return;
    }

    let years = target.getFullYear() - dob.getFullYear();
    let months = target.getMonth() - dob.getMonth();
    let days = target.getDate() - dob.getDate();

    if (days < 0) {
      months--;
      const prevMonthDays = new Date(target.getFullYear(), target.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const totalDays = Math.floor((target - dob) / (1000 * 60 * 60 * 24));
    let nextBday = new Date(target.getFullYear(), dob.getMonth(), dob.getDate());
    if (nextBday <= target) {
      nextBday = new Date(target.getFullYear() + 1, dob.getMonth(), dob.getDate());
    }
    const daysToBday = Math.ceil((nextBday - target) / (1000 * 60 * 60 * 24));

    document.getElementById("age-exact").textContent = `${years}y ${months}m ${days}d`;
    document.getElementById("age-days").textContent = totalDays.toLocaleString();
    document.getElementById("age-next").textContent = daysToBday === 365 || daysToBday === 366 ? "Today!" : `${daysToBday} days`;
  }
  ageDobEl.addEventListener("change", updateAge);
  ageTargetEl.addEventListener("change", updateAge);

  // ---- Clipboard & Toast ----
  let toastTimer = null;
  function showToast(msg) {
    if (window.SearxAndroid && typeof window.SearxAndroid.showToast === "function") {
      window.SearxAndroid.showToast(msg);
      return;
    }
    const toast = document.getElementById("toast-banner");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 1800);
  }

  function copyText(text) {
    if (window.SearxAndroid && typeof window.SearxAndroid.copyText === "function") {
      window.SearxAndroid.copyText(String(text));
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(text)).then(() => showToast("Copied to clipboard"));
    }
  }

  // ---- Native Android Bridge API ----
  window.SearxApp = {
    setTab(tab) {
      currentTab = tab;
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      const target = document.getElementById(`view-${tab}`);
      if (target) target.classList.add("active");
    },
    setTheme(theme) {
      document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "dark");
    },
    handleBack() {
      if (!historyModal.classList.contains("hidden")) {
        closeHistoryModal();
        return "handled";
      }
      if (currentTab !== "calculator") {
        return "navigate_home";
      }
      return "exit";
    }
  };

  // Initialize
  renderCalc();
  initConverterCategories();
  populateUnitSelects();
  recalcConverter(true);
  updateDiscount();
  updateTip();
  updateBmi();
  updateAge();
})();
