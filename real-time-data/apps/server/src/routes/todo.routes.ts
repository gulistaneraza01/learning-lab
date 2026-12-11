import { Router } from "express";
import {
  createTodo,
  deleteTodo,
  getTodo,
  getTodos,
  longPollTodos,
  updateTodo,
} from "../controller/todo.controller";

const router = Router();

router.get("/", getTodos);
// must be before /:id or "longpoll" is treated as a todo id
router.get("/longpoll", longPollTodos);
router.get("/:id", getTodo);
router.post("/", createTodo);
router.put("/:id", updateTodo);
router.delete("/:id", deleteTodo);

export { router as todoRouter };
