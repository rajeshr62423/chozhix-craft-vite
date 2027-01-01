import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RESUME_TEMPLATES } from "../../constants";
import { templateService } from "../../services/templateService";

export const fetchTemplates = createAsyncThunk("templates/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const result = await templateService.fetchAll();
    return result.data;
  } catch (err) {
    return rejectWithValue(err.message || "Failed to load templates");
  }
});

const templateSlice = createSlice({
  name: "templates",
  initialState: {
    items: RESUME_TEMPLATES,
    selectedCategory: "All",
    loading: false,
    error: null,
  },
  reducers: {
    setSelectedCategory(state, action) {
      state.selectedCategory = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTemplates.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTemplates.fulfilled, (state, action) => {
        state.loading = false;
        if (Array.isArray(action.payload) && action.payload.length > 0) {
          state.items = action.payload;
        }
      })
      .addCase(fetchTemplates.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setSelectedCategory } = templateSlice.actions;
export default templateSlice.reducer;
