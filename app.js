"use strict";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const formMessage = document.querySelector("#form-message");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");

const tasks = [];
let nextTaskId = 1;

function renderTasks() {
  taskList.replaceChildren();

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = task.completed ? "task-item is-complete" : "task-item";

    const toggleButton = document.createElement("button");
    toggleButton.className = "task-toggle";
    toggleButton.type = "button";
    toggleButton.setAttribute("aria-label", task.completed ? "恢復未完成" : "標記為完成");
    toggleButton.setAttribute("aria-pressed", String(task.completed));
    toggleButton.addEventListener("click", () => {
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
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.addEventListener("click", () => {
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

renderTasks();
