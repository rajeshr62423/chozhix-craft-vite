import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Loader2 } from "lucide-react";

/**
 * Route guard component for protected pages.
 * Enforces Firebase Authentication strictly when VITE_REQUIRE_AUTH="true",
 * while allowing existing local guest workspace mode by default so offline users never lose access.
 */
export function ProtectedRoute({ children, forceRequire = false }) {
  const location = useLocation();
  const { user, initialized, firebaseConfigured } = useSelector((state) => state.auth);
  const enforce = forceRequire || import.meta.env.VITE_REQUIRE_AUTH === "true";

  if (!enforce || !firebaseConfigured) return children;
  if (!initialized) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F5F6F8]">
        <Loader2 className="h-5 w-5 animate-spin text-[#090909]" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

export default ProtectedRoute;
