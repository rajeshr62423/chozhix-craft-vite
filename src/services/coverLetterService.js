import axiosInstance, { isBackendConfigured } from "./axiosInstance";

export const coverLetterService = {
  async fetchAll() {
    if (!isBackendConfigured()) {
      return { source: "local", data: null };
    }
    const { data } = await axiosInstance.get("/cover-letters");
    return { source: "api", data };
  },

  async create(letter) {
    if (!isBackendConfigured()) {
      return { source: "local", data: letter };
    }
    const { data } = await axiosInstance.post("/cover-letters", letter);
    return { source: "api", data };
  },

  async update(id, letter) {
    if (!isBackendConfigured()) {
      return { source: "local", data: letter };
    }
    const { data } = await axiosInstance.put(`/cover-letters/${id}`, letter);
    return { source: "api", data };
  },

  async remove(id) {
    if (!isBackendConfigured()) {
      return { source: "local", id };
    }
    await axiosInstance.delete(`/cover-letters/${id}`);
    return { source: "api", id };
  },
};
