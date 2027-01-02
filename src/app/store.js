import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { persistReducer, persistStore, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from "redux-persist";
import storage from "redux-persist/lib/storage";
import resumeReducer from "../features/resume/resumeSlice";
import templateReducer from "../features/templates/templateSlice";
import coverLetterReducer from "../features/coverLetter/coverLetterSlice";
import settingsReducer from "../features/settings/settingsSlice";
import authReducer from "../features/auth/authSlice";
import atsReducer from "../features/ats/atsSlice";
import versionsReducer from "../features/versions/versionsSlice";
import { purgeLegacySeedData } from "../utils/seedCleanup";

// Run one-time safe cleanup before redux-persist rehydrates cached legacy seed data
purgeLegacySeedData();

const resumePersistConfig = {
  key: "resucraft_resume",
  storage,
  blacklist: ["history", "loading", "error", "saveStatus", "dirty"],
};

const rootReducer = combineReducers({
  resume: persistReducer(resumePersistConfig, resumeReducer),
  templates: templateReducer,
  coverLetter: coverLetterReducer,
  settings: settingsReducer,
  auth: authReducer,
  ats: atsReducer,
  versions: versionsReducer,
});

const persistConfig = {
  key: "resucraft_root",
  version: 1,
  storage,
  whitelist: ["coverLetter", "settings", "ats", "versions"],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);
