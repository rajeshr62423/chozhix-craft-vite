import { createAsyncThunk } from "@reduxjs/toolkit";
import { resumeService } from "../../services/resumeService";

export const fetchResumes = createAsyncThunk("resume/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const result = await resumeService.fetchAll();
    return result;
  } catch (err) {
    return rejectWithValue(err.message || "Failed to load resumes");
  }
});

export const createResumeAsync = createAsyncThunk("resume/create", async (resumeData, { rejectWithValue }) => {
  try {
    const result = await resumeService.create(resumeData);
    return result.data || resumeData;
  } catch (err) {
    return rejectWithValue(err.message || "Failed to create resume");
  }
});

export const saveResumeAsync = createAsyncThunk("resume/save", async (resumeData, { rejectWithValue }) => {
  try {
    const payload = { ...resumeData, updatedAt: new Date().toISOString() };
    await resumeService.update(payload.id, payload);
    return payload;
  } catch (err) {
    return rejectWithValue(err.message || "Failed to save resume");
  }
});

export const deleteResumeAsync = createAsyncThunk("resume/delete", async (id, { rejectWithValue }) => {
  try {
    await resumeService.remove(id);
    return id;
  } catch (err) {
    return rejectWithValue(err.message || "Failed to delete resume");
  }
});
