import { useDispatch, useSelector } from "react-redux";
import { createResume, duplicateResume, deleteResume, renameResume, setActiveResume } from "../features/resume/resumeSlice";
import { firestoreService } from "../services/firestoreService";

export function useResumes() {
  const dispatch = useDispatch();
  const resumeState = useSelector((state) => state.resume);
  const uid = useSelector((state) => state.auth.user?.uid || null);

  const removeResumeWithCloud = (resumeId) => {
    dispatch(deleteResume(resumeId));
    if (uid && firestoreService.isConfigured()) {
      firestoreService.deleteResume(uid, resumeId).catch(() => {});
    }
  };

  return {
    resumes: resumeState.resumes,
    activeResumeId: resumeState.activeResumeId,
    activeResume: resumeState.resumes.find((r) => r.id === resumeState.activeResumeId) || null,
    saveStatus: resumeState.saveStatus,
    dirty: resumeState.dirty,
    lastSavedAt: resumeState.lastSavedAt,
    loading: resumeState.loading,
    error: resumeState.error,
    createResume: (payload) => dispatch(createResume(payload)),
    duplicateResume: (id) => dispatch(duplicateResume(id)),
    renameResume: (id, title) => dispatch(renameResume({ id, title })),
    deleteResume: removeResumeWithCloud,
    setActiveResume: (id) => dispatch(setActiveResume(id)),
  };
}

export default useResumes;
