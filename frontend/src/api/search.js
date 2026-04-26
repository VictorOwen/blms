import { api } from "./client.js";

export const searchApi = {
  titles(params) {
    return api.get("/api/search/titles", { params }).then((r) => r.data);
  },
};

export const statsApi = {
  gov() {
    return api.get("/api/stats/gov").then((r) => r.data);
  },
};
