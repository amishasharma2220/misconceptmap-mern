import api from "./client";

export const authApi = {
  register: (data) => api.post("/auth/register", data).then((r) => r.data),
  login: (data) => api.post("/auth/login", data).then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data.user),
};

export const learnApi = {
  subjects: () => api.get("/subjects").then((r) => r.data.subjects),
  concepts: (code) => api.get(`/subjects/${code}/concepts`).then((r) => r.data),
  next: (subject, skip) => api.get("/practice/next", { params: { subject, skip } }).then((r) => r.data),
  answer: (body) => api.post("/practice/answer", body).then((r) => r.data),
  misconceptions: () => api.get("/misconceptions").then((r) => r.data.misconceptions),
  dashboard: () => api.get("/dashboard").then((r) => r.data),
};
