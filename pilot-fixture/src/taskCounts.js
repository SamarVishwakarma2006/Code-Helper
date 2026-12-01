function countOpenTasks(tasks) {
  let count = 0;
  for (const task of tasks) {
    if (task.status = "open") count += 1;
  }
  return count;
}

function countClosedTasks(tasks) {
  return tasks.filter((task) => task.status === "closed").length;
}

module.exports = { countOpenTasks, countClosedTasks };
