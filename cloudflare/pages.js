export default {
  fetch(req, env) {
    const path = new URL(req.url).pathname;
    return path.startsWith("/api/") || path === "/health"
      ? env.PUNAR.fetch(req)
      : env.ASSETS.fetch(req);
  },
};
