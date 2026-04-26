import { api } from "./client.js";

export const subdivisionsApi = {
  recordInitiated(payload) {
    return api.post("/api/subdivisions", payload).then((r) => r.data);
  },
  sync(id, txHash) {
    return api.patch(`/api/subdivisions/${id}/sync`, { txHash }).then((r) => r.data);
  },
  listMine() {
    return api.get("/api/subdivisions/mine").then((r) => r.data);
  },
  listPendingGov() {
    return api.get("/api/subdivisions/pending-gov").then((r) => r.data);
  },
  get(id) {
    return api.get(`/api/subdivisions/${id}`).then((r) => r.data);
  },
};
