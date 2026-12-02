"use strict";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const formMessage = document.querySelector("#form-message");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");
const focusTaskSelect = document.querySelector("#focus-task");
const testModeToggle = document.querySelector("#test-mode");
const durationNote = document.querySelector("#duration-note");
const timerDisplay = document.querySelector("#timer-display");
const timerStatus = document.querySelector("#timer-status");
const startButton = document.querySelector("#timer-start");
const pauseButton = document.querySelector("#timer-pause");
const resumeButton = document.querySelector("#timer-resume");
const resetButton = document.querySelector("#timer-reset");

const tasks = [];
let nextTaskId = 1;
const POMODORO_DURATION_MS = 25 * 60 * 1000;
const TEST_DURATION_MS = 10 * 1000;
const TIMER_UPDATE_INTERVAL_MS = 200;
const focusTimer = {
  status: "ready",
  selectedTaskId: null,
  sessionTaskId: null,
  remainingMs: POMODORO_DURATION_MS,
  sessionDurationMs: POMODORO_DURATION_MS,
  deadlineAt: null,
  intervalId: null
};

function isTimerLocked() {
  return focusTimer.status === "running" || focusTimer.status === "paused";
}

function getConfiguredDuration() {
  return testModeToggle.checked ? TEST_DURATION_MS : POMODORO_DURATION_MS;
}

function renderFocusTaskOptions() {
  const unfinishedTasks = tasks.filter((task) => !task.completed);
  const selectedTaskExists = unfinishedTasks.some((task) => task.id === focusTimer.selectedTaskId);
  if (!selectedTaskExists) {
    focusTimer.selectedTaskId = null;
  }

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = unfinishedTasks.length ? "選擇未完成事項" : "沒有未完成事項";
  focusTaskSelect.replaceChildren(placeholder);

  unfinishedTasks.forEach((task) => {
    const option = document.createElement("option");
    option.value = String(task.id);
    option.textContent = task.text;
    focusTaskSelect.append(option);
  });

  focusTaskSelect.value = focusTimer.selectedTaskId === null
    ? ""
    : String(focusTimer.selectedTaskId);
}

function formatTime(milliseconds) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderFocusTimer() {
  const locked = isTimerLocked();
  const selectedTask = tasks.find((task) => (
    task.id === focusTimer.selectedTaskId && !task.completed
  ));
  const sessionTask = tasks.find((task) => task.id === focusTimer.sessionTaskId);

  timerDisplay.textContent = formatTime(focusTimer.remainingMs);
  durationNote.textContent = `本次時長：${
    (locked ? focusTimer.sessionDurationMs : getConfiguredDuration()) === TEST_DURATION_MS
      ? "10 秒"
      : "25 分鐘"
  }`;
  focusTaskSelect.disabled = locked || !tasks.some((task) => !task.completed);
  testModeToggle.disabled = locked;
  startButton.disabled = locked || !selectedTask;
  pauseButton.disabled = focusTimer.status !== "running";
  resumeButton.disabled = focusTimer.status !== "paused";
  resetButton.disabled = focusTimer.status === "ready";

  if (focusTimer.status === "running") {
    timerStatus.textContent = `專注中：${sessionTask ? sessionTask.text : "待辦事項"}`;
  } else if (focusTimer.status === "paused") {
    timerStatus.textContent = `已暫停：${sessionTask ? sessionTask.text : "待辦事項"}`;
  } else if (focusTimer.status === "completed") {
    timerStatus.textContent = "專注完成！本次計時已結束。";
  } else if (selectedTask) {
    timerStatus.textContent = `準備就緒：${selectedTask.text}`;
  } else {
    timerStatus.textContent = "請先新增並選擇一項未完成事項。";
  }
}

function renderTasks() {
  taskList.replaceChildren();

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = task.completed ? "task-item is-complete" : "task-item";

    const taskIsLocked = isTimerLocked() && task.id === focusTimer.sessionTaskId;
    const toggleButton = document.createElement("button");
    toggleButton.className = "task-toggle";
    toggleButton.type = "button";
    toggleButton.disabled = taskIsLocked;
    toggleButton.setAttribute("aria-label", task.completed ? "恢復未完成" : "標記為完成");
    toggleButton.setAttribute("aria-pressed", String(task.completed));
    toggleButton.addEventListener("click", () => {
      if (isTimerLocked() && task.id === focusTimer.sessionTaskId) {
        return;
      }
      task.completed = !task.completed;
      renderTasks();
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.disabled = taskIsLocked;
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.addEventListener("click", () => {
      if (isTimerLocked() && task.id === focusTimer.sessionTaskId) {
        return;
      }
      const taskIndex = tasks.findIndex((itemTask) => itemTask.id === task.id);
      if (taskIndex !== -1) {
        tasks.splice(taskIndex, 1);
        renderTasks();
      }
    });

    item.append(toggleButton, text, deleteButton);
    taskList.append(item);
  });

  totalCount.textContent = String(tasks.length);
  remainingCount.textContent = String(tasks.filter((task) => !task.completed).length);
  emptyState.hidden = tasks.length > 0;
  renderFocusTaskOptions();
  renderFocusTimer();
}

