import {
  createTask, toggleTask, addTask, removeTask, findTask,
  countActive, summarizeTasks, loadTasks, scheduleAutosave,
} from "./todo";

describe("createTask", () => {
  test("создаёт задачу", () => {
    expect(createTask("Хлеб")).toEqual({ title: "Хлеб", done: false });
  });

  test.each([[""], [null], [undefined]])("отклоняет %p", (title) => {
    expect(() => createTask(title)).toThrow("Название задачи обязательно");
  });
});

describe("toggleTask", () => {
  test.each([false, true])("переключает %p", (done) => {
    const task = Object.freeze({ title: "Хлеб", done });
    const result = toggleTask(task);
    expect(result).toEqual({ title: "Хлеб", done: !done });
    expect(result).not.toBe(task);
    expect(task).toEqual({ title: "Хлеб", done });
  });
});

describe("addTask", () => {
  test("добавляет задачу без мутации", () => {
    const tasks = Object.freeze([createTask("Хлеб")]);
    const result = addTask(tasks, "Молоко");
    expect(result).toEqual([createTask("Хлеб"), createTask("Молоко")]);
    expect(result).not.toBe(tasks);
    expect(tasks).toEqual([createTask("Хлеб")]);
  });

  test("отклоняет пустое название", () => {
    expect(() => addTask([], "")).toThrow("Название задачи обязательно");
  });
});

describe("removeTask", () => {
  test("удаляет задачу без мутации", () => {
    const tasks = Object.freeze([createTask("Хлеб"), createTask("Молоко")]);
    const result = removeTask(tasks, "Хлеб");
    expect(result).toEqual([createTask("Молоко")]);
    expect(result).not.toBe(tasks);
    expect(tasks).toEqual([createTask("Хлеб"), createTask("Молоко")]);
  });

  test("сохраняет задачи при отсутствии совпадения", () => {
    const tasks = [createTask("Хлеб")];
    expect(removeTask(tasks, "Молоко")).toEqual(tasks);
    expect(removeTask(tasks, "Молоко")).not.toBe(tasks);
  });
});

describe("findTask", () => {
  test("находит задачу", () => {
    const tasks = [createTask("Хлеб"), createTask("Молоко")];
    expect(findTask(tasks, "Молоко")).toBe(tasks[1]);
  });

  test("возвращает undefined", () => {
    expect(findTask([createTask("Хлеб")], "Молоко")).toBeUndefined();
  });
});

describe("countActive", () => {
  test("считает активные задачи", () => {
    expect(countActive([createTask("Хлеб"), toggleTask(createTask("Молоко"))])).toBe(1);
  });

  test("обрабатывает пустой список", () => {
    expect(countActive([])).toBe(0);
  });
});

describe("summarizeTasks", () => {
  test("возвращает сводку", () => {
    expect(summarizeTasks([createTask("Хлеб"), toggleTask(createTask("Молоко"))])).toMatchSnapshot();
  });

  test("обрабатывает пустой список", () => {
    expect(summarizeTasks([])).toEqual({ total: 0, active: 0, done: 0, titles: [] });
  });
});

describe("loadTasks", () => {
  test("загружает задачи", async () => {
    const api = { fetchTitles: jest.fn().mockResolvedValue(["Хлеб", "Молоко"]) };
    expect(await loadTasks(api)).toEqual([createTask("Хлеб"), createTask("Молоко")]);
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });

  test("пробрасывает ошибку сети", async () => {
    const api = { fetchTitles: jest.fn().mockRejectedValue(new Error("Ошибка сети")) };
    await expect(loadTasks(api)).rejects.toThrow("Ошибка сети");
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });

  test("загружает пустой список", async () => {
    const api = { fetchTitles: jest.fn().mockResolvedValue([]) };
    expect(await loadTasks(api)).toEqual([]);
  });
});

describe("scheduleAutosave", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("сохраняет после заданной задержки", () => {
    const storage = { save: jest.fn() };
    const tasks = [createTask("Хлеб")];
    const id = scheduleAutosave(storage, tasks, 500);
    expect(id).toBeDefined();
    expect(storage.save).not.toHaveBeenCalled();
    jest.advanceTimersByTime(499);
    expect(storage.save).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(storage.save).toHaveBeenCalledWith(tasks);
    expect(storage.save).toHaveBeenCalledTimes(1);
  });

  test("использует задержку по умолчанию", () => {
    const storage = { save: jest.fn() };
    const tasks = [];
    scheduleAutosave(storage, tasks);
    jest.advanceTimersByTime(999);
    expect(storage.save).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(storage.save).toHaveBeenCalledWith(tasks);
  });
});
