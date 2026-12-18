import {
  Activity,
  BellRing,
  Send,
  BookOpen,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  FlaskConical,

} from "lucide-react";

import { useCallback, useEffect, useState } from "react";

import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import "../styles/super-admin.css";
import "../styles/super-admin-theme.css";


const controlNavigation = [
  {
    label: "Dashboard",
    path: "/super-admin",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "Users",
    path: "/super-admin/users",
    icon: Users,
  },
  {
    label: "Administrators",
    path: "/super-admin/admins",
    icon: ShieldCheck,
  },
  {
    label: "Applications",
    path: "/super-admin/applications",
    icon: ClipboardList,
  },
  {
    label: "Team Applications",
    path: "/super-admin/team-applications",
    icon: Users,
  },
  {
    label: "Request Log",
    path: "/super-admin/requests",
    icon: ClipboardList,
  },
  {
    label: "Password Requests",
    path: "/super-admin/password-requests",
    icon: KeyRound,
  },
  {
    label: "Security Alerts",
    path: "/super-admin/security-alerts",
    icon: BellRing,
  },
  {
    label: "Admin Announcements",
    path: "/super-admin/admin-announcements",
    icon: Send,
  },
  {
    label: "Feedback",
    path: "/super-admin/feedback",
    icon: MessageSquare,
  },
  {
    label: "Curriculum",
    path: "/super-admin/curriculum",
    icon: BookOpen,
  },
  {
    label: "Communities",
    path: "/super-admin/communities",
    icon: MessageSquare,
  },
  {
    label: "Tester Management",
    path: "/super-admin/testers",
    icon: FlaskConical,
  },
  {
    label: "Audit Logs",
    path: "/super-admin/audit",
    icon: ScrollText,
  },
];


const systemNavigation = [
  {
    label: "Settings",
    path: "/super-admin/settings",
    icon: Settings,
  },
];


