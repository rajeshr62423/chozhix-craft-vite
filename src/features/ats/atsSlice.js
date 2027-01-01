import { createSlice } from "@reduxjs/toolkit";

const MAX_HISTORY = 25;

const atsSlice = createSlice({
  name: "ats",
  initialState: {
    evaluations: [],
    activeEvaluationId: null,
  },
  reducers: {
    addEvaluation(state, action) {
      const report = action.payload;
      if (!report?.id) return;
      state.evaluations = [report, ...state.evaluations.filter((e) => e.id !== report.id)].slice(0, MAX_HISTORY);
      state.activeEvaluationId = report.id;
    },
    importEvaluations(state, action) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      if (!incoming.length) return;
      const byId = new Map();
      [...incoming, ...state.evaluations].forEach((ev) => {
        if (ev?.id && !byId.has(ev.id)) {
          byId.set(ev.id, ev);
        }
      });
      state.evaluations = [...byId.values()]
        .sort((a, b) => new Date(b.evaluatedAt || 0) - new Date(a.evaluatedAt || 0))
        .slice(0, MAX_HISTORY);
    },
    setActiveEvaluation(state, action) {
      state.activeEvaluationId = action.payload;
    },
    deleteEvaluation(state, action) {
      const id = action.payload;
      state.evaluations = state.evaluations.filter((e) => e.id !== id);
      if (state.activeEvaluationId === id) {
        state.activeEvaluationId = state.evaluations[0]?.id || null;
      }
    },
    clearEvaluations(state) {
      state.evaluations = [];
      state.activeEvaluationId = null;
    },
  },
});

export const {
  addEvaluation,
  importEvaluations,
  setActiveEvaluation,
  deleteEvaluation,
  clearEvaluations,
} = atsSlice.actions;

export default atsSlice.reducer;
