import axiosInstance, { isBackendConfigured } from "./axiosInstance";
import { RESUME_TEMPLATES } from "../constants";

export const templateService = {
  async fetchAll() {
    if (!isBackendConfigured()) {
      return { source: "local", data: RESUME_TEMPLATES };
    }
    const { data } = await axiosInstance.get("/templates");
    return { source: "api", data: Array.isArray(data) && data.length ? data : RESUME_TEMPLATES };
  },
};
