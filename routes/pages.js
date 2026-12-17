import { Router } from "express";
import { GAMES } from "../config/games.js";

const router = Router();

router.get("/", (req, res) =>
  res.render("index", {
    title: "Rank boosting",
    games: Object.entries(GAMES).map(([key, g]) => ({ key, name: g.name })),
  })
);
router.get("/faq", (req, res) => res.render("faq", { title: "FAQ" }));
router.get("/terms", (req, res) => res.render("terms", { title: "Terms of service" }));

export default router;