const inputVal = document.getElementById("inputVal");
const result = document.getElementById("result");
const buttons = document.querySelectorAll(".btn");
const variablesBtn = document.getElementById("variablesBtn");
const historyBtn = document.getElementById("historyBtn");
const variablesPanel = document.getElementById("variablesPanel");
const historyPanel = document.getElementById("historyPanel");
const varName = document.getElementById("varName");
const varVal = document.getElementById("varVal");
const saveVariableBtn = document.getElementById("saveVariableBtn");
const variableList = document.getElementById("variableList");
const variableMessage = document.getElementById("variableMessage");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let variables = loadData("calculatorVariables", {});
let calHistory = loadData("calculatorHistory", []);

let justCalculated = false;

function loadData(key, defaultValue) {
  try {
    const data = localStorage.getItem(key);

    return data ? JSON.parse(data) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function openPanel(panel) {
  const isAlreadyOpen = panel.classList.contains("active");

  variablesPanel.classList.remove("active");
  historyPanel.classList.remove("active");

  if (!isAlreadyOpen) {
    panel.classList.add("active");
  }
}

variablesBtn.addEventListener("click", () => {
  openPanel(variablesPanel);
  renderVariables();
});

historyBtn.addEventListener("click", () => {
  openPanel(historyPanel);
  renderHistory();
});

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.close).classList.remove("active");
  });
});

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const value = button.textContent.trim();

    if (value === "AC") {
      clearCalculator();
      return;
    }

    if (value === "CE") {
      removeLastInput();
      return;
    }

    if (value === "=") {
      calculate();
      return;
    }

    let input = value;

    if (value === "x") input = "*";
    if (value === "÷") input = "/";
    if (value === "π") input = "pi";

    if (justCalculated) {
      if (isNumberOrConstantStart(input)) {
        inputVal.value = "";
      }

      justCalculated = false;
    }

    inputVal.value += input;
    inputVal.focus();
  });
});

function isNumberOrConstantStart(value) {
  return (
    (value >= "0" && value <= "9") ||
    value === "." ||
    value === "pi" ||
    value === "e" ||
    value.endsWith("(")
  );
}

function clearCalculator() {
  inputVal.value = "";
  result.value = "";
  justCalculated = false;
}

function removeLastInput() {
  const functions = ["sqrt(", "sin(", "cos(", "tan("];

  const functionName = functions.find((fn) => inputVal.value.endsWith(fn));

  if (functionName) {
    inputVal.value = inputVal.value.slice(0, -functionName.length);
  } else {
    inputVal.value = inputVal.value.slice(0, -1);
  }

  result.value = "";
  justCalculated = false;
}

document
  .getElementById("calculatorForm")
  .addEventListener("submit", (event) => {
    event.preventDefault();
    calculate();
  });

function tokenize(expression) {
  const tokens = [];
  let i = 0;

  while (i < expression.length) {
    const char = expression[i];

    if (char === " " || char === "\t" || char === "\n") {
      i++;
      continue;
    }

    if ((char >= "0" && char <= "9") || char === ".") {
      let number = "";
      let decimalCount = 0;
      let digitCount = 0;

      while (i < expression.length) {
        const current = expression[i];

        if (current >= "0" && current <= "9") {
          number += current;
          digitCount++;
          i++;
        } else if (current === ".") {
          decimalCount++;

          if (decimalCount > 1) {
            throw new Error("Invalid decimal number");
          }

          number += current;
          i++;
        } else {
          break;
        }
      }

      if (digitCount === 0) {
        throw new Error("Invalid number");
      }

      tokens.push({
        type: "number",
        value: Number(number),
      });

      continue;
    }

    if (
      (char >= "a" && char <= "z") ||
      (char >= "A" && char <= "Z") ||
      char === "_"
    ) {
      let name = "";

      while (i < expression.length) {
        const current = expression[i];

        if (
          (current >= "a" && current <= "z") ||
          (current >= "A" && current <= "Z") ||
          (current >= "0" && current <= "9") ||
          current === "_"
        ) {
          name += current;
          i++;
        } else {
          break;
        }
      }

      tokens.push({
        type: "name",
        value: name,
      });

      continue;
    }

    if (char === "π") {
      tokens.push({
        type: "name",
        value: "pi",
      });

      i++;
      continue;
    }

    if ("+-*/%^()".includes(char)) {
      tokens.push({
        type: "operator",
        value: char,
      });

      i++;
      continue;
    }

    throw new Error("Invalid character: " + char);
  }

  return tokens;
}

