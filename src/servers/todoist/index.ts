import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TodoistApi } from "@doist/todoist-api-typescript";
import { z } from "zod";

const TODOIST_API_TOKEN = process.env.TODOIST_API_TOKEN;

if (!TODOIST_API_TOKEN) {
  console.error("TODOIST_API_TOKEN environment variable is required");
  process.exit(1);
}

const api = new TodoistApi(TODOIST_API_TOKEN);

const server = new McpServer({
  name: "felix-todoist",
  version: "1.0.0",
});

// List all tasks
server.tool("list_tasks", "List all tasks, optionally filtered by project", {
  project_id: z.string().optional().describe("Filter tasks by project ID"),
  filter: z.string().optional().describe("Todoist filter query"),
}, async ({ project_id, filter }) => {
  const tasks = await api.getTasks({ projectId: project_id, filter });
  return {
    content: [{ type: "text", text: JSON.stringify(tasks, null, 2) }],
  };
});

// Get a specific task
server.tool("get_task", "Get a specific task by ID", {
  task_id: z.string().describe("The task ID"),
}, async ({ task_id }) => {
  const task = await api.getTask(task_id);
  return {
    content: [{ type: "text", text: JSON.stringify(task, null, 2) }],
  };
});

// Create a new task
server.tool("create_task", "Create a new task", {
  content: z.string().describe("The task content/title"),
  description: z.string().optional().describe("Task description"),
  project_id: z.string().optional().describe("Project to add the task to"),
  due_string: z.string().optional().describe("Natural language due date (e.g., 'tomorrow', 'next Monday')"),
  priority: z.number().min(1).max(4).optional().describe("Priority 1-4 (4 is highest)"),
  labels: z.array(z.string()).optional().describe("Labels to apply"),
}, async ({ content, description, project_id, due_string, priority, labels }) => {
  const task = await api.addTask({
    content,
    description,
    projectId: project_id,
    dueString: due_string,
    priority,
    labels,
  });
  return {
    content: [{ type: "text", text: JSON.stringify(task, null, 2) }],
  };
});

// Update a task
server.tool("update_task", "Update an existing task", {
  task_id: z.string().describe("The task ID to update"),
  content: z.string().optional().describe("New task content"),
  description: z.string().optional().describe("New description"),
  due_string: z.string().optional().describe("New due date"),
  priority: z.number().min(1).max(4).optional().describe("New priority"),
  labels: z.array(z.string()).optional().describe("New labels"),
}, async ({ task_id, content, description, due_string, priority, labels }) => {
  const task = await api.updateTask(task_id, {
    content,
    description,
    dueString: due_string,
    priority,
    labels,
  });
  return {
    content: [{ type: "text", text: JSON.stringify(task, null, 2) }],
  };
});

// Complete a task
server.tool("complete_task", "Mark a task as complete", {
  task_id: z.string().describe("The task ID to complete"),
}, async ({ task_id }) => {
  await api.closeTask(task_id);
  return {
    content: [{ type: "text", text: `Task ${task_id} completed` }],
  };
});

// Delete a task
server.tool("delete_task", "Delete a task", {
  task_id: z.string().describe("The task ID to delete"),
}, async ({ task_id }) => {
  await api.deleteTask(task_id);
  return {
    content: [{ type: "text", text: `Task ${task_id} deleted` }],
  };
});

// List projects
server.tool("list_projects", "List all projects", {}, async () => {
  const projects = await api.getProjects();
  return {
    content: [{ type: "text", text: JSON.stringify(projects, null, 2) }],
  };
});

// Create project
server.tool("create_project", "Create a new project", {
  name: z.string().describe("Project name"),
  color: z.string().optional().describe("Project color"),
  parent_id: z.string().optional().describe("Parent project ID for nesting"),
}, async ({ name, color, parent_id }) => {
  const project = await api.addProject({
    name,
    color,
    parentId: parent_id,
  });
  return {
    content: [{ type: "text", text: JSON.stringify(project, null, 2) }],
  };
});

// List labels
server.tool("list_labels", "List all labels", {}, async () => {
  const labels = await api.getLabels();
  return {
    content: [{ type: "text", text: JSON.stringify(labels, null, 2) }],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Felix Todoist MCP server running");
}

main().catch(console.error);
