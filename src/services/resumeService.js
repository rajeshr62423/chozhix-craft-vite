import axiosInstance, { isBackendConfigured } from "./axiosInstance";

export const resumeService = {
  async fetchAll() {
    if (!isBackendConfigured()) {
      return { source: "local", data: null };
    }
    const { data } = await axiosInstance.get("/resumes");
    return { source: "api", data };
  },

  async getById(id) {
    if (!isBackendConfigured()) {
      return { source: "local", data: null };
    }
    const { data } = await axiosInstance.get(`/resumes/${id}`);
    return { source: "api", data };
  },

  async create(resume) {
    if (!isBackendConfigured()) {
      return { source: "local", data: resume };
    }
    const { data } = await axiosInstance.post("/resumes", resume);
    return { source: "api", data };
  },

  async update(id, resume) {
    if (!isBackendConfigured()) {
      return { source: "local", data: resume };
    }
    const { data } = await axiosInstance.put(`/resumes/${id}`, resume);
    return { source: "api", data };
  },

  async remove(id) {
    if (!isBackendConfigured()) {
      return { source: "local", id };
    }
    await axiosInstance.delete(`/resumes/${id}`);
    return { source: "api", id };
  },
};
