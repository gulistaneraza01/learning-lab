import type { Request, Response } from "express";
import type { Server } from "node:http";
import { Server as SocketServer } from "socket.io";
import { prisma } from "../lib/prisma";

export const getTodos = async (req: Request, res: Response) => {
  try {
    const todos = await prisma.todo.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
    res.json(todos);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getTodo = async (req: Request, res: Response) => {
  try {
    const todo = await prisma.todo.findUnique({
      where: { id: req.params.id as string },
    });
    if (!todo) {
      res.status(404).json({ message: "Todo not found" });
      return;
    }
    res.json(todo);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

const POLL_INTERVAL_MS = 2_000;
const POLL_TIMEOUT_MS = 25_000;

export const longPollTodos = async (req: Request, res: Response) => {
  const since = req.query.since ? new Date(String(req.query.since)) : null;

  if (since && isNaN(since.getTime())) {
    res.status(400).json({ message: "Invalid since date" });
    return;
  }

  const list = () => prisma.todo.findMany({ orderBy: { createdAt: "desc" } });

  if (!since) {
    try {
      res.json(await list());
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
    return;
  }

  const deadline = Date.now() + POLL_TIMEOUT_MS;
  let timer: ReturnType<typeof setTimeout>;

  const tick = async () => {
    try {
      const changed = await prisma.todo.count({
        where: { updatedAt: { gt: since } },
      });
      if (changed > 0) {
        res.json(await list());
      } else if (Date.now() >= deadline) {
        res.status(304).end(); // client re-fires with the same since
      } else {
        timer = setTimeout(tick, POLL_INTERVAL_MS);
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  };

  timer = setTimeout(tick, POLL_INTERVAL_MS);
  req.on("close", () => clearTimeout(timer));
};

const ALLOWED_ORIGIN = "http://localhost:5173";
// ponytail: socket.io rooms/clients live in this process; add @socket.io/redis-adapter for multiple
let io: SocketServer | undefined;

const pushTodos = async (send: (todos: unknown) => void) => {
  try {
    send(await prisma.todo.findMany({ orderBy: { createdAt: "desc" } }));
  } catch (error) {
    console.error("[socket] failed to push todos", error);
  }
};

const broadcastTodos = () => pushTodos((todos) => io?.emit("todos", todos));

export const attachTodoSocket = (server: Server) => {
  io = new SocketServer(server, {
    path: "/api/socket.io/",
    // checked on both the polling and websocket handshakes. Same-origin GETs send no
    // Origin header, and browsers always send one cross-site, so only a foreign Origin is refused.
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      callback(null, origin === undefined || origin === ALLOWED_ORIGIN);
    },
  });
  io.on("connection", (socket) => {
    void pushTodos((todos) => socket.emit("todos", todos)); // initial snapshot
  });
};

export const createTodo = async (req: Request, res: Response) => {
  try {
    const { title } = req.body;
    const todo = await prisma.todo.create({ data: { title } });
    res.json(todo);
    broadcastTodos();
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, completed } = req.body;
    const todo = await prisma.todo.update({
      where: { id: id as unknown as string },
      data: { title, completed },
    });
    res.json(todo);
    broadcastTodos();
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const todo = await prisma.todo.delete({
      where: { id: id as unknown as string },
    });
    res.json(todo);
    broadcastTodos();
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};