function evaluateExpression(expression) {
  const tokens = tokenize(expression);

  if (tokens.length === 0) {
    throw new Error("Please enter an expression");
  }

  let position = 0;

  function peek() {
    return tokens[position];
  }

  function consume(value) {
    if (peek() && peek().value === value) {
      position++;
      return true;
    }

    return false;
  }

  function expressionParser() {
    let value = handleTerms();

    while (peek() && (peek().value === "+" || peek().value === "-")) {
      const operator = peek().value;
      position++;

      const right = handleTerms();

      if (operator === "+") {
        value += right;
      } else {
        value -= right;
      }
    }

    return value;
  }

  function handleTerms() {
    let value = unarySigns();

    while (peek() && ["*", "/", "%"].includes(peek().value)) {
      const operator = peek().value;
      position++;

      const right = unarySigns();

      if (operator === "*") {
        value *= right;
      } else if (operator === "/") {
        if (right === 0) {
          throw new Error("Division by zero");
        }

        value /= right;
      } else {
        if (right === 0) {
          throw new Error("Division by zero");
        }

        value %= right;
      }
    }

    return value;
  }

  function unarySigns() {
    if (consume("+")) {
      return unarySigns();
    }

    if (consume("-")) {
      return -unarySigns();
    }

    return handlePower();
  }

  function handlePower() {
    const left = handleNumAndFunc();

    if (consume("^")) {
      const right = unarySigns();
      return Math.pow(left, right);
    }

    return left;
  }

  function handleNumAndFunc() {
    const token = peek();

    if (!token) {
      throw new Error("Incomplete expression");
    }

    if (token.type === "number") {
      position++;
      return token.value;
    }

    if (consume("(")) {
      const value = expressionParser();

      if (!consume(")")) {
        throw new Error("Missing closing parenthesis");
      }

      return value;
    }

    if (token.type === "name") {
      position++;

      const name = token.value;

      if (name === "pi") {
        return Math.PI;
      }

      if (name === "e") {
        return Math.E;
      }

      const functions = {
        sqrt: Math.sqrt,
        sin: (x) => Math.sin((x * Math.PI) / 180),
        cos: (x) => Math.cos((x * Math.PI) / 180),
        tan: (x) => {
          const radians = (x * Math.PI) / 180;

          if (Math.abs(Math.cos(radians)) < 1e-12) {
            throw new Error("tan is undefined at this angle");
          }

          return Math.tan(radians);
        },
      };

      if (functions[name]) {
        if (!consume("(")) {
          throw new Error(name + " requires parentheses");
        }

        const argument = expressionParser();

        if (!consume(")")) {
          throw new Error("Missing closing parenthesis");
        }

        return functions[name](argument);
      }

      if (Object.prototype.hasOwnProperty.call(variables, name)) {
        return variables[name];
      }

      throw new Error("Unknown variable or function: " + name);
    }

    throw new Error("Invalid expression");
  }

  const answer = expressionParser();

  if (position < tokens.length) {
    throw new Error("Unexpected input: " + tokens[position].value);
  }

  if (!Number.isFinite(answer)) {
    throw new Error("Invalid mathematical result");
  }

  return answer;
}

function formatResult(number) {
  if (Math.abs(number) < 1e-12) {
    return "0";
  }

  if (Number.isInteger(number)) {
    return String(number);
  }

  return String(Number(number.toPrecision(5)));
}

function calculate() {
  const expression = inputVal.value.trim();

  if (!expression) {
    result.value = "";
    return;
  }

  try {
    const answer = evaluateExpression(expression);
    const formattedAnswer = formatResult(answer);

    result.value = formattedAnswer;

    addToHistory(expression, formattedAnswer);

    justCalculated = true;
  } catch (error) {
    result.value = "Error: " + error.message;
    justCalculated = false;
  }
}

function isValidVariableName(name) {
  if (!name) return false;

  const first = name[0];

  if (
    !(
      (first >= "a" && first <= "z") ||
      (first >= "A" && first <= "Z") ||
      first === "_"
    )
  ) {
    return false;
  }

  for (let i = 1; i < name.length; i++) {
    const char = name[i];

    if (
      !(
        (char >= "a" && char <= "z") ||
        (char >= "A" && char <= "Z") ||
        (char >= "0" && char <= "9") ||
        char === "_"
      )
    ) {
      return false;
    }
  }

  return true;
}