function clearTimerInterval() {
  if (focusTimer.intervalId !== null) {
    window.clearInterval(focusTimer.intervalId);
    focusTimer.intervalId = null;
  }
}

function completeFocusTimer() {
  clearTimerInterval();
  focusTimer.remainingMs = 0;
  focusTimer.deadlineAt = null;
  focusTimer.status = "completed";
  focusTimer.sessionTaskId = null;
  renderTasks();
}

function updateFocusTimer() {
  if (focusTimer.status !== "running" || focusTimer.deadlineAt === null) {
    return;
  }

  focusTimer.remainingMs = Math.max(0, focusTimer.deadlineAt - Date.now());
  if (focusTimer.remainingMs === 0) {
    completeFocusTimer();
    return;
  }
  renderFocusTimer();
}

function startFocusTimer() {
  if (isTimerLocked()) {
    return;
  }

  const selectedTask = tasks.find((task) => (
    task.id === focusTimer.selectedTaskId && !task.completed
  ));
  if (!selectedTask) {
    renderFocusTimer();
    return;
  }

  clearTimerInterval();
  focusTimer.sessionTaskId = selectedTask.id;
  focusTimer.sessionDurationMs = getConfiguredDuration();
  focusTimer.remainingMs = focusTimer.sessionDurationMs;
  focusTimer.deadlineAt = Date.now() + focusTimer.remainingMs;
  focusTimer.status = "running";
  focusTimer.intervalId = window.setInterval(updateFocusTimer, TIMER_UPDATE_INTERVAL_MS);
  renderTasks();
}

function pauseFocusTimer() {
  if (focusTimer.status !== "running" || focusTimer.deadlineAt === null) {
    return;
  }

  focusTimer.remainingMs = Math.max(0, focusTimer.deadlineAt - Date.now());
  if (focusTimer.remainingMs === 0) {
    completeFocusTimer();
    return;
  }

  clearTimerInterval();
  focusTimer.deadlineAt = null;
  focusTimer.status = "paused";
  renderFocusTimer();
}

function resumeFocusTimer() {
  if (focusTimer.status !== "paused") {
    return;
  }

  focusTimer.deadlineAt = Date.now() + focusTimer.remainingMs;
  focusTimer.status = "running";
  focusTimer.intervalId = window.setInterval(updateFocusTimer, TIMER_UPDATE_INTERVAL_MS);
  renderFocusTimer();
}

function resetFocusTimer() {
  clearTimerInterval();
  focusTimer.deadlineAt = null;
  focusTimer.sessionTaskId = null;
  focusTimer.status = "ready";
  focusTimer.remainingMs = getConfiguredDuration();
  focusTimer.sessionDurationMs = focusTimer.remainingMs;
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = taskInput.value.trim();
  if (!text) {
    formMessage.textContent = "請輸入待辦事項後再新增。";
    taskInput.focus();
    return;
  }

  tasks.push({
    id: nextTaskId,
    text,
    completed: false
  });
  nextTaskId += 1;
  taskInput.value = "";
  formMessage.textContent = "";
  renderTasks();
  taskInput.focus();
});

taskInput.addEventListener("input", () => {
  if (taskInput.value.trim()) {
    formMessage.textContent = "";
  }
});

focusTaskSelect.addEventListener("change", () => {
  if (isTimerLocked()) {
    return;
  }

  focusTimer.selectedTaskId = focusTaskSelect.value === ""
    ? null
    : Number(focusTaskSelect.value);
  focusTimer.status = "ready";
  focusTimer.remainingMs = getConfiguredDuration();
  focusTimer.sessionDurationMs = focusTimer.remainingMs;
  renderFocusTimer();
});

testModeToggle.addEventListener("change", () => {
  if (isTimerLocked()) {
    return;
  }

  focusTimer.status = "ready";
  focusTimer.remainingMs = getConfiguredDuration();
  focusTimer.sessionDurationMs = focusTimer.remainingMs;
  renderFocusTimer();
});

startButton.addEventListener("click", startFocusTimer);
pauseButton.addEventListener("click", pauseFocusTimer);
resumeButton.addEventListener("click", resumeFocusTimer);
resetButton.addEventListener("click", resetFocusTimer);

renderTasks();
