```javascript
// app.js
import http from "node:http";
import { parse } from "csv-parse";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { URL } from "node:url";

const tasks = [];

// Helper para enviar resposta
function send(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// Criar servidor
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname, searchParams } = url;

  // CREATE TASK
  if (req.method === "POST" && pathname === "/tasks") {
    let body = "";

    req.on("data", chunk => {
      body += chunk;
    });

    req.on("end", () => {
      const { title, description } = JSON.parse(body);

      const task = {
        id: randomUUID(),
        title,
        description,
        completed: false,
        created_at: new Date(),
        updated_at: new Date()
      };

      tasks.push(task);
      send(res, 201, task);
    });
  }

  // LIST TASKS (com filtro)
  else if (req.method === "GET" && pathname === "/tasks") {
    const title = searchParams.get("title");
    const description = searchParams.get("description");

    let filtered = tasks;

    if (title) {
      filtered = filtered.filter(t => t.title.includes(title));
    }

    if (description) {
      filtered = filtered.filter(t => t.description.includes(description));
    }

    send(res, 200, filtered);
  }

  // UPDATE TASK
  else if (req.method === "PUT" && pathname.startsWith("/tasks/")) {
    const id = pathname.split("/")[2];
    let body = "";

    req.on("data", chunk => {
      body += chunk;
    });

    req.on("end", () => {
      const { title, description } = JSON.parse(body);
      const task = tasks.find(t => t.id === id);

      if (!task) return send(res, 404, { error: "Task not found" });

      if (title) task.title = title;
      if (description) task.description = description;
      task.updated_at = new Date();

      send(res, 200, task);
    });
  }

  // DELETE TASK
  else if (req.method === "DELETE" && pathname.startsWith("/tasks/")) {
    const id = pathname.split("/")[2];
    const index = tasks.findIndex(t => t.id === id);

    if (index === -1) return send(res, 404, { error: "Task not found" });

    tasks.splice(index, 1);
    send(res, 204, {});
  }

  // MARK AS COMPLETED
  else if (req.method === "PATCH" && pathname.startsWith("/tasks/")) {
    const id = pathname.split("/")[2];
    const task = tasks.find(t => t.id === id);

    if (!task) return send(res, 404, { error: "Task not found" });

    task.completed = true;
    task.updated_at = new Date();

    send(res, 200, task);
  }

  // IMPORT CSV
  else if (req.method === "POST" && pathname === "/tasks/import") {
    const parser = fs
      .createReadStream("tasks.csv")
      .pipe(parse({ columns: true, skip_empty_lines: true }));

    parser.on("data", row => {
      const task = {
        id: randomUUID(),
        title: row.title,
        description: row.description,
        completed: false,
        created_at: new Date(),
        updated_at: new Date()
      };

      tasks.push(task);
    });

    parser.on("end", () => {
      send(res, 201, { message: "Tasks imported successfully" });
    });

    parser.on("error", () => {
      send(res, 500, { error: "Error importing CSV" });
    });
  }

  else {
    send(res, 404, { error: "Route not found" });
  }
});

server.listen(3333, () => {
  console.log("Server running on http://localhost:3333");
});
```