function saveVariable() {
  const name = varName.value.trim();
  const valueExpression = varVal.value.trim();

  variableMessage.textContent = "";
  variableMessage.style.color = "#287a43";

  if (!isValidVariableName(name)) {
    showVariableMessage("Enter a valid variable name.", true);
    return;
  }

  if (["pi", "e", "sqrt", "sin", "cos", "tan"].includes(name)) {
    showVariableMessage("This name is reserved.", true);
    return;
  }

  if (!valueExpression) {
    showVariableMessage("Enter a variable value.", true);
    return;
  }

  try {
    const value = evaluateExpression(valueExpression);

    variables[name] = value;

    saveData("calculatorVariables", variables);

    renderVariables();

    varName.value = "";
    varVal.value = "";

    showVariableMessage(name + " saved with value " + formatResult(value));
  } catch (error) {
    showVariableMessage(error.message, true);
  }
}

saveVariableBtn.addEventListener("click", saveVariable);

function showVariableMessage(message, isError = false) {
  variableMessage.textContent = message;
  variableMessage.style.color = isError ? "#c0392b" : "#287a43";
}

function renderVariables() {
  variableList.innerHTML = "";

  const names = Object.keys(variables);

  if (names.length === 0) {
    variableList.innerHTML =
      '<p class="emptyMessage">No variables saved yet.</p>';

    return;
  }

  names.forEach((name) => {
    const item = document.createElement("div");
    item.className = "variableItem";

    const info = document.createElement("span");
    info.className = "variableInfo";
    info.textContent = name + " = " + formatResult(variables[name]);

    const actions = document.createElement("div");
    actions.className = "variableActions";

    const useButton = document.createElement("button");
    useButton.textContent = "Use";
    useButton.className = "editBtn";

    useButton.addEventListener("click", () => {
      if (inputVal.value) {
        if (checkOp(inputVal.value, name)) {
          inputVal.value += name;
        } else {
          inputVal.value += `*${name}`;
        }
      } else {
        inputVal.value += name;
      }
      justCalculated = false;
      inputVal.focus();
    });

    function checkOp(exp) {
      if (isNaN(exp[exp.length - 1]) && exp[exp.length - 1] !== name) {
        return true;
      }
      return false;
    }

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.className = "editBtn";

    editButton.addEventListener("click", () => {
      varName.value = name;
      varVal.value = variables[name];
      varVal.focus();
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "deleteBtn";

    deleteButton.addEventListener("click", () => {
      delete variables[name];

      saveData("calculatorVariables", variables);
      renderVariables();

      showVariableMessage(name + " deleted.");
    });

    actions.append(useButton, editButton, deleteButton);
    item.append(info, actions);

    variableList.appendChild(item);
  });
}

function addToHistory(expression, answer) {
  calHistory.unshift({
    expression,
    answer,
    date: new Date().toLocaleString(),
  });

  if (calHistory.length > 50) {
    calHistory.pop();
  }

  saveData("calculatorHistory", calHistory);
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";

  if (calHistory.length === 0) {
    historyList.innerHTML = '<p class="emptyMessage">No calculations yet.</p>';

    return;
  }

  calHistory.forEach((entry, index) => {
    const item = document.createElement("div");
    item.className = "historyItem";

    const button = document.createElement("button");
    button.className = "hisItemDel";
    button.textContent = "x";
    const expression = document.createElement("span");
    expression.className = "historyExpression";
    expression.textContent = entry.expression;

    const answer = document.createElement("span");
    answer.className = "historyResult";
    answer.textContent = entry.answer;

    item.append(expression, answer, button);

    item.addEventListener("click", () => {
      inputVal.value = entry.expression;
      result.value = entry.answer;

      justCalculated = true;

      inputVal.focus();
      historyPanel.classList.remove("active");
    });

    historyList.appendChild(item);
    console.log(historyList);
    button.addEventListener("click", () => {
      historyList.removeChild(item);

      calHistory.splice(index, 1);
      saveData("calculatorHistory", calHistory);
    });
  });
}

clearHistoryBtn.addEventListener("click", () => {
  calHistory = [];

  saveData("calculatorHistory", calHistory);
  renderHistory();
});

renderVariables();
renderHistory();
