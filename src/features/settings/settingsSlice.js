import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  userName: "Aarav Mehta",
  userEmail: "aarav.mehta@example.com",
  defaultPageSize: "A4",
  defaultTemplateId: "modern-two-column",
  autoSaveEnabled: true,
  autoSaveIntervalSec: 3,
  apiBaseUrl: import.meta.env.VITE_API_URL || "",
  aiEndpoint: import.meta.env.VITE_AI_API_ENDPOINT || "/ai/assist",
  showTips: true,
};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    updateSettings(state, action) {
      Object.assign(state, action.payload);
      try {
        if (typeof action.payload.apiBaseUrl === "string") {
          if (action.payload.apiBaseUrl.trim()) {
            localStorage.setItem("resucraft_api_base_url", action.payload.apiBaseUrl.trim());
          } else {
            localStorage.removeItem("resucraft_api_base_url");
          }
        }
      } catch {
        // Ignore storage errors
      }
    },
    resetSettings() {
      try {
        localStorage.removeItem("resucraft_api_base_url");
      } catch {
        // Ignore storage errors
      }
      return initialState;
    },
  },
});

export const { updateSettings, resetSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
