import axios from "axios";

const client = axios.create({ baseURL: "/api" });
const data = (res) => res.data;

export const api = {
  getSubjects: () => client.get("/subjects").then(data),
  createSubject: (body) => client.post("/subjects", body).then(data),
  updateSubject: (id, body) => client.put(`/subjects/${id}`, body).then(data),
  deleteSubject: (id) => client.delete(`/subjects/${id}`).then(data),

  getSessions: () => client.get("/sessions").then(data),
  createSessions: (list) => client.post("/sessions", list).then(data),
  replacePlan: (payload) => client.put("/sessions", payload).then(data),
  updateSession: (id, body) => client.put(`/sessions/${id}`, body).then(data),
  deleteSession: (id) => client.delete(`/sessions/${id}`).then(data),

  generatePlan: (payload) =>
    client.post("/ai/plan", payload).then((res) => ({
      sessions: res.data,
      model: res.headers["x-ai-model"] || null,
    })),
};
