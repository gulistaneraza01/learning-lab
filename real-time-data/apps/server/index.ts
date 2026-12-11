import cors from "cors";
import express from "express";
import helmet from "helmet";
import { attachTodoSocket } from "./src/controller/todo.controller";
import { todoRouter } from "./src/routes/todo.routes";
import { PORT } from "./src/utils/envornomentvar";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/todos", todoRouter);

const server = app.listen(Number(PORT), () => {
  console.log(`Server is running on port ${PORT}`, `http://localhost:${PORT}`);
});
attachTodoSocket(server);
