import express from "express";

const app = express();
app.use(express.json());

const port = process.env.PORT || 3010;

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/webhook", (req, res) => {
  console.log(req.headers, req.body);
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Server is running on port :${port}`);
});
