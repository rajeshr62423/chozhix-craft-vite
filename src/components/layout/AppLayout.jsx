import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Home,
  FileText,
  Plus,
  LayoutTemplate,
  Mail,
  Sparkles,
  ClipboardCheck,
  GitBranch,
  Settings,
  Menu,
  X,
  ChevronRight,
  User,
  ChevronDown,
  LogIn,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "../common/BrandLogo";
import { UserAvatar } from "../common/UIPrimitives";
import { signOutUser } from "../../features/auth/authSlice";
import { updateSettings } from "../../features/settings/settingsSlice";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: Home, end: true },
  { to: "/resumes", label: "My Resumes", icon: FileText },
  { to: "/versions", label: "Versions", icon: GitBranch },
  { to: "/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/cover-letters", label: "Cover Letters", icon: Mail },
  { to: "/ats-analyzer", label: "ATS Evaluator", icon: ClipboardCheck },
  { to: "/ai-assistant", label: "AI Assistant", icon: Sparkles },
  { to: "/settings", label: "Settings", icon: Settings },
];

function getBreadcrumbs(pathname) {
  if (pathname === "/") return [{ label: "Dashboard" }];
  if (pathname === "/resumes") return [{ label: "Home", to: "/" }, { label: "My Resumes" }];
  if (pathname === "/versions") return [{ label: "Home", to: "/" }, { label: "Versions & Exports" }];
  if (pathname === "/create") return [{ label: "Home", to: "/" }, { label: "Create Resume" }];
  if (pathname.startsWith("/editor/")) return [{ label: "My Resumes", to: "/resumes" }, { label: "Edit Resume" }];
  if (pathname === "/templates") return [{ label: "Home", to: "/" }, { label: "Templates" }];
  if (pathname === "/cover-letters") return [{ label: "Home", to: "/" }, { label: "Cover Letter Builder" }];
  if (pathname === "/ats-analyzer") return [{ label: "Home", to: "/" }, { label: "ATS Evaluator" }];
  if (pathname === "/ai-assistant") return [{ label: "Home", to: "/" }, { label: "AI Assistant" }];
  if (pathname === "/settings") return [{ label: "Home", to: "/" }, { label: "Settings" }];
  return [{ label: "Dashboard", to: "/" }];
}

export function AppLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const mainRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const settings = useSelector((state) => state.settings);
  const authUser = useSelector((state) => state.auth.user);
  const resumeCount = useSelector((state) => state.resume.resumes.length);
  const breadcrumbs = getBreadcrumbs(location.pathname);

  const displayName = authUser
    ? authUser.displayName || settings.userName || "User"
    : settings.userName || "Guest";
  const displayEmail = authUser
    ? authUser.email || ""
    : settings.userEmail || "Not signed in";

  return (
    <div className="relative flex h-[100dvh] overflow-hidden bg-[#F5F6F8] text-[#090909] print:h-auto print:overflow-visible">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#090909]/30 transition-opacity duration-[180ms] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — permanently fixed to viewport at 100dvh */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[244px] flex-col overflow-hidden border-r border-[#E5E5E5] bg-[#FFFFFF] transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#F0F0F2] px-4">
          <BrandLogo variant="dark" size="sm" />
          <button
            type="button"
            className="btn-icon lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="thin-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-[8px] px-3 py-2 text-[13px] font-semibold transition-colors duration-[180ms] ${
                        isActive
                          ? "bg-[#090909] text-[#FFFFFF]"
                          : "text-[#888888] hover:bg-[#F4F4F7] hover:text-[#090909]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                          <span>{item.label}</span>
                        </span>
                        {item.to === "/resumes" && (
                          <span
                            className={`rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold ${
                              isActive ? "bg-[#FFFFFF]/15 text-[#FFFFFF]" : "bg-[#F4F4F7] text-[#888888]"
                            }`}
                          >
                            {resumeCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-[#F0F0F2] p-3">
          <div className="rounded-[10px] border border-[#E5E5E5] bg-[#FBFBFB] p-3">
            <p className="text-[12px] font-semibold text-[#090909]">Local Persistence</p>
            <p className="mt-1 text-[11px] font-normal leading-relaxed text-[#888888]">
              Drafts are saved automatically inside your browser.
            </p>
          </div>
        </div>
      </aside>

      {/* Main area — offset by fixed sidebar width on desktop, scrolls independently */}
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col lg:pl-[244px] print:h-auto print:pl-0">
        <header className="no-print z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#E5E5E5] bg-[#FFFFFF] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="btn-icon lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.label}>
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#BCBCBC]" strokeWidth={1.75} />}
                  {crumb.to ? (
                    <Link to={crumb.to} className="truncate font-medium text-[#888888] transition-colors duration-[180ms] hover:text-[#090909]">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="truncate font-bold text-[#090909]">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Link to="/create" className="btn-primary hidden sm:inline-flex">
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>New Resume</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 rounded-[8px] border border-[#E5E5E5] bg-[#FFFFFF] px-2.5 py-1.5 text-[13px] transition-colors duration-[180ms] hover:border-[#C5C5C5] hover:bg-[#F4F4F7]"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <UserAvatar
                  src={authUser?.photoURL}
                  name={displayName}
                  email={displayEmail}
                  size="sm"
                />
                <span className="hidden max-w-[120px] truncate text-[12px] font-semibold text-[#090909] md:inline">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#888888]" strokeWidth={1.75} />
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div
                    role="menu"
                    className="absolute right-0 z-20 mt-2 w-60 rounded-[10px] border border-[#E5E5E5] bg-[#FFFFFF] py-1 shadow-md"
                  >
                    <div className="flex items-center gap-2.5 border-b border-[#F0F0F2] px-3 py-2.5">
                      <UserAvatar
                        src={authUser?.photoURL}
                        name={displayName}
                        email={displayEmail}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-[#090909]">{displayName}</p>
                        <p className="truncate text-[11px] font-normal text-[#888888]">{displayEmail}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/resumes");
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium text-[#090909] transition-colors duration-[180ms] hover:bg-[#F4F4F7]"
                    >
                      <FileText className="h-4 w-4 text-[#888888]" strokeWidth={1.75} />
                      My Resumes
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/settings");
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium text-[#090909] transition-colors duration-[180ms] hover:bg-[#F4F4F7]"
                    >
                      <User className="h-4 w-4 text-[#888888]" strokeWidth={1.75} />
                      Profile & Preferences
                    </button>
                    <div className="my-1 border-t border-[#F0F0F2]" />
                    {authUser ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setProfileOpen(false);
                          await dispatch(signOutUser());
                          dispatch(updateSettings({ userName: "Guest", userEmail: "" }));
                          navigate("/login");
                        }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium text-[#991b1b] transition-colors duration-[180ms] hover:bg-[#fef2f2]"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.75} />
                        Sign Out
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate("/login");
                        }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium text-[#888888] transition-colors duration-[180ms] hover:bg-[#F4F4F7] hover:text-[#090909]"
                      >
                        <LogIn className="h-4 w-4" strokeWidth={1.75} />
                        Sign In / Register
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main
          ref={mainRef}
          className="thin-scroll relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8 print:overflow-visible"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
