import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { v4 as uuidv4 } from "uuid";
import { createSampleCoverLetter } from "../../constants/defaultData";
import { coverLetterService } from "../../services/coverLetterService";

export const fetchCoverLetters = createAsyncThunk("coverLetter/fetchAll", async (_, { rejectWithValue }) => {
  try {
    return await coverLetterService.fetchAll();
  } catch (err) {
    return rejectWithValue(err.message || "Failed to load cover letters");
  }
});

const initialSample = createSampleCoverLetter();

const coverLetterSlice = createSlice({
  name: "coverLetter",
  initialState: {
    items: [initialSample],
    activeId: initialSample.id,
    loading: false,
    error: null,
    lastSavedAt: initialSample.updatedAt,
  },
  reducers: {
    setActiveCoverLetter(state, action) {
      state.activeId = action.payload;
    },
    createCoverLetter(state, action) {
      const now = new Date().toISOString();
      const base = action.payload?.sourceResume;
      const newLetter = {
        id: uuidv4(),
        title: action.payload?.title || "Untitled Cover Letter",
        templateId: action.payload?.templateId || "modern",
        linkedResumeId: base?.id || "",
        senderName: base?.personal?.fullName || "",
        senderTitle: base?.personal?.title || "",
        senderEmail: base?.personal?.email || "",
        senderPhone: base?.personal?.phone || "",
        senderLocation: base?.personal?.location || "",
        date: now.slice(0, 10),
        recipientName: "",
        recipientTitle: "Hiring Manager",
        companyName: "",
        companyAddress: "",
        jobTitle: "",
        salutation: "Dear Hiring Manager,",
        body: "I am writing to express my interest in this position. My background and hands-on experience closely align with the responsibilities described in your posting.\n\nPlease feel free to reach out if you would like to discuss how my skills can contribute to your team.",
        closing: "Sincerely,",
        accentColor: "#1d4ed8",
        createdAt: now,
        updatedAt: now,
      };
      state.items.unshift(newLetter);
      state.activeId = newLetter.id;
      state.lastSavedAt = now;
    },
    updateCoverLetter(state, action) {
      const { id, changes } = action.payload;
      const idx = state.items.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const now = new Date().toISOString();
      state.items[idx] = { ...state.items[idx], ...changes, updatedAt: now };
      state.lastSavedAt = now;
    },
    deleteCoverLetter(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload);
      if (state.activeId === action.payload) {
        state.activeId = state.items[0]?.id || null;
      }
    },
    duplicateCoverLetter(state, action) {
      const source = state.items.find((item) => item.id === action.payload);
      if (!source) return;
      const now = new Date().toISOString();
      const copy = { ...source, id: uuidv4(), title: `${source.title} (Copy)`, createdAt: now, updatedAt: now };
      state.items.unshift(copy);
      state.activeId = copy.id;
    },
    importCoverLetters(state, action) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      incoming.forEach((letter) => {
        if (!letter?.id) return;
        const idx = state.items.findIndex((i) => i.id === letter.id);
        if (idx >= 0) state.items[idx] = letter;
        else state.items.unshift(letter);
      });
      if (!state.activeId && state.items[0]) {
        state.activeId = state.items[0].id;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCoverLetters.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCoverLetters.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload?.source === "api" && Array.isArray(action.payload.data)) {
          state.items = action.payload.data;
        }
      })
      .addCase(fetchCoverLetters.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setActiveCoverLetter,
  createCoverLetter,
  updateCoverLetter,
  deleteCoverLetter,
  duplicateCoverLetter,
  importCoverLetters,
} = coverLetterSlice.actions;

export default coverLetterSlice.reducer;