export default function SuperAdminLayout() {
  const navigate = useNavigate();
  const [unattendedCount, setUnattendedCount] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [teamApplicationCount, setTeamApplicationCount] = useState(0);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const loadRequestCounts = useCallback(async () => {
    const token = localStorage.getItem("gradly_super_admin_token");
    if (!token) return;
    try {
      const root = ((import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").trim().replace(/\/+$/, "").replace(/\/api$/i, "")) + "/api";
      const headers = { Authorization: "Bearer " + token, Accept: "application/json" };
      const [response, grievanceResponse, teamApplicationsResponse] = await Promise.all([
        fetch(root + "/super-admin/platform-requests", { headers }),
        fetch(root + "/super-admin/enrollment-grievances", { headers }),
        fetch(root + "/super-admin/team-applications?status=PENDING", { headers }),
      ]);
      if (!response.ok) return;
      const [data, grievanceData, teamApplicationsData] = await Promise.all([
        response.json(),
        grievanceResponse.ok ? grievanceResponse.json() : Promise.resolve({ grievances: [] }),
        teamApplicationsResponse.ok ? teamApplicationsResponse.json() : Promise.resolve({ applications: [] }),
      ]);
      const openGrievances = (Array.isArray(grievanceData.grievances) ? grievanceData.grievances : []).filter((item: { status?: string }) => ["PENDING","IN_REVIEW","NEEDS_INFO"].includes(String(item.status || "").toUpperCase())).length;
      const pendingGrievances = (Array.isArray(grievanceData.grievances) ? grievanceData.grievances : []).filter((item: { status?: string }) => String(item.status || "").toUpperCase() === "PENDING").length;
      setUnattendedCount((Number(data.counts?.unattended) || 0) + openGrievances);
      setNewCount((Number(data.counts?.unacknowledged) || 0) + pendingGrievances);
      setTeamApplicationCount(Array.isArray(teamApplicationsData.applications) ? teamApplicationsData.applications.length : 0);
    } catch { /* Keep the last known badge count while offline. */ }
  }, []);
  useEffect(() => {
    // Restore workspace preferences before the first page interaction.
    const root = document.documentElement;
    const readPreference = (key: string, fallback: string) => {
      try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
    };
    const deviceDark = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const preference = readPreference("gradly_sa_theme", "light");
      const effectiveTheme = preference === "system" ? (deviceDark.matches ? "dark" : "light") : preference === "dark" ? "dark" : "light";
      root.dataset.saTheme = effectiveTheme;
      root.dataset.saThemePreference = preference;
      root.style.colorScheme = effectiveTheme;
    };
    applyTheme();
    deviceDark.addEventListener("change", applyTheme);
    window.addEventListener("gradly:appearance-updated", applyTheme);
    const palette = readPreference("gradly_sa_palette", "purple");
    const font = readPreference("gradly_sa_font", "system");
    const fontSize = readPreference("gradly_sa_font_size", "normal");
    const compact = readPreference("gradly_sa_compact_tables", "false") === "true";
    const reducedMotion = readPreference("gradly_sa_reduced_motion", "false") === "true";
    root.dataset.saPalette = palette === "green" ? "green" : "purple";
    root.dataset.saFont = font;
    root.dataset.saFontSize = fontSize;
    root.classList.toggle("sa-compact-tables", compact);
    root.classList.toggle("sa-reduced-motion", reducedMotion);
    return () => { deviceDark.removeEventListener("change", applyTheme); window.removeEventListener("gradly:appearance-updated", applyTheme); };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setWorkspaceOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    void loadRequestCounts();
    const timer = window.setInterval(() => void loadRequestCounts(), 20000);
    const refreshOnFocus = () => { if (document.visibilityState === "visible") void loadRequestCounts(); };
    window.addEventListener("focus", refreshOnFocus);
    window.addEventListener("gradly:request-counts-updated", refreshOnFocus);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refreshOnFocus); window.removeEventListener("gradly:request-counts-updated", refreshOnFocus); };
  }, [loadRequestCounts]);


  function handleLogout() {

    localStorage.removeItem(
      "gradly_super_admin_token"
    );

    navigate(
      "/super-admin/login",
      {
        replace: true,
      }
    );
  }


  return (
    <div className="super-admin-shell">

      {/* =====================================================
          TOP BAR
          ===================================================== */}

      <header className="super-admin-topbar">

        <div className="topbar-brand">

          <div className="brand-mark">
            G
          </div>

          <div className="brand-text">

            <div className="brand-name">
              GRADLY
            </div>

            <div className="brand-product">
              ECOSYSTEM
            </div>

          </div>

        </div>


        <div className="topbar-center">

          <span className="system-path">
            SYSTEM / SUPER ADMINISTRATION
          </span>

        </div>


        <button
          type="button"
          className="super-admin-workspace-toggle"
          aria-label={workspaceOpen ? "Close workspace navigation" : "Open workspace navigation"}
          aria-expanded={workspaceOpen}
          aria-controls="super-admin-navigation"
          onClick={() => setWorkspaceOpen((open) => !open)}
        >
          <Menu size={20} />
          <span>Workspace</span>
        </button>

        <div className="topbar-status">

          <span className="status-light" />

          <span>
            ONLINE
          </span>

        </div>

      </header>


      {/* =====================================================
          BODY
          ===================================================== */}

      <div className="super-admin-body">


        {/* ===================================================
            SIDEBAR
            =================================================== */}

        {workspaceOpen && <button type="button" className="super-admin-nav-backdrop" aria-label="Close navigation menu" onClick={() => setWorkspaceOpen(false)} />}
        <aside
          id="super-admin-navigation"
          className={`super-admin-sidebar${workspaceOpen ? " is-workspace-open" : ""}`}
          aria-label="Super Admin navigation"
        >


          <div className="sidebar-heading">
            CONTROL
          </div>


          <nav className="sidebar-navigation" aria-label="Control navigation">

            {controlNavigation.map(
              (item) => {

                const Icon =
                  item.icon;

                return (
                  <div className="sidebar-link-wrap" key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.end}
                      onClick={() => setWorkspaceOpen(false)}
                      className={({ isActive }) => `sidebar-link ${isActive ? "sidebar-link-active" : ""}`}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                      <span>{item.label}</span>
                      {item.path === "/super-admin/team-applications" && teamApplicationCount > 0 && (
                        <span className="sidebar-request-badge" title={teamApplicationCount + " pending Gradly Team applications"}>
                          {teamApplicationCount > 99 ? "99+" : teamApplicationCount}
                        </span>
                      )}
                      {item.path === "/super-admin/requests" && unattendedCount > 0 && (
                        <span className="sidebar-request-badge" title={unattendedCount + " unattended requests" + (newCount ? " · " + newCount + " unacknowledged" : "")}>
                          {unattendedCount > 99 ? "99+" : unattendedCount}
                        </span>
                      )}
                      <ChevronRight className="sidebar-arrow" size={14} strokeWidth={1.7} />
                    </NavLink>

                  </div>
                );

              }
            )}

          </nav>


          {/* =================================================
              SYSTEM
              ================================================= */}

          <div className="sidebar-heading sidebar-system-heading">
            SYSTEM
          </div>


          <nav className="sidebar-navigation" aria-label="System navigation">

            {systemNavigation.map(
              (item) => {

                const Icon =
                  item.icon;

                return (
                  <div className="sidebar-link-wrap" key={item.path}>
                    <NavLink to={item.path} onClick={() => setWorkspaceOpen(false)} className={({ isActive }) => `sidebar-link ${isActive ? "sidebar-link-active" : ""}`}>
                      <Icon size={17} strokeWidth={1.8} />
                      <span>{item.label}</span>
                      <ChevronRight className="sidebar-arrow" size={14} strokeWidth={1.7} />
                    </NavLink>

                  </div>
                );

              }
            )}

          </nav>


          {/* =================================================
              SPACER
              ================================================= */}

          <div className="sidebar-spacer" />


          {/* =================================================
              LOGOUT
              ================================================= */}

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >

            <LogOut
              size={17}
              strokeWidth={1.8}
            />

            <span>
              Logout
            </span>

          </button>


          {/* =================================================
              VERSION
              ================================================= */}

          <div className="sidebar-version">

            GRADLY ECOSYSTEM

            <br />

            ADMIN SYSTEM / V2

          </div>

        </aside>


        {/* ===================================================
            CONTENT
            =================================================== */}

        <main className="super-admin-content">


          {/* SYSTEM STRIP */}

          <div className="content-system-strip">

            <div className="content-system-left">

              <Activity
                size={15}
                strokeWidth={1.8}
              />

              <span>
                SYSTEM STATUS
              </span>

              <span className="system-status-value">
                NORMAL
              </span>

            </div>


            <div className="content-system-right">

              SUPER ADMIN

            </div>

          </div>


          {/* PAGE */}

          <div className="super-admin-page">

            <Outlet />

          </div>

        </main>

      </div>


      {/* =====================================================
          FOOTER
          ===================================================== */}

      <footer className="super-admin-footer">

        <span>
          GRADLY ECOSYSTEM
        </span>

        <span>
          INTERNAL ADMINISTRATION SYSTEM
        </span>

        <span>
          SECURE ENVIRONMENT
        </span>

      </footer>

    </div>
  );
}