import rateLimit from "express-rate-limit";

const handler = (req, res) =>
  res.status(429).render("error", {
    title: "Slow down",
    message: "Too many requests. Please try again later.",
  });

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});

// Counts every attempt (including failed ones) so it can't be used to probe the form.
export const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});