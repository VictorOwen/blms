import { api } from "./client.js";

export const transfersApi = {
  recordInitiated(payload) {
    return api.post("/api/transfers", payload).then((r) => r.data);
  },
  sync(id, txHash) {
    return api.patch(`/api/transfers/${id}/sync`, { txHash }).then((r) => r.data);
  },
  listMine() {
    return api.get("/api/transfers/mine").then((r) => r.data);
  },
  listPendingGov() {
    return api.get("/api/transfers/pending-gov").then((r) => r.data);
  },
  get(id) {
    return api.get(`/api/transfers/${id}`).then((r) => r.data);
  },
};
