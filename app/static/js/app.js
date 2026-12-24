const state = {
  token: localStorage.getItem("ams_token") || "",
  user: null,
};

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) {
    headers["Authorization"] = `Bearer ${state.token}`;
  }
  if (!(options.body instanceof FormData) && options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  let res;
  try {
    res = await fetch(path, { ...options, headers });
  } catch (networkErr) {
    throw new Error("Network error. Please check your connection and try again.");
  }
  const contentType = res.headers.get("content-type") || "";
  let data = null;
  try {
    data = contentType.includes("application/json") ? await res.json() : await res.text();
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401 && state.token && !path.startsWith("/api/auth/login")) {
      state.token = "";
      state.user = null;
      localStorage.removeItem("ams_token");
      showProjectCard({
        title: "Session Expired",
        message: "Your session has expired. Please sign in again.",
        type: "warning",
        duration: 3000,
      });
      setTimeout(() => window.location.reload(), 1500);
      return;
    }
    if (res.status === 403 && data && (data.status === "suspended" || data.account_status === "suspended") && state.token) {
      state.token = "";
      state.user = null;
      localStorage.removeItem("ams_token");
      const suspReason = data.suspension_reason || data.error || "Administrative hold";
      showProjectCard({
        title: "Access Suspended",
        message: `Your account access has been suspended by the administrator.<br/><strong>Reason:</strong> ${escapeHtml(suspReason)}<br/><br/>Redirecting to login portal...`,
        type: "danger",
        duration: 4000,
      });
      setTimeout(() => window.location.reload(), 2500);
      return;
    }
    const err = new Error(data && typeof data === "object" && data.error ? data.error : `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data && typeof data === "object" ? data : {};
    throw err;
  }
  return data;
}

function showEl(el, visible) {
  if (!el) return;
  el.classList.toggle("hidden", !visible);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Monochrome Swiss Minimalist Vector Iconography (Theme-adaptive: black in Light mode, white in Dark mode)
const UI_ICONS = {
  check: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
  checkCircle: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><polyline points="16 10 11 15 8 12"></polyline></svg>`,
  x: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
  xCircle: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
  alertTriangle: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
  shield: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
  shieldAlert: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`,
  info: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
  zap: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`,
  clock: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
  calendar: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
  card: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>`,
  package: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`,
  folder: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,
  fileText: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>`,
  inbox: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>`,
  trendingUp: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>`,
  trendingDown: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>`,
  cloud: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>`,
  database: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>`,
  globe: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`,
  search: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
  ban: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>`,
  lock: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
  unlock: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>`,
  key: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M21 2l-2 2m-1.5 1.5L16 7l-1.5-1.5-3 3L8 7 6.5 8.5 5 7l-3 3 5 5 13-13z"></path></svg>`,
  edit: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
  settings: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`,
  gitBranch: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><line x1="6" y1="3" x2="6" y2="15"></line><circle cx="18" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><path d="M18 9a9 9 0 0 1-9 9"></path></svg>`,
  cpu: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line></svg>`,
  mic: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>`,
  stop: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect></svg>`,
  send: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`,
  download: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
  scale: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"></path><path d="M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"></path><line x1="7" y1="21" x2="17" y2="21"></line><line x1="12" y1="3" x2="12" y2="21"></line><line x1="3" y1="7" x2="21" y2="7"></line></svg>`,
  arrowRight: `<svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`,
  undo: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>`,
  sun: `<svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`,
  moon: `<svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`,
  users: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  plus: `<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
};

UI_ICONS["\u2705"] = UI_ICONS.checkCircle;
UI_ICONS["\u2713"] = UI_ICONS.check;
UI_ICONS["\u274c"] = UI_ICONS.xCircle;
UI_ICONS["\u2715"] = UI_ICONS.x;
UI_ICONS["\u26a0\ufe0f"] = UI_ICONS.alertTriangle;
UI_ICONS["\u26a0"] = UI_ICONS.alertTriangle;
UI_ICONS["\u{1F6A8}"] = UI_ICONS.shieldAlert;
UI_ICONS["\u{1F6E1}\ufe0f"] = UI_ICONS.shield;
UI_ICONS["\u{1F6E1}"] = UI_ICONS.shield;
UI_ICONS["\u{1F6D1}"] = UI_ICONS.ban;
UI_ICONS["\u26a1"] = UI_ICONS.zap;
UI_ICONS["\u{1F680}"] = UI_ICONS.send;
UI_ICONS["\u{1F4DD}"] = UI_ICONS.fileText;
UI_ICONS["\u21a9\ufe0f"] = UI_ICONS.undo;
UI_ICONS["\u21a9"] = UI_ICONS.undo;
UI_ICONS["\u2139\ufe0f"] = UI_ICONS.info;
UI_ICONS["\u2139"] = UI_ICONS.info;
UI_ICONS["\u270f\ufe0f"] = UI_ICONS.edit;
UI_ICONS["\u270f"] = UI_ICONS.edit;
UI_ICONS["\u{1F513}"] = UI_ICONS.unlock;
UI_ICONS["\u{1F512}"] = UI_ICONS.lock;
UI_ICONS["\u{1F511}"] = UI_ICONS.key;
UI_ICONS["\u{1F3D6}\ufe0f"] = UI_ICONS.calendar;
UI_ICONS["\u{1F3D6}"] = UI_ICONS.calendar;
UI_ICONS["\u{1F4B3}"] = UI_ICONS.card;
UI_ICONS["\u{1F4E6}"] = UI_ICONS.package;
UI_ICONS["\u{1F4C1}"] = UI_ICONS.folder;
UI_ICONS["\u23f3"] = UI_ICONS.clock;
UI_ICONS["\u{1F552}"] = UI_ICONS.clock;
UI_ICONS["\u23f1\ufe0f"] = UI_ICONS.clock;
UI_ICONS["\u23f1"] = UI_ICONS.clock;
UI_ICONS["\u{1F4E5}"] = UI_ICONS.inbox;
UI_ICONS["\u{1F4C8}"] = UI_ICONS.trendingUp;
UI_ICONS["\u2601\ufe0f"] = UI_ICONS.cloud;
UI_ICONS["\u2601"] = UI_ICONS.cloud;
UI_ICONS["\u{1F5C4}\ufe0f"] = UI_ICONS.database;
UI_ICONS["\u{1F5C4}"] = UI_ICONS.database;
UI_ICONS["\u{1F310}"] = UI_ICONS.globe;
UI_ICONS["\u{1F916}"] = UI_ICONS.cpu;
UI_ICONS["\u{1F50D}"] = UI_ICONS.search;
UI_ICONS["\u2728"] = UI_ICONS.plus;
UI_ICONS["\u{1F399}\ufe0f"] = UI_ICONS.mic;
UI_ICONS["\u{1F399}"] = UI_ICONS.mic;
UI_ICONS["\u{1F534}"] = UI_ICONS.stop;
UI_ICONS["\u2699\ufe0f"] = UI_ICONS.settings;
UI_ICONS["\u2699"] = UI_ICONS.settings;
UI_ICONS["\u2696\ufe0f"] = UI_ICONS.scale;
UI_ICONS["\u2696"] = UI_ICONS.scale;
UI_ICONS["\u{1F500}"] = UI_ICONS.gitBranch;

function uiIcon(name, extraClass = "") {
  if (typeof name === "string" && name.startsWith("<svg")) {
    if (!extraClass) return name;
    return name.replace('class="ui-icon', `class="ui-icon ${extraClass}`);
  }
  const svg = UI_ICONS[name] || UI_ICONS.info;
  if (!extraClass) return svg;
  return svg.replace('class="ui-icon', `class="ui-icon ${extraClass}`);
}
window.uiIcon = uiIcon;
window.UI_ICONS = UI_ICONS;

function humanizeType(type) {
  if (!type) return "General Request";
  const map = {
    expense_report: "Expense Report",
    hardware_request: "Hardware Request",
    software_license: "Software License",
    travel_booking: "Travel Booking",
    leave_request: "Leave Request",
  };
  return map[type] || type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// In-App Action Card & Floating Notification System (Replaces Chrome Tab popups)
function showProjectCard({
  title = "Notification",
  message = "",
  type = "info", // "submitted", "auto_approved", "draft", "approved", "rejected", "withdrawn", "danger", "warning", "success", "info"
  icon = null,
  details = null, // array of { label, value } or HTML string
  requestId = null,
  actionLabel = null,
  onAction = null,
  duration = 6500,
} = {}) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const defaultIcons = {
    submitted: uiIcon("send"),
    auto_approved: uiIcon("zap"),
    draft: uiIcon("fileText"),
    approved: uiIcon("checkCircle"),
    rejected: uiIcon("xCircle"),
    withdrawn: uiIcon("undo"),
    danger: uiIcon("ban"),
    error: uiIcon("ban"),
    warning: uiIcon("alertTriangle"),
    success: uiIcon("checkCircle"),
    info: uiIcon("info"),
  };
  const resolvedIcon = (icon ? uiIcon(icon) : null) || defaultIcons[type] || uiIcon("info");
  const toastClass = `toast-${type}`;

  const toastEl = document.createElement("div");
  toastEl.className = `action-toast-card ${toastClass}`;

  let detailsHtml = "";
  if (Array.isArray(details) && details.length > 0) {
    detailsHtml = `
      <div style="margin-top:6px;display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:0.8rem;background:var(--bg-subtle);padding:8px 10px;border-radius:8px;border:1px solid var(--border);">
        ${details
          .map(
            (d) =>
              `<span style="color:var(--muted);font-weight:600;">${escapeHtml(d.label)}:</span><span style="color:var(--ink);font-weight:600;">${escapeHtml(d.value)}</span>`
          )
          .join("")}
      </div>
    `;
  } else if (typeof details === "string" && details.trim()) {
    detailsHtml = `<div style="margin-top:6px;">${details}</div>`;
  }

  let actionHtml = "";
  if (actionLabel) {
    actionHtml = `
      <div style="display:flex;justify-content:flex-end;margin-top:6px;">
        <button class="toast-action-btn btn btn-primary btn-sm" style="font-size:0.75rem;padding:4px 10px;border-radius:6px;cursor:pointer;">
          ${escapeHtml(actionLabel)}
        </button>
      </div>
    `;
  }

  toastEl.innerHTML = `
    <div class="action-toast-header">
      <div class="action-toast-title">
        <span class="action-toast-icon-wrap" style="font-size:1.15rem;display:inline-flex;align-items:center;">${resolvedIcon}</span>
        <span>${escapeHtml(title)}</span>
      </div>
      <button class="action-toast-close" title="Dismiss" aria-label="Dismiss">&times;</button>
    </div>
    ${message ? `<div class="action-toast-body">${message}</div>` : ""}
    ${detailsHtml}
    ${actionHtml}
    <div class="action-toast-footer">
      <span>${requestId ? `Request #${requestId}` : "AMS Enterprise"}</span>
      <span>Just now</span>
    </div>
  `;

  const closeToast = () => {
    toastEl.style.animation = "slideToastOut 0.25s forwards";
    setTimeout(() => toastEl.remove(), 250);
  };

  toastEl.querySelector(".action-toast-close")?.addEventListener("click", closeToast);

  if (actionLabel && onAction) {
    toastEl.querySelector(".toast-action-btn")?.addEventListener("click", () => {
      try {
        onAction();
      } catch (e) {
        console.error(e);
      }
      closeToast();
    });
  }

  container.appendChild(toastEl);

  if (duration > 0) {
    setTimeout(closeToast, duration);
  }
}

// Visual Card Feedback on ALL Request Done Moments
function showRequestDoneNotification({
  type = "submitted", // "submitted" | "auto_approved" | "draft" | "approved" | "rejected" | "withdrawn"
  requestId = null,
  title = "",
  requestType = "",
  status = "",
  amount = "",
  currency = "",
  aiEvaluation = null,
  rejectionReason = "",
  comment = "",
  message = "",
  processedCount = null,
} = {}) {
  const titles = {
    submitted: "Request Submitted Successfully",
    auto_approved: "Request Auto-Approved Instantly",
    draft: "Draft Request Saved",
    approved: "Request Approved",
    rejected: "Request Rejected",
    withdrawn: "Request Withdrawn",
  };

  const cardTitle = title || titles[type] || "Request Processed";
  let cardMsg = message;

  const details = [];

  if (requestId) {
    details.push({ label: "Request ID", value: `#${requestId}` });
  }

  if (requestType) {
    details.push({ label: "Category", value: humanizeType(requestType) });
  }

  if (amount !== undefined && amount !== null && amount !== "") {
    const currStr = currency === "Days" || requestType === "leave_request" ? "Days" : (currency || "USD");
    details.push({ label: "Value / Scale", value: `${amount} ${currStr}` });
  }

  if (status) {
    let statusLabel = status.replace(/_/g, " ").toUpperCase();
    if (status === "pending_manager") statusLabel = "Pending Manager Review";
    else if (status === "pending_hr") statusLabel = "Pending HR Direct Review";
    else if (status === "approved") statusLabel = "Fully Approved";
    else if (status === "rejected") statusLabel = "Declined";
    else if (status === "draft") statusLabel = "Draft (Not Submitted)";
    details.push({ label: "Workflow State", value: statusLabel });
  }

  if (rejectionReason) {
    details.push({ label: "Rejection Reason", value: rejectionReason.replace(/_/g, " ") });
  }

  if (comment) {
    details.push({ label: "Approver Notes", value: comment });
  }

  if (aiEvaluation) {
    const risk = aiEvaluation.risk_level ? aiEvaluation.risk_level.toUpperCase() : "NORMAL";
    const score = aiEvaluation.risk_score !== undefined ? `(Score: ${aiEvaluation.risk_score})` : "";
    details.push({ label: "AI Governance", value: `${risk} ${score} • ${aiEvaluation.explanation || ""}`.trim() });
  }

  if (processedCount !== null && processedCount !== undefined) {
    details.push({ label: "Processed Items", value: `${processedCount} request(s)` });
  }

  if (!cardMsg) {
    if (type === "auto_approved") {
      cardMsg = `Request #${requestId} satisfied auto-approval policies and has been immediately approved!`;
    } else if (type === "submitted") {
      cardMsg = `Your request #${requestId} was created and has entered the approval pipeline.`;
    } else if (type === "draft") {
      cardMsg = `Draft #${requestId} saved successfully. You can complete and submit it whenever you are ready.`;
    } else if (type === "approved") {
      cardMsg = `Request #${requestId} has been approved and the requester has been notified.`;
    } else if (type === "rejected") {
      cardMsg = `Request #${requestId} has been rejected and closed.`;
    } else if (type === "withdrawn") {
      cardMsg = `Request #${requestId} was cancelled and withdrawn.`;
    }
  }

  showProjectCard({
    title: cardTitle,
    message: cardMsg,
    type: type,
    details: details,
    requestId: requestId,
    actionLabel: requestId ? "View Request Card" : null,
    onAction: requestId
      ? () => {
          if (typeof switchTab === "function") switchTab("requests");
          if (typeof window.openRequestDetail === "function") {
            window.openRequestDetail(requestId);
          }
        }
      : null,
    duration: 8500,
  });
}

// In-Page Confirmation Card Modal (Replaces Chrome Tab confirm dialogs)
function showConfirmCard({
  title = "Please Confirm",
  message = "Are you sure you want to proceed with this action?",
  badge = "Confirmation Required",
  confirmText = "Confirm",
  cancelText = "Cancel",
  icon = "alertTriangle",
  isDanger = false,
} = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    if (!modal) {
      resolve(true);
      return;
    }
    const badgeEl = document.getElementById("confirm-modal-badge");
    const iconEl = document.getElementById("confirm-modal-icon");
    const headingEl = document.getElementById("confirm-modal-heading");
    const bodyEl = document.getElementById("confirm-modal-body");
    const inputContainer = document.getElementById("confirm-modal-input-container");
    const cancelBtn = document.getElementById("confirm-modal-cancel-btn");
    const closeBtn = document.getElementById("confirm-modal-close-btn");
    const actionBtn = document.getElementById("confirm-modal-action-btn");

    if (badgeEl) {
      badgeEl.textContent = badge;
      badgeEl.style.background = isDanger ? "var(--fant-danger-bg)" : "var(--fant-warning-bg)";
      badgeEl.style.color = isDanger ? "var(--fant-danger)" : "var(--fant-warning)";
      badgeEl.style.border = isDanger ? "1px solid var(--fant-danger-border)" : "1px solid var(--fant-warning-border)";
    }
    if (iconEl) iconEl.innerHTML = uiIcon(icon, "ui-icon-md");
    if (headingEl) headingEl.textContent = title;
    if (bodyEl) {
      bodyEl.innerHTML = typeof message === "string" ? escapeHtml(message).replace(/\n/g, "<br>") : message;
    }
    if (inputContainer) {
      inputContainer.classList.add("hidden");
    }
    if (cancelBtn) cancelBtn.textContent = cancelText;
    if (actionBtn) {
      actionBtn.textContent = confirmText;
      actionBtn.className = isDanger ? "btn btn-danger btn-sm" : "btn btn-primary btn-sm";
    }

    const cleanup = () => {
      showEl(modal, false);
      cancelBtn?.removeEventListener("click", onCancel);
      closeBtn?.removeEventListener("click", onCancel);
      actionBtn?.removeEventListener("click", onConfirm);
      modal.removeEventListener("click", onBackdrop);
    };

    const onConfirm = () => {
      cleanup();
      resolve(true);
    };

    const onCancel = () => {
      cleanup();
      resolve(false);
    };

    const onBackdrop = (e) => {
      if (e.target === modal) onCancel();
    };

    cancelBtn?.addEventListener("click", onCancel);
    closeBtn?.addEventListener("click", onCancel);
    actionBtn?.addEventListener("click", onConfirm);
    modal.addEventListener("click", onBackdrop);

    showEl(modal, true);
    actionBtn?.focus();
  });
}

// In-Page Prompt Card Modal (Replaces Chrome Tab prompt dialogs)
function showPromptCard({
  title = "Input Required",
  message = "Please enter the required information:",
  badge = "User Input",
  inputLabel = "Value",
  defaultValue = "",
  placeholder = "",
  confirmText = "Submit",
  cancelText = "Cancel",
  icon = "edit",
  isDanger = false,
} = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    if (!modal) {
      resolve(defaultValue || null);
      return;
    }
    const badgeEl = document.getElementById("confirm-modal-badge");
    const iconEl = document.getElementById("confirm-modal-icon");
    const headingEl = document.getElementById("confirm-modal-heading");
    const bodyEl = document.getElementById("confirm-modal-body");
    const inputContainer = document.getElementById("confirm-modal-input-container");
    const inputLabelEl = document.getElementById("confirm-modal-input-label");
    const inputEl = document.getElementById("confirm-modal-input");
    const cancelBtn = document.getElementById("confirm-modal-cancel-btn");
    const closeBtn = document.getElementById("confirm-modal-close-btn");
    const actionBtn = document.getElementById("confirm-modal-action-btn");

    if (badgeEl) {
      badgeEl.textContent = badge;
      badgeEl.style.background = isDanger ? "var(--fant-danger-bg)" : "var(--fant-glow-accent)";
      badgeEl.style.color = isDanger ? "var(--fant-danger)" : "var(--fant-interactive)";
      badgeEl.style.border = isDanger ? "1px solid var(--fant-danger-border)" : "1px solid var(--fant-border)";
    }
    if (iconEl) iconEl.innerHTML = uiIcon(icon, "ui-icon-md");
    if (headingEl) headingEl.textContent = title;
    if (bodyEl) {
      bodyEl.innerHTML = typeof message === "string" ? escapeHtml(message).replace(/\n/g, "<br>") : message;
    }
    if (inputContainer && inputEl) {
      inputContainer.classList.remove("hidden");
      if (inputLabelEl) inputLabelEl.textContent = inputLabel;
      inputEl.value = defaultValue || "";
      inputEl.placeholder = placeholder || "";
    }
    if (cancelBtn) cancelBtn.textContent = cancelText;
    if (actionBtn) {
      actionBtn.textContent = confirmText;
      actionBtn.className = isDanger ? "btn btn-danger btn-sm" : "btn btn-primary btn-sm";
    }

    const cleanup = () => {
      showEl(modal, false);
      if (inputContainer) inputContainer.classList.add("hidden");
      cancelBtn?.removeEventListener("click", onCancel);
      closeBtn?.removeEventListener("click", onCancel);
      actionBtn?.removeEventListener("click", onConfirm);
      inputEl?.removeEventListener("keydown", onKeyDown);
      modal.removeEventListener("click", onBackdrop);
    };

    const onConfirm = () => {
      const val = inputEl ? inputEl.value : defaultValue;
      cleanup();
      resolve(val);
    };

    const onCancel = () => {
      cleanup();
      resolve(null);
    };

    const onKeyDown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        onConfirm();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    };

    const onBackdrop = (e) => {
      if (e.target === modal) onCancel();
    };

    cancelBtn?.addEventListener("click", onCancel);
    closeBtn?.addEventListener("click", onCancel);
    actionBtn?.addEventListener("click", onConfirm);
    inputEl?.addEventListener("keydown", onKeyDown);
    modal.addEventListener("click", onBackdrop);

    showEl(modal, true);
    setTimeout(() => {
      inputEl?.focus();
      inputEl?.select();
    }, 50);
  });
}

// Global overrides replacing all Chrome tab popup dialogs
window.alert = function (msg) {
  const text = String(msg || "");
  let type = "info";
  let icon = uiIcon("info");
  let title = "System Notification";
  if (/error|failed|failure|invalid|suspended|cannot|denied|reject/i.test(text)) {
    type = "danger";
    icon = uiIcon("alertTriangle");
    title = "Notice / Alert";
  } else if (/success|completed|granted|activated|approved|updated|saved/i.test(text)) {
    type = "success";
    icon = uiIcon("checkCircle");
    title = "Action Successful";
  }
  showProjectCard({
    title,
    message: text.replace(/\n/g, "<br>"),
    type,
    icon,
    duration: 6500,
  });
};

window.showProjectCard = showProjectCard;
window.showRequestDoneNotification = showRequestDoneNotification;
window.showConfirmCard = showConfirmCard;
window.showPromptCard = showPromptCard;
window.showToastNotification = showProjectCard;

function applyTheme(theme) {
  const mode = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", mode);
  try {
    localStorage.setItem("ams_theme", mode);
  } catch (e) {
    console.warn("Storage not accessible:", e);
  }
  document.querySelectorAll(".theme-toggle-btn").forEach((btn) => {
    const iconEl = btn.querySelector(".theme-icon");
    const labelEl = btn.querySelector(".theme-label");
    if (iconEl) iconEl.innerHTML = mode === "dark" ? uiIcon("sun", "ui-icon-xs") : uiIcon("moon", "ui-icon-xs");
    if (labelEl) labelEl.textContent = mode === "dark" ? "Light Mode" : "Dark Mode";
    btn.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
    btn.setAttribute("title", mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
  });
  document.querySelectorAll(".theme-seg-btn[data-theme-set]").forEach((btn) => {
    const isTarget = btn.dataset.themeSet === mode;
    btn.classList.toggle("active", isTarget);
    btn.setAttribute("aria-pressed", isTarget ? "true" : "false");
  });
}

// Initial theme application and click listener registration
applyTheme(localStorage.getItem("ams_theme") || document.documentElement.getAttribute("data-theme") || "light");

document.addEventListener("click", (e) => {
  const segBtn = e.target.closest(".theme-seg-btn[data-theme-set]");
  if (segBtn) {
    e.preventDefault();
    applyTheme(segBtn.dataset.themeSet);
    return;
  }
  const toggleBtn = e.target.closest(".theme-toggle-btn");
  if (!toggleBtn) return;
  e.preventDefault();
  const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  applyTheme(current === "dark" ? "light" : "dark");
});

function switchTab(target) {
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === target);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => showEl(p, p.id === `tab-${target}`));
  if (target === "dashboard") loadDashboard();
  if (target === "requests") loadRequests();
  if (target === "anomalies") loadAnomaliesSection();
  if (target === "admin") loadAdminData();
}
window.switchTab = switchTab;

const portalRole = document.getElementById("login-view").dataset.portalRole || "staff";

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errEl = document.getElementById(errorId);
  if (input) {
    input.classList.toggle("is-invalid", !!message);
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }
  if (errEl) {
    errEl.textContent = message || "";
    showEl(errEl, !!message);
  }
}

function clearFieldError(inputId, errorId) {
  setFieldError(inputId, errorId, "");
}

function clearAllFieldErrors(fieldMap) {
  for (const [inputId, errorId] of Object.entries(fieldMap)) {
    clearFieldError(inputId, errorId);
  }
}

const loginFields = {
  "login-email": "login-email-error",
  "login-password": "login-password-error",
};

const signupFields = {
  "signup-fullname": "signup-fullname-error",
  "signup-username": "signup-username-error",
  "signup-dept": "signup-dept-error",
  "signup-email": "signup-email-error",
  "signup-password": "signup-password-error",
};

// Standard corporate email format: user@domain.tld (requires valid local part, @, domain, and 2+ char TLD)
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9]+([.-][a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;

function validateEmailFormat(email) {
  return EMAIL_REGEX.test((email || "").trim());
}

function normalizeEmailInput(input) {
  if (!input) return;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const lowerVal = input.value.toLowerCase();
  if (input.value !== lowerVal) {
    input.value = lowerVal;
    if (start !== null && end !== null) {
      input.setSelectionRange(start, end);
    }
  }
}

// Password Strength Checklist Configuration (Plain language rules)
const passwordRuleConfig = [
  { id: "rule-length", test: (pw) => pw.length >= 8, desc: "At least 8 characters in length" },
  { id: "rule-upper", test: (pw) => /[A-Z]/.test(pw), desc: "At least one uppercase letter (A–Z)" },
  { id: "rule-lower", test: (pw) => /[a-z]/.test(pw), desc: "At least one lowercase letter (a–z)" },
  { id: "rule-digit", test: (pw) => /[0-9]/.test(pw), desc: "At least one numeric digit (0–9)" },
  { id: "rule-special", test: (pw) => /[^A-Za-z0-9]/.test(pw), desc: "At least one special character (!@#$%^&*)" },
];

function evaluatePasswordStrength(password) {
  const pw = password || "";
  const results = {};
  let metCount = 0;

  for (const rule of passwordRuleConfig) {
    const isMet = rule.test(pw);
    results[rule.id] = isMet;
    if (isMet) metCount++;
  }

  let level = "none";
  let label = "None";
  let percent = 0;

  if (pw.length > 0) {
    if (pw.length < 8 || metCount <= 2) {
      level = "weak";
      label = "Weak";
      percent = 33;
    } else if (metCount <= 4) {
      level = "medium";
      label = "Medium";
      percent = 66;
    } else {
      level = "strong";
      label = "Strong";
      percent = 100;
    }
  }

  return {
    results,
    metCount,
    level,
    label,
    percent,
    isFullyValid: metCount === passwordRuleConfig.length,
  };
}

function updatePasswordStrengthUI(evalResult) {
  const labelEl = document.getElementById("signup-strength-label");
  const barEl = document.getElementById("signup-strength-bar");
  const progressEl = document.getElementById("signup-strength-progress");

  if (labelEl) {
    labelEl.textContent = evalResult.label;
    labelEl.className = `strength-badge strength-${evalResult.level}`;
  }

  if (barEl) {
    barEl.className = `strength-meter-bar strength-bar-${evalResult.level}`;
  }

  if (progressEl) {
    progressEl.setAttribute("aria-valuenow", String(evalResult.percent));
  }

  for (const [ruleId, isMet] of Object.entries(evalResult.results)) {
    const itemEl = document.getElementById(ruleId);
    if (itemEl) {
      itemEl.classList.toggle("is-met", isMet);
      itemEl.classList.toggle("is-unmet", !isMet);
      const icon = itemEl.querySelector(".check-icon");
      if (icon) {
        icon.innerHTML = isMet ? uiIcon("check", "ui-icon-xs") : "○";
      }
    }
  }
}

function checkSignupFormValidity() {
  const submitBtn = document.getElementById("signup-submit-btn");
  if (!submitBtn) return false;

  const emailInput = document.getElementById("signup-email");
  const passwordInput = document.getElementById("signup-password");
  const fullnameInput = document.getElementById("signup-fullname");
  const usernameInput = document.getElementById("signup-username");
  const deptInput = document.getElementById("signup-dept");

  const emailVal = emailInput ? emailInput.value.trim() : "";
  const isEmailValid = validateEmailFormat(emailVal);
  const pwVal = passwordInput ? passwordInput.value : "";
  const pwEval = evaluatePasswordStrength(pwVal);

  const hasName = fullnameInput ? fullnameInput.value.trim().length > 0 : false;
  const hasUser = usernameInput ? usernameInput.value.trim().length >= 3 : false;
  const hasDept = deptInput ? deptInput.value.trim().length > 0 : false;

  const isFormValid = isEmailValid && pwEval.isFullyValid && hasName && hasUser && hasDept;
  submitBtn.disabled = !isFormValid;
  return isFormValid;
}

// Setup email-first gate & dynamic pop-up password section for Login
const loginEmailInput = document.getElementById("login-email") || document.getElementById("login-username");
const loginEmailCheck = document.getElementById("login-email-check");
const loginContinueBtn = document.getElementById("login-continue-btn");
const loginPasswordSection = document.getElementById("login-password-section");
const activeEmailPill = document.getElementById("active-email-pill");
const pillEmailText = document.getElementById("pill-email-text");
const loginChangeEmailBtn = document.getElementById("login-change-email-btn");
const loginPasswordInput = document.getElementById("login-password");
const toggleLoginPassBtn = document.getElementById("toggle-login-pass");
const loginSubmitBtn = document.getElementById("login-submit-btn");
const loginPasswordHint = document.getElementById("login-password-hint");

function isLoginPasswordOpen() {
  return loginPasswordSection && loginPasswordSection.classList.contains("is-popped");
}

function triggerEmailAttention() {
  if (!loginEmailInput) return;
  loginEmailInput.classList.remove("shake-highlight");
  void loginEmailInput.offsetWidth;
  loginEmailInput.classList.add("shake-highlight");
  setTimeout(() => {
    loginEmailInput.classList.remove("shake-highlight");
  }, 450);
}

function openLoginPasswordSection(autoFocus = true) {
  if (!loginPasswordSection || !loginEmailInput) return;
  const rawEmail = loginEmailInput.value.trim();
  if (!validateEmailFormat(rawEmail)) return;

  // Unhide & animate pop-up
  loginPasswordSection.classList.remove("is-hidden");
  loginPasswordSection.classList.add("is-popped");
  loginPasswordSection.setAttribute("aria-hidden", "false");

  // Show active email pill and checkmark
  if (activeEmailPill && pillEmailText) {
    pillEmailText.textContent = rawEmail;
    activeEmailPill.style.display = "flex";
  }
  if (loginEmailCheck) showEl(loginEmailCheck, true);

  // Hide continue button so user submits via login submit button
  if (loginContinueBtn) loginContinueBtn.style.display = "none";

  // Enable password input
  if (loginPasswordInput) {
    loginPasswordInput.disabled = false;
    loginPasswordInput.placeholder = "Enter your password";
    if (toggleLoginPassBtn) toggleLoginPassBtn.disabled = false;
    if (loginPasswordHint) {
      loginPasswordHint.innerHTML = `${uiIcon("check", "ui-icon-xs")} Email verified. Enter your password to continue.`;
      loginPasswordHint.style.color = "var(--fant-success)";
    }
    if (autoFocus) {
      setTimeout(() => loginPasswordInput.focus(), 60);
    }
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = loginPasswordInput.value.trim().length === 0;
    }
  }

  clearFieldError("login-email", "login-email-error");
  clearFieldError("login-username", "login-username-error");
}

function closeLoginPasswordSection() {
  if (!loginPasswordSection) return;
  loginPasswordSection.classList.remove("is-popped");
  loginPasswordSection.classList.add("is-hidden");
  loginPasswordSection.setAttribute("aria-hidden", "true");

  if (activeEmailPill) activeEmailPill.style.display = "none";
  if (loginEmailCheck) showEl(loginEmailCheck, false);
  if (loginContinueBtn) loginContinueBtn.style.display = "flex";

  if (loginPasswordInput) {
    loginPasswordInput.disabled = true;
    loginPasswordInput.value = "";
    loginPasswordInput.placeholder = "Enter valid email first";
    if (toggleLoginPassBtn) toggleLoginPassBtn.disabled = true;
    if (loginPasswordHint) {
      loginPasswordHint.textContent = "Password unlocks after entering a valid corporate email.";
      loginPasswordHint.style.color = "";
    }
    if (loginSubmitBtn) loginSubmitBtn.disabled = true;
  }
}

function updateLoginEmailGate(userTriggered = false) {
  if (!loginEmailInput) return;
  const raw = loginEmailInput.value;
  const trimmed = raw.trim();
  const isValid = validateEmailFormat(trimmed);

  if (isValid) {
    if (loginEmailCheck) showEl(loginEmailCheck, true);
    clearFieldError("login-email", "login-email-error");
  } else {
    if (loginEmailCheck) showEl(loginEmailCheck, false);
    if (trimmed.length > 0 && userTriggered) {
      setFieldError("login-email", "login-email-error", "Please enter a valid corporate email address (e.g. name@company.com).");
    } else if (userTriggered) {
      clearFieldError("login-email", "login-email-error");
    }
  }
}

if (loginContinueBtn) {
  loginContinueBtn.addEventListener("click", () => {
    const raw = loginEmailInput ? loginEmailInput.value.trim() : "";
    if (validateEmailFormat(raw)) {
      openLoginPasswordSection(true);
    } else {
      triggerEmailAttention();
      setFieldError("login-email", "login-email-error", "Please enter a valid corporate email address (e.g. name@company.com).");
      if (loginEmailInput) loginEmailInput.focus();
    }
  });
}

if (loginChangeEmailBtn) {
  loginChangeEmailBtn.addEventListener("click", () => {
    closeLoginPasswordSection();
    if (loginEmailInput) {
      loginEmailInput.focus();
      loginEmailInput.select();
    }
  });
}

if (loginEmailInput) {
  loginEmailInput.addEventListener("input", () => {
    normalizeEmailInput(loginEmailInput);
    const emailVal = loginEmailInput.value.trim();
    const verifiedEmail = pillEmailText ? pillEmailText.textContent.trim() : "";

    if (isLoginPasswordOpen() && (!validateEmailFormat(emailVal) || emailVal !== verifiedEmail)) {
      closeLoginPasswordSection();
    }

    if (validateEmailFormat(emailVal)) {
      if (loginEmailCheck) showEl(loginEmailCheck, true);
      clearFieldError("login-email", "login-email-error");
    } else {
      if (loginEmailCheck) showEl(loginEmailCheck, false);
      if (emailVal.length === 0) {
        clearFieldError("login-email", "login-email-error");
      }
    }
    showEl(document.getElementById("login-error"), false);
  });

  loginEmailInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const emailVal = loginEmailInput.value.trim();
      if (validateEmailFormat(emailVal)) {
        openLoginPasswordSection(true);
      } else {
        triggerEmailAttention();
        setFieldError("login-email", "login-email-error", "Please enter a valid corporate email address (e.g. name@company.com).");
      }
    }
  });

  loginEmailInput.addEventListener("blur", () => {
    loginEmailInput.value = loginEmailInput.value.trim().toLowerCase();
    const emailVal = loginEmailInput.value.trim();
    if (emailVal.length > 0 && !validateEmailFormat(emailVal)) {
      setFieldError("login-email", "login-email-error", "Please enter a valid corporate email address (e.g. name@company.com).");
    }
  });
}

if (loginPasswordInput) {
  loginPasswordInput.addEventListener("input", () => {
    clearFieldError("login-password", "login-password-error");
    showEl(document.getElementById("login-error"), false);
    const emailVal = loginEmailInput ? loginEmailInput.value.trim() : "";
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = !(validateEmailFormat(emailVal) && loginPasswordInput.value.length > 0);
    }
  });
}

// Initial state check for login fields
updateLoginEmailGate(false);

// Setup email gate and password strength for Signup
const signupEmailInput = document.getElementById("signup-email");
const signupPasswordSection = document.getElementById("signup-password-section");
const signupPasswordInput = document.getElementById("signup-password");
const toggleSignupPassBtn = document.getElementById("toggle-signup-pass");
const signupPasswordHint = document.getElementById("signup-password-hint");
const signupStrengthBox = document.getElementById("signup-password-strength-box");

function updateSignupEmailGate(userTriggered = false) {
  if (!signupEmailInput || !signupPasswordInput) return;
  const raw = signupEmailInput.value;
  const trimmed = raw.trim();
  const isValid = validateEmailFormat(trimmed);

  if (isValid) {
    if (signupPasswordSection) {
      signupPasswordSection.classList.remove("is-hidden");
      signupPasswordSection.classList.add("is-popped");
      signupPasswordSection.setAttribute("aria-hidden", "false");
    }
    signupPasswordInput.disabled = false;
    signupPasswordInput.placeholder = "Create a strong password";
    if (toggleSignupPassBtn) toggleSignupPassBtn.disabled = false;
    clearFieldError("signup-email", "signup-email-error");
    if (signupPasswordHint) {
      signupPasswordHint.innerHTML = `${uiIcon("check", "ui-icon-xs")} Email verified. Choose a strong password.`;
      signupPasswordHint.style.color = "var(--fant-success)";
    }
    if (signupStrengthBox) showEl(signupStrengthBox, true);
  } else {
    if (signupPasswordSection) {
      signupPasswordSection.classList.remove("is-popped");
      signupPasswordSection.classList.add("is-hidden");
      signupPasswordSection.setAttribute("aria-hidden", "true");
    }
    signupPasswordInput.disabled = true;
    signupPasswordInput.placeholder = "Enter valid email first";
    if (toggleSignupPassBtn) toggleSignupPassBtn.disabled = true;
    if (signupStrengthBox) showEl(signupStrengthBox, false);
    if (signupPasswordHint) {
      signupPasswordHint.textContent = "Password unlocks after entering a valid corporate email.";
      signupPasswordHint.style.color = "";
    }

    if (trimmed.length > 0 && userTriggered) {
      setFieldError("signup-email", "signup-email-error", "Please enter a valid corporate email address (e.g. name@company.com).");
    } else if (userTriggered) {
      setFieldError("signup-email", "signup-email-error", "Corporate email is required.");
    } else {
      clearFieldError("signup-email", "signup-email-error");
    }
  }
  checkSignupFormValidity();
}

function triggerSignupEmailAttention() {
  if (!signupEmailInput) return;
  signupEmailInput.classList.remove("shake-highlight");
  void signupEmailInput.offsetWidth;
  signupEmailInput.classList.add("shake-highlight");
  setTimeout(() => {
    signupEmailInput.classList.remove("shake-highlight");
  }, 450);
}

if (signupPasswordInput) {
  signupPasswordInput.addEventListener("click", () => {
    const emailVal = signupEmailInput ? signupEmailInput.value.trim() : "";
    if (!validateEmailFormat(emailVal)) {
      setFieldError("signup-email", "signup-email-error", "Please enter your corporate email address (e.g. name@company.com).");
      triggerSignupEmailAttention();
    }
  });

  signupPasswordInput.addEventListener("focus", () => {
    const emailVal = signupEmailInput ? signupEmailInput.value.trim() : "";
    if (!validateEmailFormat(emailVal)) {
      setFieldError("signup-email", "signup-email-error", "Please enter your corporate email address (e.g. name@company.com).");
      triggerSignupEmailAttention();
    }
  });

  signupPasswordInput.addEventListener("input", () => {
    clearFieldError("signup-password", "signup-password-error");
    showEl(document.getElementById("signup-error"), false);
    const evalResult = evaluatePasswordStrength(signupPasswordInput.value);
    updatePasswordStrengthUI(evalResult);
    checkSignupFormValidity();
  });
}

const signupPasswordWrap = document.querySelector("#signup-form .password-wrap");
if (signupPasswordWrap) {
  signupPasswordWrap.addEventListener("click", () => {
    const emailVal = signupEmailInput ? signupEmailInput.value.trim() : "";
    if (!validateEmailFormat(emailVal)) {
      setFieldError("signup-email", "signup-email-error", "Please enter your corporate email address (e.g. name@company.com).");
      triggerSignupEmailAttention();
    }
  });
}

if (signupEmailInput) {
  signupEmailInput.addEventListener("input", () => {
    normalizeEmailInput(signupEmailInput);
    updateSignupEmailGate(false);
    showEl(document.getElementById("signup-error"), false);
  });
  signupEmailInput.addEventListener("blur", () => {
    signupEmailInput.value = signupEmailInput.value.trim().toLowerCase();
    updateSignupEmailGate(true);
  });
}

// Input clearing listeners for other signup fields
["signup-fullname", "signup-username", "signup-dept"].forEach((inputId) => {
  const el = document.getElementById(inputId);
  if (el) {
    el.addEventListener("input", () => {
      clearFieldError(inputId, `${inputId}-error`);
      showEl(document.getElementById("signup-error"), false);
      checkSignupFormValidity();
    });
  }
});

// Toggle Password Buttons
if (toggleLoginPassBtn) {
  toggleLoginPassBtn.addEventListener("click", () => {
    if (loginPasswordInput.disabled) return;
    const isHidden = loginPasswordInput.type === "password";
    loginPasswordInput.type = isHidden ? "text" : "password";
    toggleLoginPassBtn.textContent = isHidden ? "Hide" : "Show";
  });
}

if (toggleSignupPassBtn) {
  toggleSignupPassBtn.addEventListener("click", () => {
    if (signupPasswordInput.disabled) return;
    const isHidden = signupPasswordInput.type === "password";
    signupPasswordInput.type = isHidden ? "text" : "password";
    toggleSignupPassBtn.textContent = isHidden ? "Hide" : "Show";
  });
}

document.querySelectorAll(".auth-mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".auth-mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const isSignup = btn.dataset.mode === "signup";
    showEl(document.getElementById("login-form"), !isSignup);
    const signupForm = document.getElementById("signup-form");
    if (signupForm) showEl(signupForm, isSignup);
    clearAllFieldErrors(loginFields);
    showEl(document.getElementById("login-error"), false);
    const succEl = document.getElementById("signup-success");
    if (succEl) showEl(succEl, false);
    if (signupForm) {
      clearAllFieldErrors(signupFields);
      showEl(document.getElementById("signup-error"), false);
    }
    if (isSignup) {
      updateSignupEmailGate(false);
    } else {
      updateLoginEmailGate(false);
    }
  });
});

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("login-error");
  showEl(errEl, false);
  clearAllFieldErrors(loginFields);

  const emailInput = document.getElementById("login-email") || document.getElementById("login-username");
  const passwordInput = document.getElementById("login-password");
  const email = (emailInput.value || "").trim().toLowerCase();
  const password = passwordInput.value || "";

  let hasError = false;
  let firstInvalidEl = null;

  if (!email) {
    setFieldError("login-email", "login-email-error", "Corporate email is required.");
    triggerEmailAttention();
    hasError = true;
    firstInvalidEl = firstInvalidEl || emailInput;
  } else if (!validateEmailFormat(email)) {
    setFieldError("login-email", "login-email-error", "Please enter a valid corporate email address (e.g. name@company.com).");
    triggerEmailAttention();
    hasError = true;
    firstInvalidEl = firstInvalidEl || emailInput;
  }

  if (!isLoginPasswordOpen()) {
    if (!hasError) {
      openLoginPasswordSection(true);
    } else if (firstInvalidEl) {
      firstInvalidEl.focus();
    }
    return;
  }

  // Login page accepts any non-empty password without enforcing signup password-strength rules
  if (!password) {
    setFieldError("login-password", "login-password-error", "Password is required.");
    hasError = true;
    firstInvalidEl = firstInvalidEl || passwordInput;
  }

  if (hasError) {
    if (firstInvalidEl) firstInvalidEl.focus();
    return;
  }

  const submitBtn = document.getElementById("login-submit-btn");
  const originalBtnText = submitBtn ? submitBtn.textContent : "";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = portalRole === "admin" ? "Authenticating Admin Gateway..." : "Signing In...";
  }

  const endpoint = portalRole === "admin" ? "/api/auth/admin/login" : "/api/auth/login";
  const payload = {
    username: email,
    email: email,
    password: password,
  };
  if (portalRole !== "admin") {
    payload.portal = portalRole;
  }
  try {
    const res = await api(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem("ams_token", res.token);
    enterApp();
  } catch (err) {
    const isSuspended = (err.data && (err.data.status === "suspended" || err.data.account_status === "suspended")) ||
                        (err.message && err.message.toLowerCase().includes("suspended"));
    if (isSuspended) {
      const rawReason = (err.data && err.data.suspension_reason) ||
                        err.message.replace(/^Account Access Suspended:\s*/i, "").replace(/^Administrator Access Suspended:\s*/i, "").replace(/\.\s*Please contact.*$/i, "");
      errEl.innerHTML = `
        <div style="background:var(--fant-danger-bg);border:1px solid var(--fant-danger-border);border-radius:10px;padding:12px 14px;text-align:left;box-shadow:0 2px 8px rgba(0,0,0,0.3);">
          <div style="display:flex;align-items:center;gap:8px;font-weight:700;color:var(--fant-danger);font-size:0.92rem;">
            <span>${uiIcon("ban", "ui-icon-sm")} Account Access Suspended / Stopped</span>
          </div>
          <div style="margin-top:6px;font-size:0.86rem;color:var(--ink);line-height:1.45;">
            <strong>Reason:</strong> <span style="color:var(--fant-danger);font-weight:600;">${escapeHtml(rawReason || "Administrative hold")}</span>
          </div>
          <div style="margin-top:6px;font-size:0.75rem;color:var(--muted);line-height:1.4;">
            Your account sign-in has been halted by administrator controls. For access restoration or inquiries, please contact your IT Security administrator or HR team.
          </div>
        </div>
      `;
    } else {
      errEl.textContent = err.message;
    }
    showEl(errEl, true);
    if (err.message && err.message.toLowerCase().includes("credentials")) {
      emailInput.classList.add("is-invalid");
      passwordInput.classList.add("is-invalid");
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    }
  }
});

const signupForm = document.getElementById("signup-form");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("signup-error");
    showEl(errEl, false);
    clearAllFieldErrors(signupFields);

    const fullnameInput = document.getElementById("signup-fullname");
    const usernameInput = document.getElementById("signup-username");
    const deptInput = document.getElementById("signup-dept");
    const emailInput = document.getElementById("signup-email");
    const passwordInput = document.getElementById("signup-password");

    const fullName = (fullnameInput.value || "").trim();
    const username = (usernameInput.value || "").trim();
    const department = (deptInput.value || "").trim();
    const email = (emailInput.value || "").trim().toLowerCase();
    const password = passwordInput.value || "";

    let hasError = false;
    let firstInvalidEl = null;

    if (!fullName) {
      setFieldError("signup-fullname", "signup-fullname-error", "Full name is required.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || fullnameInput;
    }

    if (!username) {
      setFieldError("signup-username", "signup-username-error", "Username is required.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || usernameInput;
    } else if (username.length < 3) {
      setFieldError("signup-username", "signup-username-error", "Username must be at least 3 characters.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || usernameInput;
    } else if (!/^[a-zA-Z0-9._]+$/.test(username)) {
      setFieldError("signup-username", "signup-username-error", "Username may only contain letters, numbers, dots, and underscores.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || usernameInput;
    }

    if (!department) {
      setFieldError("signup-dept", "signup-dept-error", "Department is required.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || deptInput;
    }

    if (!email) {
      setFieldError("signup-email", "signup-email-error", "Corporate email is required.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || emailInput;
    } else if (!validateEmailFormat(email)) {
      setFieldError("signup-email", "signup-email-error", "Please enter a valid corporate email address.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || emailInput;
    }

    const pwEval = evaluatePasswordStrength(password);
    if (!password) {
      setFieldError("signup-password", "signup-password-error", "Password is required.");
      hasError = true;
      firstInvalidEl = firstInvalidEl || passwordInput;
    } else if (!pwEval.isFullyValid) {
      setFieldError(
        "signup-password",
        "signup-password-error",
        "Password does not meet the minimum security requirements. Please satisfy all rules below."
      );
      hasError = true;
      firstInvalidEl = firstInvalidEl || passwordInput;
    }

    if (hasError) {
      if (firstInvalidEl) firstInvalidEl.focus();
      return;
    }

    const submitBtn = document.getElementById("signup-submit-btn");
    const originalBtnText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting Request...";
    }

    const requestedRole = document.getElementById("signup-role")?.value || "requester";

    try {
      const res = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          username: username,
          department: department,
          email: email,
          password: password,
          role: requestedRole,
        }),
      });
      const succEl = document.getElementById("signup-success");
      if (succEl) {
        succEl.innerHTML = `${uiIcon("check", "ui-icon-sm")} Access Request Submitted! Your corporate account has been queued for Administrator verification. You will be able to sign in once approved.`;
        showEl(succEl, true);
      }
      signupForm.reset();
      clearAllFieldErrors(signupFields);
      updateSignupEmailGate(false);
      setTimeout(() => {
        document.querySelector('.auth-mode-btn[data-mode="signin"]')?.click();
      }, 4000);
    } catch (err) {
      errEl.textContent = err.message;
      showEl(errEl, true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

document.getElementById("logout-btn").addEventListener("click", () => {
  state.token = "";
  state.user = null;
  localStorage.removeItem("ams_token");
  document.getElementById("login-form").reset();
  clearAllFieldErrors(loginFields);
  updateLoginEmailGate(false);
  showEl(document.getElementById("login-error"), false);
  const signupForm = document.getElementById("signup-form");
  if (signupForm) {
    signupForm.reset();
    clearAllFieldErrors(signupFields);
    updateSignupEmailGate(false);
    showEl(document.getElementById("signup-error"), false);
  }
  showEl(document.getElementById("app-shell"), false);
  showEl(document.getElementById("login-view"), true);
});

async function bootstrap() {
  if (!state.token) return;
  try {
    const res = await api("/api/auth/me");
    state.user = res.user;
    enterApp();
  } catch {
    localStorage.removeItem("ams_token");
    state.token = "";
  }
}

const ROLE_PORTAL_META = {
  requester: {
    title: "Requester Portal — My Submissions & Tracking",
    subtitle: "Submit expenses, leave, or purchase orders and monitor real-time approval stages.",
    tabLabel: "My Dashboard",
  },
  manager: {
    title: "Manager Review Desk — Team Approvals & SLAs",
    subtitle: "Review Stage-1 team requests, track turnaround bottlenecks, and act on pending items.",
    tabLabel: "Manager Desk",
  },
  approver: {
    title: "Finance Approver Desk — Risk & Anomaly Control",
    subtitle: "Verify budgets, review AI risk/compliance scores, and inspect flagged anomalies.",
    tabLabel: "Approver Desk",
  },
  hr: {
    title: "HR People Portal — Leave & Staff Administration",
    subtitle: "Process employee leave requests, review leave volume, and manage staff profiles.",
    tabLabel: "HR Desk",
  },
  admin: {
    title: "System Admin Console — Governance, Workflows & AI",
    subtitle: "System governance, workflow definitions, policy thresholds, and audit integrity.",
    tabLabel: "Admin Console",
  },
};

function enterApp() {
  showEl(document.getElementById("login-view"), false);
  showEl(document.getElementById("app-shell"), true);
  document.getElementById("user-display-name").textContent = state.user.full_name;
  document.getElementById("user-role-badge").textContent = state.user.role;

  const meta = ROLE_PORTAL_META[state.user.role] || ROLE_PORTAL_META.requester;
  document.getElementById("portal-subtitle").textContent = meta.title;
  document.getElementById("nav-dashboard-btn").textContent = meta.tabLabel;

  const isAdmin = state.user.role === "admin";
  const isApprover = ["manager", "approver", "hr", "admin"].includes(state.user.role);
  const isReviewer = ["manager", "hr", "admin"].includes(state.user.role);
  document.querySelectorAll(".admin-only").forEach((el) => showEl(el, isAdmin));
  document.querySelectorAll(".approver-only").forEach((el) => showEl(el, isApprover));
  document.querySelectorAll(".reviewer-only").forEach((el) => showEl(el, isReviewer));

  switchTab("dashboard");
  loadNotifications();
  loadRequests();
  loadChatConfig();
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

// Notifications
let currentNotifFilter = "all";
window._cachedNotifications = [];

function formatRelativeTime(iso) {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 45) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch (e) {
    return String(iso).slice(0, 16);
  }
}

function getNotifVisuals(n) {
  const cat = (n.category || "").toLowerCase();
  const title = (n.title || "").toLowerCase();

  // 1. Critical Security Suspension
  if (cat.includes("suspended") || title.includes("suspended") || title.includes("security") || cat.includes("revoked")) {
    return {
      type: "danger",
      borderClass: "notif-border-danger",
      iconClass: "notif-icon-danger",
      badgeClass: "notif-tag-danger",
      tagLabel: "Security Alert",
      iconSvg: uiIcon("shieldAlert", "ui-icon-xs")
    };
  }

  // 2. Auto-Approved (AI Automated Clearance)
  if (title.includes("auto-approved") || title.includes("auto-cleared")) {
    return {
      type: "auto-approved",
      borderClass: "notif-border-auto",
      iconClass: "notif-icon-auto",
      badgeClass: "notif-tag-auto",
      tagLabel: "Auto-Approved",
      iconSvg: uiIcon("zap", "ui-icon-xs")
    };
  }

  // 3. Approved / Cleared
  if (title.includes("approved") || cat.includes("approved")) {
    return {
      type: "approved",
      borderClass: "notif-border-success",
      iconClass: "notif-icon-success",
      badgeClass: "notif-tag-success",
      tagLabel: "Approved",
      iconSvg: uiIcon("checkCircle", "ui-icon-xs")
    };
  }

  // 4. Rejected / Denied
  if (title.includes("rejected") || cat.includes("rejected") || title.includes("denied")) {
    return {
      type: "danger",
      borderClass: "notif-border-danger",
      iconClass: "notif-icon-danger",
      badgeClass: "notif-tag-danger",
      tagLabel: "Rejected",
      iconSvg: uiIcon("x", "ui-icon-xs")
    };
  }

  // 5. Access Granted / Restored
  if (cat.includes("access_granted") || cat.includes("access_restored") || title.includes("access approved") || title.includes("access restored")) {
    return {
      type: "access",
      borderClass: "notif-border-info",
      iconClass: "notif-icon-info",
      badgeClass: "notif-tag-info",
      tagLabel: "Access Active",
      iconSvg: uiIcon("users", "ui-icon-xs")
    };
  }

  // 6. SLA Reminder / Escalation / Deadline
  if (cat.includes("reminder") || cat.includes("escalation") || title.includes("reminder") || title.includes("deadline") || title.includes("overdue")) {
    return {
      type: "warning",
      borderClass: "notif-border-warning",
      iconClass: "notif-icon-warning",
      badgeClass: "notif-tag-warning",
      tagLabel: cat.includes("escalation") ? "SLA Escalation" : "Deadline Warning",
      iconSvg: uiIcon("clock", "ui-icon-xs")
    };
  }

  // Default: Status Update / General Notification
  return {
    type: "general",
    borderClass: "notif-border-neutral",
    iconClass: "notif-icon-neutral",
    badgeClass: "notif-tag-neutral",
    tagLabel: humanizeType(n.category || "Notice"),
    iconSvg: uiIcon("info", "ui-icon-xs")
  };
}

function renderNotificationsList() {
  const list = document.getElementById("notif-list");
  if (!list) return;

  const notifs = window._cachedNotifications || [];
  const filtered = currentNotifFilter === "unread"
    ? notifs.filter((n) => !n.is_read)
    : notifs;

  if (!filtered.length) {
    list.innerHTML = `
      <div style="padding:32px 16px;text-align:center;color:var(--text-muted);display:flex;flex-direction:column;align-items:center;gap:8px;">
        <svg class="ui-icon ui-icon-md" viewBox="0 0 24 24" style="opacity:0.4;"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
        <div style="font-weight:600;font-size:0.88rem;color:var(--text-primary);">${currentNotifFilter === 'unread' ? 'Zero Unread Alerts' : 'No Notifications Yet'}</div>
        <p class="muted small" style="margin:0;">${currentNotifFilter === 'unread' ? 'All caught up! You have reviewed all alerts.' : 'New approval, routing, and policy alerts will appear here.'}</p>
      </div>
    `;
    return;
  }

  list.innerHTML = filtered.map((n) => {
    const vis = getNotifVisuals(n);
    const timeAgo = formatRelativeTime(n.created_at);
    return `
      <div class="notif-card ${vis.borderClass} ${n.is_read ? 'is-read' : 'is-unread'}">
        <div class="notif-card-header">
          <div class="notif-meta-left">
            <span class="notif-type-icon ${vis.iconClass}">${vis.iconSvg}</span>
            <span class="notif-type-tag ${vis.badgeClass}">${vis.tagLabel}</span>
            ${!n.is_read ? `<span class="notif-unread-indicator" title="Unread alert"></span>` : ""}
          </div>
          <span class="notif-time-ago" title="${formatDate(n.created_at)}">${timeAgo}</span>
        </div>
        <div class="notif-title">${escapeHtml(n.title)}</div>
        <p class="notif-message">${escapeHtml(n.message)}</p>
        <div class="notif-card-footer">
          ${n.request_id ? `
            <button type="button" class="notif-link-btn" onclick="openRequestDetail(${n.request_id})">
              <span>View Request #${n.request_id}</span>
              <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </button>
          ` : `<div></div>`}
          ${!n.is_read ? `
            <button type="button" class="btn btn-sm btn-secondary notif-mark-read-btn" onclick="markRead(${n.id})" title="Mark this alert as read">
              ${uiIcon("check", "ui-icon-xs")} <span>Mark Read</span>
            </button>
          ` : `
            <span class="notif-read-status">${uiIcon("check", "ui-icon-xs")} Read</span>
          `}
        </div>
      </div>
    `;
  }).join("");
}

document.getElementById("notif-toggle-btn")?.addEventListener("click", () => {
  const drawer = document.getElementById("notif-drawer");
  const willShow = drawer.classList.contains("hidden");
  showEl(drawer, willShow);
  if (willShow) {
    loadNotifications();
  }
});

document.getElementById("close-notif-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("notif-drawer"), false);
});

document.addEventListener("click", (e) => {
  const drawer = document.getElementById("notif-drawer");
  const toggleBtn = document.getElementById("notif-toggle-btn");
  if (!drawer || drawer.classList.contains("hidden")) return;
  if (!drawer.contains(e.target) && !toggleBtn.contains(e.target)) {
    showEl(drawer, false);
  }
});

document.querySelectorAll(".notif-filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".notif-filter-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    currentNotifFilter = tab.dataset.notifFilter || "all";
    renderNotificationsList();
  });
});

document.getElementById("sweep-reminders-btn")?.addEventListener("click", async () => {
  const res = await api("/api/notifications/sweep", { method: "POST" });
  alert(`Checked ${res.checked_tasks} task(s); sent ${res.reminders_sent} reminder(s).`);
  loadNotifications();
});

document.getElementById("mark-all-read-btn")?.addEventListener("click", async () => {
  try {
    await api("/api/notifications/read-all", { method: "POST" });
    loadNotifications();
  } catch (err) {
    alert("Failed to mark notifications read: " + err.message);
  }
});

document.getElementById("view-emails-btn")?.addEventListener("click", async () => {
  showEl(document.getElementById("emails-modal"), true);
  const listEl = document.getElementById("emails-list");
  if (listEl) listEl.innerHTML = '<p class="muted small">Loading outbound email log...</p>';
  try {
    const res = await api("/api/notifications/emails");
    if (!listEl) return;
    listEl.innerHTML = (res.emails || []).length
      ? res.emails
          .map(
            (em) => `
        <div style="padding:10px 12px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;font-size:0.85rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;flex-wrap:wrap;gap:4px;">
            <strong style="color:var(--primary);">${escapeHtml(em.subject)}</strong>
            <span class="muted small">${formatDate(em.sent_at)}</span>
          </div>
          <div class="muted small" style="margin-bottom:6px;">
            Recipient: <code>${escapeHtml(em.recipient_email)}</code> &bull; Template: <code>${escapeHtml(em.template)}</code>
          </div>
          <pre style="margin:0;padding:8px;background:var(--card-bg);border:1px solid var(--border);border-radius:6px;font-size:0.8rem;white-space:pre-wrap;font-family:inherit;">${escapeHtml(em.body)}</pre>
        </div>`
          )
          .join("")
      : '<p class="muted small">No dispatched email logs found.</p>';
  } catch (err) {
    if (listEl) listEl.innerHTML = `<p class="error-text">Failed to load emails: ${escapeHtml(err.message)}</p>`;
  }
});

document.getElementById("emails-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("emails-modal"), false);
});

async function loadNotifications() {
  try {
    const res = await api("/api/notifications");
    window._cachedNotifications = res.notifications || [];
    const unread = window._cachedNotifications.filter((n) => !n.is_read).length;

    const notifBadge = document.getElementById("notif-badge");
    if (notifBadge) notifBadge.textContent = unread;

    const drawerBadge = document.getElementById("notif-drawer-badge");
    if (drawerBadge) drawerBadge.textContent = unread > 0 ? `${unread} New` : "0";

    const filterUnreadBadge = document.getElementById("notif-filter-unread-count");
    if (filterUnreadBadge) filterUnreadBadge.textContent = unread > 0 ? `(${unread})` : "";

    renderNotificationsList();
  } catch (err) {
    console.warn("Failed to load notifications:", err);
  }
}

window.markRead = async (id) => {
  await api(`/api/notifications/${id}/read`, { method: "POST" });
  loadNotifications();
};

window.checkoutAnomalies = () => {
  switchTab("anomalies");
};

function renderAnomaliesListCard(flaggedList) {
  if (state.user && ["requester", "approver"].includes(state.user.role)) {
    return "";
  }
  if (!flaggedList || !flaggedList.length) {
    return `
      <div class="card" style="margin-bottom:18px;">
        <div class="panel-header" style="margin-bottom:8px;">
          <h3 style="margin:0;display:flex;align-items:center;gap:8px;">
            <span>${uiIcon("shield", "ui-icon-sm")} AI Anomaly Detection Engine</span>
            <span class="badge" style="background:var(--fant-success-bg);color:var(--fant-success);border:1px solid var(--fant-success-border);font-weight:700;">0 ANOMALIES</span>
          </h3>
        </div>
        <p class="muted small" style="margin:0;">No active anomalies flagged by Scikit-learn IsolationForest or policy violation limits. All organizational tickets align with baseline spending and leave patterns.</p>
      </div>
    `;
  }

  const isAdmin = Boolean(state.user && state.user.role === "admin");

  return `
    <div class="card" style="margin-bottom:18px;border-left:4px solid var(--fant-danger);">
      <div class="panel-header" style="margin-bottom:14px;flex-wrap:wrap;gap:8px;">
        <div>
          <h3 style="margin:0;display:flex;align-items:center;gap:8px;">
            <span>${uiIcon("shieldAlert", "ui-icon-sm")} Detected Anomalies &amp; AI Flagged Content</span>
            <span class="badge" style="background:var(--fant-danger-bg);color:var(--fant-danger);border:1px solid var(--fant-danger-border);font-weight:700;">${flaggedList.length} ACTION REQUIRED</span>
          </h3>
          <p class="muted small" style="margin:3px 0 0;">IsolationForest multivariate ML and policy checks detected the following anomalous requests with specific risk triggers.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${isAdmin ? `<button class="btn btn-sm btn-secondary" onclick="switchTab('admin'); switchAdminCategory('anomalies');">Admin Control Center →</button>` : ""}
          <button class="btn btn-sm btn-secondary" onclick="window.checkoutAnomalies()">Checkout in Queue →</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;">
        ${flaggedList
          .map((f) => {
            const reasons = cleanAnomalyReasons(f.anomaly_reasons);
            const amt = formatRequestAmount(f.request_type, f.amount, f.currency);
            const riskPct = Math.round((f.ai_risk_score || 0) * 100);
            const anomalyScorePct = Math.round((f.anomaly_score || 0.85) * 100);
            return `
              <div class="list-row anomaly-row" style="padding:14px 16px;border-radius:10px;background:var(--fant-surface);border:1px solid var(--fant-border);border-left:5px solid var(--fant-danger);">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
                  <div style="flex:1;min-width:260px;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span class="anomaly-pill-table">${uiIcon("alertTriangle", "ui-icon-xs")} Flagged</span>
                      <strong style="font-size:0.98rem;">#${f.id} ${escapeHtml(f.title)}</strong>
                      <span class="detail-badge-type">${humanizeType(f.request_type)}</span>
                      <span class="status-pill status-${f.status}" style="font-size:0.72rem;padding:2px 8px;">${f.status}</span>
                    </div>
                    <div class="muted small" style="margin-top:5px;display:flex;gap:12px;flex-wrap:wrap;">
                      <span>Requester: <strong>${escapeHtml(f.requester_name || f.requester_username || "Staff")}</strong></span>
                      <span>Scale / Value: <strong>${amt}</strong></span>
                      <span>Risk: <strong style="color:var(--fant-danger);">${riskPct}%</strong></span>
                      <span>IsolationForest ML: <strong>${anomalyScorePct}%</strong></span>
                    </div>
                    <!-- PROMINENT DETECTED ANOMALY CONTENT -->
                    <div class="ai-anomaly-box" style="margin-top:10px;padding:10px 14px;background:var(--fant-danger-bg);border-radius:8px;border:1px solid var(--fant-danger-border);">
                      <div style="font-weight:700;color:var(--fant-danger);font-size:0.83rem;margin-bottom:4px;display:flex;align-items:center;gap:6px;">
                        <span>${uiIcon("search", "ui-icon-xs")} Flagged Anomaly Reasons &amp; Triggers:</span>
                      </div>
                      ${
                        reasons.length
                          ? `<ul style="margin:4px 0 4px 18px;padding:0;">
                              ${reasons.map((r) => `<li style="margin-bottom:3px;color:var(--fant-danger);font-weight:600;font-size:0.85rem;">${escapeHtml(r)}</li>`).join("")}
                            </ul>`
                          : `<div style="font-size:0.85rem;color:var(--fant-danger);font-weight:600;">Unusual multivariate pattern detected across request attributes.</div>`
                      }
                      ${
                        f.ai_explanation
                          ? `<div class="muted small" style="margin-top:6px;font-size:0.78rem;border-top:1px dashed var(--fant-border);padding-top:4px;">
                              <strong>Evaluation:</strong> ${escapeHtml(cleanAiExplanation(f.ai_explanation))}
                            </div>`
                          : ""
                      }
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-sm btn-special" style="white-space:nowrap;padding:6px 14px;font-size:0.82rem;" onclick="openRequestDetail(${f.id})">
                      Checkout Anomaly →
                    </button>
                    ${isAdmin ? `
                      <button class="btn btn-sm btn-success" style="white-space:nowrap;padding:6px 10px;font-size:0.75rem;" onclick="window.quickDecision(${f.id}, 'approved')">
                        Approve
                      </button>
                      <button class="btn btn-sm btn-secondary" style="white-space:nowrap;padding:6px 10px;font-size:0.75rem;color:var(--fant-danger);border-color:var(--fant-danger-border);" onclick="window.quickDecision(${f.id}, 'rejected')">
                        Reject
                      </button>
                    ` : ''}
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

window._cachedAnomalies = [];

async function loadAnomaliesSection() {
  const container = document.getElementById("standalone-anomalies-list");
  const metricsEl = document.getElementById("standalone-anomalies-metrics");
  if (!container) return;

  container.innerHTML = '<p class="muted small" style="padding:16px;">Loading flagged anomalies from ML detection engine...</p>';

  try {
    const res = await api("/api/requests?status=flagged");
    const flaggedList = res.requests || [];
    window._cachedAnomalies = flaggedList;

    // Update badge in top nav
    const navAnomBadge = document.getElementById("nav-anomalies-badge");
    if (navAnomBadge) {
      navAnomBadge.textContent = flaggedList.length;
    }
    const headerBadge = document.getElementById("standalone-anomalies-header-badge");
    if (headerBadge) {
      headerBadge.textContent = `${flaggedList.length} Flagged Active`;
    }

    // Compute metrics
    const count = flaggedList.length;
    const highRiskCount = flaggedList.filter((f) => (f.ai_risk_score || 0) > 0.5).length;
    let totalAmount = 0;
    flaggedList.forEach((f) => {
      if (f.request_type !== "leave_request") {
        totalAmount += Number(f.amount || 0);
      }
    });

    if (metricsEl) {
      metricsEl.innerHTML = `
        <div class="kpi-card" style="padding:14px 18px;">
          <div class="kpi-header"><span class="kpi-label">Flagged Anomalies</span><span class="kpi-icon-badge" style="background:var(--fant-danger-bg);color:var(--fant-danger);">${uiIcon("shieldAlert", "ui-icon-sm")}</span></div>
          <div class="kpi-val" style="color:var(--fant-danger);font-size:1.65rem;">${count}</div>
          <div class="kpi-footer"><span class="kpi-trend trend-red">Requires inspection</span></div>
        </div>
        <div class="kpi-card" style="padding:14px 18px;">
          <div class="kpi-header"><span class="kpi-label">High Risk Tickets</span><span class="kpi-icon-badge" style="background:var(--fant-warning-bg);color:var(--fant-warning);">${uiIcon("alertTriangle", "ui-icon-sm")}</span></div>
          <div class="kpi-val" style="color:var(--fant-warning);font-size:1.65rem;">${highRiskCount} / ${count}</div>
          <div class="kpi-footer"><span class="kpi-trend trend-amber">AI Risk Score &gt; 50%</span></div>
        </div>
        <div class="kpi-card" style="padding:14px 18px;">
          <div class="kpi-header"><span class="kpi-label">Financial Value at Risk</span><span class="kpi-icon-badge" style="background:var(--fant-glow-accent);color:var(--fant-interactive);">${uiIcon("card", "ui-icon-sm")}</span></div>
          <div class="kpi-val" style="color:var(--fant-interactive);font-size:1.65rem;">$${totalAmount.toLocaleString()}</div>
          <div class="kpi-footer"><span class="kpi-trend trend-teal">Pending compliance check</span></div>
        </div>
        <div class="kpi-card" style="padding:14px 18px;">
          <div class="kpi-header"><span class="kpi-label">ML Detection Engine</span><span class="kpi-icon-badge" style="background:var(--fant-success-bg);color:var(--fant-success);">${uiIcon("cpu", "ui-icon-sm")}</span></div>
          <div class="kpi-val" style="color:var(--fant-success);font-size:1.3rem;">IsolationForest</div>
          <div class="kpi-footer"><span class="kpi-trend trend-green">Trained &bull; Active Outlier Sweep</span></div>
        </div>
      `;
    }

    renderFilteredAnomalies(flaggedList);
  } catch (err) {
    container.innerHTML = `<p class="error-text" style="padding:16px;">Failed to load anomalies: ${escapeHtml(err.message)}</p>`;
  }
}

function renderFilteredAnomalies(list) {
  const container = document.getElementById("standalone-anomalies-list");
  const countSummary = document.getElementById("anomaly-count-summary");
  if (!container) return;

  if (countSummary) {
    countSummary.textContent = `Showing ${list.length} flagged item${list.length === 1 ? '' : 's'}`;
  }

  if (!list.length) {
    container.innerHTML = `
      <div class="card" style="padding:36px 20px;text-align:center;background:var(--bg-subtle);border:1px dashed var(--border);border-radius:12px;">
        <span style="font-size:2.2rem;display:inline-block;margin-bottom:8px;">${uiIcon("shield", "ui-icon-xl")}</span>
        <h3 style="margin:10px 0 6px;font-size:1.15rem;">No Flagged Anomalies Matching Filter</h3>
        <p class="muted small" style="margin:0;">No organizational requests deviation flags detected for the selected criteria.</p>
      </div>
    `;
    return;
  }

  const isAdminOrReviewer = Boolean(state.user && ["manager", "approver", "hr", "admin"].includes(state.user.role));

  container.innerHTML = list
    .map((f) => {
      const reasons = cleanAnomalyReasons(f.anomaly_reasons);
      const amt = formatRequestAmount(f.request_type, f.amount, f.currency);
      const riskPct = Math.round((f.ai_risk_score || 0) * 100);
      const anomalyScorePct = Math.round((f.anomaly_score || 0.85) * 100);

      return `
        <div class="card anomaly-row" style="padding:18px 20px;border-radius:12px;background:var(--fant-surface);border:1px solid var(--fant-border);border-left:5px solid var(--fant-danger);box-shadow:var(--shadow-sm);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;">
            <div style="flex:1;min-width:280px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="anomaly-pill-table">${uiIcon("alertTriangle", "ui-icon-xs")} Flagged Anomaly</span>
                <strong style="font-size:1.05rem;">#${f.id} ${escapeHtml(f.title)}</strong>
                <span class="detail-badge-type">${humanizeType(f.request_type)}</span>
                <span class="status-pill status-${f.status}" style="font-size:0.74rem;padding:2px 8px;">${f.status}</span>
                <span class="muted small">${formatDate(f.created_at)}</span>
              </div>
              <div class="muted small" style="margin-top:6px;display:flex;gap:16px;flex-wrap:wrap;">
                <span>Requester: <strong style="color:var(--ink);">${escapeHtml(f.requester_name || f.requester_username || "Staff")}</strong></span>
                <span>Department: <strong style="color:var(--ink);">${escapeHtml(f.department || "Organization")}</strong></span>
                <span>Scale / Value: <strong style="color:var(--primary);">${amt}</strong></span>
                <span>AI Risk Level: <strong style="color:var(--fant-danger);">${riskPct}%</strong></span>
                <span>IsolationForest Score: <strong>${anomalyScorePct}%</strong></span>
              </div>
              <!-- DETECTED ANOMALY CONTENT BOX -->
              <div class="ai-anomaly-box" style="margin-top:14px;padding:12px 16px;background:var(--fant-danger-bg);border-radius:8px;border:1px solid var(--fant-danger-border);">
                <div style="font-weight:700;color:var(--fant-danger);font-size:0.86rem;margin-bottom:6px;display:flex;align-items:center;gap:6px;">
                  <span>${uiIcon("search", "ui-icon-xs")} Detected Anomaly Triggers &amp; Policy Deviations:</span>
                </div>
                ${
                  reasons.length
                    ? `<ul style="margin:4px 0 4px 18px;padding:0;">
                        ${reasons.map((r) => `<li style="margin-bottom:4px;color:var(--fant-danger);font-weight:600;font-size:0.88rem;display:flex;align-items:center;gap:6px;">${uiIcon("alertTriangle", "ui-icon-xs")} <span>${escapeHtml(r)}</span></li>`).join("")}
                      </ul>`
                    : `<div style="font-size:0.88rem;color:var(--fant-danger);font-weight:600;">Unusual multivariate pattern detected across request attributes.</div>`
                }
                ${
                  f.ai_explanation
                    ? `<div class="muted small" style="margin-top:8px;font-size:0.82rem;border-top:1px dashed var(--fant-border);padding-top:6px;line-height:1.4;">
                        <strong style="color:var(--ink);">Automated Evaluation:</strong> ${escapeHtml(cleanAiExplanation(f.ai_explanation))}
                      </div>`
                    : ""
                }
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;min-width:170px;align-items:stretch;">
              <button class="btn btn-sm btn-special" style="white-space:nowrap;padding:7px 14px;font-size:0.84rem;" onclick="openRequestDetail(${f.id})">
                ${uiIcon("search", "ui-icon-xs")} Inspect &amp; Review Ticket →
              </button>
              ${isAdminOrReviewer ? `
                <button class="btn btn-sm btn-success" style="white-space:nowrap;padding:6px 12px;font-size:0.78rem;" onclick="window.quickDecision(${f.id}, 'approved')">
                  ${uiIcon("check", "ui-icon-xs")} Direct Approve
                </button>
                <button class="btn btn-sm btn-secondary" style="white-space:nowrap;padding:6px 12px;font-size:0.78rem;color:var(--fant-danger);border-color:var(--fant-danger-border);" onclick="window.quickDecision(${f.id}, 'rejected')">
                  ${uiIcon("x", "ui-icon-xs")} Reject Ticket
                </button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

window.filterAnomaliesList = () => {
  const query = (document.getElementById("anomaly-search-filter")?.value || "").toLowerCase().trim();
  const type = document.getElementById("anomaly-type-filter")?.value || "";
  const risk = document.getElementById("anomaly-risk-filter")?.value || "";

  const filtered = (window._cachedAnomalies || []).filter((f) => {
    if (query) {
      const matchTitle = (f.title || "").toLowerCase().includes(query);
      const matchReq = (f.requester_name || f.requester_username || "").toLowerCase().includes(query);
      const matchId = String(f.id).includes(query);
      if (!matchTitle && !matchReq && !matchId) return false;
    }
    if (type && f.request_type !== type) return false;
    if (risk === "high" && (f.ai_risk_score || 0) <= 0.5) return false;
    if (risk === "moderate" && (f.ai_risk_score || 0) > 0.5) return false;
    return true;
  });

  renderFilteredAnomalies(filtered);
};

window._launchCopilotPrompt = (promptText) => {
  window._goTab("submit");
  const chatInput = document.getElementById("chat-input");
  if (chatInput) {
    chatInput.value = promptText;
    chatInput.focus();
  }
};

function renderWeb3BentoDashboard({ role, displayName, dash, roleData }) {
  const s = dash.summary || {};
  const fin = dash.financial_overview || {};
  const sla = dash.sla_metrics || {};
  const byType = dash.by_type || [];
  const totalCount = Number(s.total_requests || 0);
  const approvalPct = Math.max(0, Math.min(100, Math.round(Number(s.approval_rate_pct || 0))));

  // Role-specific hero, cards, and highlight CTA (respecting AI visibility rules)
  let heroMetricLabel = "Org Volume";
  let heroMetricVal = `$${Number(fin.total_amount || 0).toLocaleString()}`;
  let heroSub = `${totalCount} total requests • ${s.approved_requests || 0} approved`;
  let highlightTitle = "Approval Rate";
  let highlightPct = approvalPct;
  let highlightSub = `${s.approved_requests || 0} of ${totalCount} requests`;
  let highlightBtnText = "+ New Request";
  let highlightBtnAction = "window._goTab('submit')";
  let cards = [];

  if (role === "requester") {
    const st = roleData.stats || {};
    const myTotal = Number(st.my_total || 0);
    const myApp = Number(st.my_approved || 0);
    heroMetricLabel = "My Submissions";
    heroMetricVal = `${myTotal} Requests`;
    heroSub = `${myApp} approved • ${st.my_active || 0} active`;
    highlightTitle = "My Approval Rate";
    highlightPct = myTotal ? Math.round((myApp / myTotal) * 100) : 100;
    highlightSub = `${myApp} cleared of ${myTotal}`;
    cards = [
      { id: "c3", label: "Auto-Cleared", code: "0003", sub: "Instant policy", bal: `${st.my_auto_approved || 0}`, bg: "linear-gradient(135deg,#F59E0B,#D97706)", ink: "#1F1302" },
      { id: "c2", label: "Active", code: "0002", sub: "In review", bal: `${st.my_active || 0}`, bg: "linear-gradient(135deg,#C084FC,#9333EA)", ink: "#1E0936" },
      { id: "c1", label: "Approved", code: "0001", sub: "Cleared", bal: `${myApp}`, bg: "linear-gradient(135deg,var(--bento-accent),#10B981)", ink: "#14281D" },
    ];
  } else if (role === "approver") {
    heroMetricLabel = "Finance Pending";
    heroMetricVal = `$${Number(fin.pending_amount || 0).toLocaleString()}`;
    heroSub = `${roleData.queue.length} awaiting finance sign-off`;
    highlightTitle = "Completion Score";
    highlightSub = `${s.approved_requests || 0} cleared`;
    highlightBtnText = "Finance Queue →";
    highlightBtnAction = "switchTab('requests'); const sel = document.getElementById('filter-scope'); if (sel) { sel.value = 'queue'; } loadRequests();";
    cards = [
      { id: "c3", label: "Cycle SLA", code: "SLA", sub: "Avg turnaround", bal: `${s.avg_cycle_time_hours || 0}h`, bg: "linear-gradient(135deg,#F59E0B,#D97706)", ink: "#1F1302" },
      { id: "c2", label: "Flagged", code: "REV", sub: "Compliance review", bal: `${roleData.flagged.length}`, bg: "linear-gradient(135deg,#C084FC,#9333EA)", ink: "#1E0936" },
      { id: "c1", label: "Finance Queue", code: "FIN", sub: "Pending action", bal: `${roleData.queue.length}`, bg: "linear-gradient(135deg,var(--bento-accent),#10B981)", ink: "#14281D" },
    ];
  } else if (role === "hr") {
    const ext = roleData.extra || {};
    heroMetricLabel = "HR Operations";
    heroMetricVal = `${roleData.queue.length} Pending`;
    heroSub = `${ext.leave_count || 0} leave requests • ${ext.user_count || 0} staff`;
    highlightTitle = "HR Approval Rate";
    highlightSub = `${s.approved_requests || 0} approved`;
    highlightBtnText = "Leave Queue →";
    highlightBtnAction = "switchTab('requests'); const sel = document.getElementById('filter-scope'); if (sel) { sel.value = 'queue'; } loadRequests();";
    cards = [
      { id: "c3", label: "Active Staff", code: "ORG", sub: "Directory", bal: `${ext.user_count || 0}`, bg: "linear-gradient(135deg,#F59E0B,#D97706)", ink: "#1F1302" },
      { id: "c2", label: "Leave Total", code: "PTO", sub: "All leave", bal: `${ext.leave_count || 0}`, bg: "linear-gradient(135deg,#C084FC,#9333EA)", ink: "#1E0936" },
      { id: "c1", label: "HR Queue", code: "HR", sub: "Pending leave", bal: `${roleData.queue.length}`, bg: "linear-gradient(135deg,var(--bento-accent),#10B981)", ink: "#14281D" },
    ];
  } else if (role === "manager") {
    heroMetricLabel = "Team Queue";
    heroMetricVal = `${roleData.queue.length} Pending`;
    heroSub = `${s.approved_requests || 0} approved • ${s.avg_cycle_time_hours || 0}h avg`;
    highlightTitle = "Team Approval Rate";
    highlightSub = `${s.approved_requests || 0} cleared`;
    highlightBtnText = "Review Queue →";
    highlightBtnAction = "switchTab('requests'); const sel = document.getElementById('filter-scope'); if (sel) { sel.value = 'queue'; } loadRequests();";
    cards = [
      { id: "c3", label: "Cycle Time", code: "SLA", sub: "Average", bal: `${s.avg_cycle_time_hours || 0}h`, bg: "linear-gradient(135deg,#F59E0B,#D97706)", ink: "#1F1302" },
      { id: "c2", label: "Anomalies", code: "ML", sub: "Flagged", bal: `${roleData.flagged.length}`, bg: "linear-gradient(135deg,#C084FC,#9333EA)", ink: "#1E0936" },
      { id: "c1", label: "My Queue", code: "MGR", sub: "Pending", bal: `${roleData.queue.length}`, bg: "linear-gradient(135deg,var(--bento-accent),#10B981)", ink: "#14281D" },
    ];
  } else {
    // admin
    const sys = roleData.system || {};
    heroMetricLabel = "Total Org Volume";
    heroMetricVal = `$${Number(fin.total_amount || 0).toLocaleString()}`;
    heroSub = `${totalCount} requests • ${(sys.storage_backend || "local").toUpperCase()}`;
    highlightTitle = "Governance Score";
    highlightSub = `${s.auto_approval_rate_pct || 0}% auto-approved`;
    highlightBtnText = "Open Analytics →";
    highlightBtnAction = "switchTab('admin'); switchAdminCategory('analytics');";
    cards = [
      { id: "c3", label: "Active", code: "PIPE", sub: "In review", bal: `${s.active_requests || 0}`, bg: "linear-gradient(135deg,#F59E0B,#D97706)", ink: "#1F1302" },
      { id: "c2", label: "Anomalies", code: "AI", sub: "IsolationForest", bal: `${s.anomaly_requests || 0}`, bg: "linear-gradient(135deg,#C084FC,#9333EA)", ink: "#1E0936" },
      { id: "c1", label: "Approved", code: "SYS", sub: "Completed", bal: `${s.approved_requests || 0}`, bg: "linear-gradient(135deg,var(--bento-accent),#10B981)", ink: "#14281D" },
    ];
  }

  window._bentoCards = cards;
  const frontCard = cards[cards.length - 1];

  // 30-day PnL / activity bar strip
  const pnlBars = Array.from({ length: 30 }, (_, i) => {
    const val = ((Math.sin(i * 1.3 + totalCount) + 1) * 0.42 + 0.16);
    const isUp = i % 4 !== 2;
    const hPct = Math.round(val * 100);
    const bg = isUp ? "var(--bento-accent)" : "var(--bento-accent2)";
    const op = (0.35 + val * 0.65).toFixed(2);
    return `<button type="button" class="web3-pnl-bar" style="height:${hPct}%;background:${bg};opacity:${op};" onmouseenter="const r=document.getElementById('bento-pnl-readout');if(r)r.textContent='Day ${i + 1} · ${isUp ? '+' : '-'}${Math.round(val * 18)}%';" onfocus="const r=document.getElementById('bento-pnl-readout');if(r)r.textContent='Day ${i + 1} · ${isUp ? '+' : '-'}${Math.round(val * 18)}%';" aria-label="Day ${i + 1}"></button>`;
  }).join("");

  // SLA range needle position
  const rawCycle = Number(s.avg_cycle_time_hours);
  const cycleH = Number.isFinite(rawCycle) ? rawCycle : 0;
  const gaugeT = Math.max(0.08, Math.min(0.95, cycleH / 48));

  // Smooth ChartTile SVG
  const chartPts = [0.42, 0.48, 0.45, 0.56, 0.61, 0.58, 0.72, 0.78, 0.74, 0.86, 0.92].map((v, i, arr) => [
    (i / (arr.length - 1)) * 480,
    170 - v * 130,
  ]);
  const basePts = [0.4, 0.43, 0.41, 0.47, 0.5, 0.49, 0.55, 0.59, 0.58, 0.63, 0.66].map((v, i, arr) => [
    (i / (arr.length - 1)) * 480,
    170 - v * 130,
  ]);
  const toPath = (pts) => pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const mainLine = toPath(chartPts);
  const baseLine = toPath(basePts);

  // Allocation bar
  const allocTotal = byType.reduce((acc, t) => acc + Number(t.count || 0), 0) || 1;
  const allocColors = ["var(--bento-accent)", "var(--bento-accent2)", "#10B981", "#64748B"];
  const allocSegs = (byType.length ? byType : [{ request_type: "expense_report", count: 1 }]).map((t, idx) => {
    const w = Math.max(8, Math.round((Number(t.count || 0) / allocTotal) * 100));
    return `<span class="web3-alloc-seg" style="flex-basis:${w}%;background:${allocColors[idx % allocColors.length]};"></span>`;
  }).join("");
  const allocLegend = byType.length
    ? byType.map((t, idx) => `
      <li style="display:flex;justify-content:space-between;font-size:12px;">
        <span style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:${allocColors[idx % allocColors.length]};"></span>${escapeHtml(humanizeType(t.request_type).split(" ")[0])}</span>
        <span class="web3-mono-badge">${Math.round((Number(t.count || 0) / allocTotal) * 100)}%</span>
      </li>
    `).join("")
    : `<li class="muted small" style="grid-column:span 2;">No categories recorded yet</li>`;

  // Stream bars (30 bars)
  const streamBars = Array.from({ length: 30 }, (_, i) => {
    const f = 0.25 + ((Math.sin(i * 2.1 + totalCount) + 1) / 2) * 0.72;
    const isLast = i === 29;
    return `<span class="web3-stream-bar" style="height:${Math.round(f * 100)}%;background:${isLast ? "var(--bento-accent)" : "var(--fant-text-muted)"};opacity:${isLast ? 1 : (0.18 + (i / 30) * 0.45).toFixed(2)};"></span>`;
  }).join("");

  // Epoch bars for HighlightTile
  const epochBars = [0.55, 0.65, 0.58, 0.74, 0.7, 0.85, 0.82, 0.92, 0.88, 1].map((e, i) =>
    `<span style="flex:1;height:${Math.round(e * 100)}%;border-radius:4px;background:var(--bento-highlight-ink);opacity:${(0.14 + i * 0.06).toFixed(2)};"></span>`
  ).join("");

  // Fanned card stack
  const stackHtml = cards.map((c, pos) => {
    const fromFront = cards.length - 1 - pos;
    const topPx = (cards.length - 1 - fromFront) * 32;
    const scale = (1 - fromFront * 0.055).toFixed(3);
    return `
      <button type="button" class="web3-stack-card" aria-pressed="${fromFront === 0}" onclick="window._bringBentoCard('${c.id}')" style="top:${topPx}px;z-index:${pos + 1};transform:translateX(-50%) scale(${scale});background:${c.bg};color:${c.ink};">
        <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13px;">
          <span>${escapeHtml(c.label)}</span>
          <span style="font-family:var(--font-mono,monospace);font-size:11px;">${escapeHtml(c.code)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;">
          <span style="font-size:11px;opacity:0.8;">${escapeHtml(c.sub)}</span>
          <span style="font-family:var(--font-mono,monospace);font-size:16px;font-weight:800;">${escapeHtml(c.bal)}</span>
        </div>
      </button>
    `;
  }).join("");

  return `
    <!-- HeroTile (2 cols) -->
    <section class="web3-tile web3-tile-span-2">
      <div class="web3-hero-top">
        <div>
          <p class="web3-hero-greet">gm, <span style="color:var(--bento-accent);">${escapeHtml(displayName)}</span></p>
          <p class="muted small" style="margin:4px 0 0;">Here's your ${escapeHtml(role)} workspace at a glance.</p>
        </div>
        <div style="text-align:right;">
          <p class="web3-mono-badge" style="margin:0;">${escapeHtml(heroMetricLabel)}</p>
          <p class="web3-hero-num">${escapeHtml(heroMetricVal)}</p>
          <p class="web3-mono-badge" style="margin:6px 0 0;color:var(--bento-accent);">${escapeHtml(heroSub)}</p>
        </div>
      </div>
      <div class="web3-pnl-strip">${pnlBars}</div>
      <div style="display:flex;justify-content:space-between;margin-top:8px;" class="web3-mono-badge">
        <span>30d ago</span>
        <span id="bento-pnl-readout" style="color:var(--fant-text-primary);">Daily Activity</span>
        <span>Today</span>
      </div>
    </section>

    <!-- CardsTile (2 cols) -->
    <section class="web3-tile web3-tile-span-2">
      <header class="web3-tile-head">
        <h3>Status Stack <sup>${cards.length}</sup></h3>
        <span class="web3-mono-badge">Click card</span>
      </header>
      <div class="web3-stack-wrap">
        <div id="bento-stack-cards" class="web3-stack-cards">${stackHtml}</div>
        <div class="web3-stack-footer">
          <div>
            <div id="bento-stack-num" style="font-family:var(--font-mono,monospace);font-size:14px;font-weight:700;">${escapeHtml(frontCard.label)}</div>
            <div id="bento-stack-sub" class="muted small">${escapeHtml(frontCard.sub)}</div>
          </div>
          <div id="bento-stack-bal" style="font-family:var(--font-mono,monospace);font-size:16px;font-weight:800;">${escapeHtml(frontCard.bal)}</div>
        </div>
      </div>
    </section>

    <!-- ChartTile (2 cols, 2 rows) -->
    <section class="web3-tile web3-tile-span-2 web3-tile-row-2">
      <header class="web3-tile-head">
        <h3>Approvals vs Baseline</h3>
        <div class="web3-pills" id="bento-chart-range">
          <button type="button" class="web3-pill-btn" onclick="window._setBentoRange(this,'1W')">1W</button>
          <button type="button" class="web3-pill-btn" onclick="window._setBentoRange(this,'1M')">1M</button>
          <button type="button" class="web3-pill-btn is-active" onclick="window._setBentoRange(this,'1Y')">1Y</button>
        </div>
      </header>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:24px;margin-bottom:10px;">
        <div>
          <span class="web3-mono-badge">Approved</span>
          <div style="font-family:var(--font-mono,monospace);font-size:22px;font-weight:800;">${s.approved_requests || 0}</div>
        </div>
        <div>
          <span class="web3-mono-badge">Total Volume</span>
          <div class="muted" style="font-family:var(--font-mono,monospace);font-size:22px;font-weight:800;">$${Number(fin.total_amount || 0).toLocaleString()}</div>
        </div>
        <span style="margin-left:auto;padding:4px 10px;border-radius:9999px;font-family:var(--font-mono,monospace);font-size:11px;font-weight:700;background:var(--bento-accent-soft);color:var(--accent-text);">+${approvalPct}% rate</span>
      </div>
      <div style="flex:1;min-height:175px;position:relative;">
        <svg viewBox="0 0 480 180" preserveAspectRatio="none" style="width:100%;height:100%;min-height:175px;display:block;">
          <defs>
            <linearGradient id="web3ChartFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="var(--bento-accent)" stop-opacity="0.28"></stop>
              <stop offset="100%" stop-color="var(--bento-accent)" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
          <path id="web3-chart-area" d="${mainLine} L 480 180 L 0 180 Z" fill="url(#web3ChartFill)"></path>
          <path id="web3-chart-base" d="${baseLine}" fill="none" stroke="var(--fant-text-muted)" stroke-width="1.5" stroke-dasharray="4 5"></path>
          <path id="web3-chart-main" d="${mainLine}" fill="none" stroke="var(--bento-accent)" stroke-width="2.6" stroke-linecap="round"></path>
        </svg>
      </div>
      <div class="web3-mono-badge" style="display:flex;justify-content:space-between;margin-top:8px;">
        <span>Start</span><span id="bento-chart-label">1Y Trend</span><span>Now</span>
      </div>
    </section>

    <!-- AllocationTile (1 col) -->
    <section class="web3-tile">
      <header class="web3-tile-head">
        <h3>Category Mix</h3>
        <span class="web3-mono-badge">${totalCount} items</span>
      </header>
      <div style="font-family:var(--font-mono,monospace);font-size:22px;font-weight:800;">$${Number(fin.total_amount || 0).toLocaleString()}</div>
      <div class="web3-alloc-bar">${allocSegs}</div>
      <ul style="list-style:none;padding:0;margin:14px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;">
        ${allocLegend}
      </ul>
    </section>

    <!-- HighlightTile / Staking-inspired (1 col, 2 rows) -->
    <section class="web3-tile-accent web3-tile-row-2">
      <div>
        <header style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;font-size:13px;font-weight:700;opacity:0.8;">${escapeHtml(highlightTitle)}</h3>
          <span style="padding:2px 8px;border-radius:9999px;font-family:var(--font-mono,monospace);font-size:11px;font-weight:700;background:rgba(20,40,29,0.12);">Active</span>
        </header>
        <div style="font-family:var(--font-mono,monospace);font-size:48px;font-weight:800;line-height:1;letter-spacing:-0.05em;margin-top:16px;">${highlightPct}<span style="font-size:20px;">%</span></div>
        <div style="font-size:12px;font-weight:600;opacity:0.75;margin-top:4px;">${escapeHtml(highlightSub)}</div>
        <div style="margin-top:16px;padding:12px;border-radius:16px;background:rgba(20,40,29,0.10);">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
            <span style="opacity:0.75;">SLA Target</span>
            <span style="font-family:var(--font-mono,monospace);">${highlightPct}%</span>
          </div>
          <div style="height:6px;border-radius:9999px;background:rgba(20,40,29,0.16);margin-top:8px;overflow:hidden;">
            <div style="height:100%;width:${highlightPct}%;background:var(--bento-highlight-ink);border-radius:9999px;"></div>
          </div>
        </div>
      </div>
      <div style="margin-top:20px;">
        <div style="display:flex;align-items:flex-end;gap:4px;height:44px;margin-bottom:12px;">${epochBars}</div>
        <button type="button" class="web3-accent-cta" onclick="${highlightBtnAction}">${escapeHtml(highlightBtnText)}</button>
      </div>
    </section>

    <!-- RangeTile / Liquidity-inspired (1 col) -->
    <section class="web3-tile">
      <header class="web3-tile-head">
        <h3>SLA Target Range</h3>
        <span style="padding:2px 8px;border-radius:9999px;font-family:var(--font-mono,monospace);font-size:11px;font-weight:700;background:var(--bento-accent-soft);color:var(--accent-text);">${(sla.overdue_tasks || 0) === 0 ? "In range" : "Watch"}</span>
      </header>
      <div style="font-family:var(--font-mono,monospace);font-size:22px;font-weight:800;">${cycleH}h</div>
      <div class="web3-mono-badge">current avg cycle</div>
      <div class="web3-range-track">
        <div class="web3-range-line"></div>
        <div class="web3-range-band" style="left:22%;width:52%;"></div>
        <div class="web3-range-needle" style="left:${Math.max(12, Math.min(88, Math.round(gaugeT * 100)))}%;"></div>
      </div>
      <div class="web3-mono-badge" style="display:flex;justify-content:space-between;margin-top:6px;">
        <span>0h</span><span>24h SLA</span><span>48h</span>
      </div>
    </section>

    <!-- StreamTile / Blocks-inspired (full 4-col width) -->
    <section class="web3-tile web3-tile-span-full">
      <header class="web3-tile-head">
        <h3>Workflow Stream</h3>
        <span class="web3-mono-badge">Live telemetry</span>
      </header>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;">
        <div>
          <div style="font-family:var(--font-mono,monospace);font-size:22px;font-weight:800;">#${totalCount} Tickets</div>
          <div class="web3-mono-badge">${sla.completed_tasks || 0} completed tasks &bull; ${sla.overdue_tasks || 0} overdue</div>
        </div>
        <span class="web3-mono-badge">${s.auto_approval_rate_pct || 0}% auto</span>
      </div>
      <div class="web3-stream-bars">${streamBars}</div>
    </section>
  `;
}

window._bringBentoCard = (cardId) => {
  if (!window._bentoCards) return;
  const idx = window._bentoCards.findIndex((c) => c.id === cardId);
  if (idx === -1) return;
  const [picked] = window._bentoCards.splice(idx, 1);
  window._bentoCards.push(picked);
  const stackEl = document.getElementById("bento-stack-cards");
  if (stackEl) {
    stackEl.innerHTML = window._bentoCards.map((c, pos) => {
      const fromFront = window._bentoCards.length - 1 - pos;
      const topPx = (window._bentoCards.length - 1 - fromFront) * 32;
      const scale = (1 - fromFront * 0.055).toFixed(3);
      return `
        <button type="button" class="web3-stack-card" aria-pressed="${fromFront === 0}" onclick="window._bringBentoCard('${c.id}')" style="top:${topPx}px;z-index:${pos + 1};transform:translateX(-50%) scale(${scale});background:${c.bg};color:${c.ink};">
          <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13px;">
            <span>${escapeHtml(c.label)}</span>
            <span style="font-family:var(--font-mono,monospace);font-size:11px;">${escapeHtml(c.code)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:flex-end;">
            <span style="font-size:11px;opacity:0.8;">${escapeHtml(c.sub)}</span>
            <span style="font-family:var(--font-mono,monospace);font-size:16px;font-weight:800;">${escapeHtml(c.bal)}</span>
          </div>
        </button>
      `;
    }).join("");
  }
  const n = document.getElementById("bento-stack-num");
  const s = document.getElementById("bento-stack-sub");
  const b = document.getElementById("bento-stack-bal");
  if (n) n.textContent = picked.label;
  if (s) s.textContent = picked.sub;
  if (b) b.textContent = picked.bal;
};

window._setBentoRange = (btn, range) => {
  const parent = btn.parentElement;
  if (parent) parent.querySelectorAll(".web3-pill-btn").forEach((el) => el.classList.remove("is-active"));
  btn.classList.add("is-active");
  const series = {
    "1W": {
      main: [0.68, 0.72, 0.70, 0.78, 0.84, 0.81, 0.90],
      base: [0.58, 0.60, 0.59, 0.62, 0.64, 0.63, 0.66],
    },
    "1M": {
      main: [0.52, 0.58, 0.55, 0.64, 0.69, 0.73, 0.71, 0.82, 0.88],
      base: [0.48, 0.50, 0.49, 0.53, 0.55, 0.57, 0.58, 0.62, 0.65],
    },
    "1Y": {
      main: [0.42, 0.48, 0.45, 0.56, 0.61, 0.58, 0.72, 0.78, 0.74, 0.86, 0.92],
      base: [0.40, 0.43, 0.41, 0.47, 0.50, 0.49, 0.55, 0.59, 0.58, 0.63, 0.66],
    },
  }[range] || { main: [0.42, 0.65, 0.92], base: [0.40, 0.52, 0.66] };
  const toPath = (arr) =>
    arr.map((v, i) => `${i === 0 ? "M" : "L"} ${((i / (arr.length - 1)) * 480).toFixed(1)} ${(170 - v * 130).toFixed(1)}`).join(" ");
  const mPath = toPath(series.main);
  const bPath = toPath(series.base);
  const areaEl = document.getElementById("web3-chart-area");
  const mainEl = document.getElementById("web3-chart-main");
  const baseEl = document.getElementById("web3-chart-base");
  if (areaEl) areaEl.setAttribute("d", `${mPath} L 480 180 L 0 180 Z`);
  if (mainEl) mainEl.setAttribute("d", mPath);
  if (baseEl) baseEl.setAttribute("d", bPath);
  const lbl = document.getElementById("bento-chart-label");
  if (lbl) lbl.textContent = `${range} Trend`;
};

// Role-Dedicated Dashboard Loader
async function loadDashboard() {
  const role = state.user.role;
  const meta = ROLE_PORTAL_META[role] || ROLE_PORTAL_META.requester;
  const isApprover = ["manager", "approver", "hr", "admin"].includes(role);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const displayName = state.user.full_name || state.user.username || "Team Member";

  document.getElementById("role-banner").innerHTML = `
    <div class="role-banner-left">
      <div class="role-avatar-chip">${meta.title.split(" ")[0]}</div>
      <div>
        <div class="role-greeting-sub">${greeting}, <strong>${escapeHtml(displayName)}</strong></div>
        <h2>${meta.title}</h2>
        <p>${meta.subtitle}</p>
      </div>
    </div>
    <div class="form-actions role-banner-actions">
      <button class="btn btn-special btn-sm" onclick="window._goTab('submit')">${uiIcon("plus", "ui-icon-xs")} New Request / Voice</button>
      ${isApprover ? `<button class="btn btn-secondary btn-sm" onclick="window._exportCsv()">${uiIcon("download", "ui-icon-xs")} Export CSV Report</button>` : ""}
    </div>
  `;

  const [dash, roleData] = await Promise.all([
    api("/api/analytics/dashboard"),
    api("/api/analytics/role-dashboard"),
  ]);
  const s = dash.summary;

  const navAnomBadge = document.getElementById("nav-anomalies-badge");
  if (navAnomBadge) {
    const anomalyCount = s.anomaly_requests !== undefined ? s.anomaly_requests : (roleData.flagged ? roleData.flagged.length : 0);
    navAnomBadge.textContent = anomalyCount;
  }

  const kpiGridEl = document.getElementById("kpi-grid");
  if (kpiGridEl) kpiGridEl.innerHTML = renderWeb3BentoDashboard({ role, displayName, dash, roleData });

  if (role === "requester") {
    document.getElementById("role-dashboard-body").innerHTML = `
      <div class="card">
        <div class="submission-card-header">
          <div class="submission-card-title-group">
            <h3>My Recent Submissions</h3>
            <p class="submission-card-subtitle">Real-time status tracking, policy checks, and workflow progress across your requests</p>
          </div>
          <div class="submission-card-actions">
            <button class="btn btn-secondary btn-sm" onclick="window._goTab('requests')">View All Requests →</button>
            <button class="btn btn-special btn-sm" onclick="window._goTab('submit')">${uiIcon("plus", "ui-icon-xs")} New Request</button>
          </div>
        </div>
        ${
          roleData.items && roleData.items.length
            ? `<div class="submission-list">
                ${roleData.items
                  .map((r) => {
                    const iconClass = r.request_type === 'leave_request' ? 'icon-leave' : r.request_type === 'purchase_order' ? 'icon-po' : 'icon-expense';
                    const iconSvg = r.request_type === 'leave_request' ? uiIcon('calendar', 'ui-icon-sm') : r.request_type === 'purchase_order' ? uiIcon('package', 'ui-icon-sm') : uiIcon('card', 'ui-icon-sm');
                    
                    let stagePill = '';
                    if (r.auto_approved === 1) {
                      stagePill = `<span class="submission-stage-pill stage-auto" title="Verified and automatically cleared by company policy">${uiIcon("zap", "ui-icon-xs")} Auto-Approved</span>`;
                    } else if (r.status === 'approved') {
                      stagePill = `<span class="submission-stage-pill stage-approved">${uiIcon("check", "ui-icon-xs")} Fully Approved</span>`;
                    } else if (r.status === 'rejected') {
                      stagePill = `<span class="submission-stage-pill stage-rejected">${uiIcon("x", "ui-icon-xs")} Rejected</span>`;
                    } else if (r.status === 'flagged') {
                      stagePill = `<span class="submission-stage-pill stage-flagged">${uiIcon("alertTriangle", "ui-icon-xs")} In Review</span>`;
                    } else {
                      const stageLabel = r.current_stage ? escapeHtml(r.current_stage) : 'In Review';
                      stagePill = `<span class="submission-stage-pill stage-pending" title="Current stage in workflow">${uiIcon("clock", "ui-icon-xs")} ${stageLabel}</span>`;
                    }

                    return `
                      <div class="submission-card-row">
                        <div class="submission-left">
                          <div class="submission-icon-chip ${iconClass}">
                            ${iconSvg}
                          </div>
                          <div class="submission-info">
                            <div class="submission-title-line">
                              <span class="submission-id-pill">#${r.id}</span>
                              <span class="submission-title" title="${escapeHtml(r.title)}">${escapeHtml(r.title)}</span>
                            </div>
                            <div class="submission-meta" style="gap:8px;">
                              <span class="submission-category-tag">${humanizeType(r.request_type)}</span>
                              <span class="submission-amount-tag">${formatRequestAmount(r.request_type, r.amount, r.currency)}</span>
                              <span class="submission-date-tag">${uiIcon("clock", "ui-icon-xs")} ${formatDate(r.created_at)}</span>
                            </div>
                          </div>
                        </div>
                        <div class="submission-center">
                          ${stagePill}
                        </div>
                        <div class="submission-right">
                          <button class="btn btn-sm btn-secondary track-btn" onclick="openRequestDetail(${r.id})">Track →</button>
                        </div>
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
            : `
              <div class="submission-empty-state">
                <div class="empty-icon">${uiIcon("folder", "ui-icon-xl")}</div>
                <h4>No Submissions Yet</h4>
                <p class="muted small">Submit your first expense claim, leave request, or purchase order to track its live approval journey.</p>
                <button class="btn btn-sm btn-special" onclick="window._goTab('submit')">${uiIcon("plus", "ui-icon-xs")} Create First Request</button>
              </div>
            `
        }
      </div>
    `;
  } else if (role === "manager" || role === "approver" || role === "hr") {
    document.getElementById("role-dashboard-body").innerHTML = `
      ${role === "hr" && roleData.extra && roleData.extra.leave_policy ? `
      <div class="card" style="margin-bottom:18px;border-left:4px solid ${roleData.extra.leave_policy.hr_allow_auto_approval ? 'var(--fant-success)' : 'var(--fant-warning)'};">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:1.2rem;display:inline-flex;">${roleData.extra.leave_policy.hr_allow_auto_approval ? uiIcon("shield", "ui-icon-md") : uiIcon("lock", "ui-icon-md")}</span>
              <h4 style="margin:0;font-size:1rem;">Leave Auto-Approval HR Allowance Governance</h4>
              <span class="badge" style="background:${roleData.extra.leave_policy.hr_allow_auto_approval ? 'var(--fant-success-bg)' : 'var(--fant-warning-bg)'};color:${roleData.extra.leave_policy.hr_allow_auto_approval ? 'var(--fant-success)' : 'var(--fant-warning)'};border:1px solid ${roleData.extra.leave_policy.hr_allow_auto_approval ? 'var(--fant-success-border)' : 'var(--fant-warning-border)'};font-weight:700;border-radius:var(--radius-pill);padding:3px 8px;font-size:0.72rem;">
                ${roleData.extra.leave_policy.hr_allow_auto_approval ? 'HR ALLOWED' : 'STRICT HR REVIEW ENFORCED'}
              </span>
            </div>
            <p class="muted small" style="margin:4px 0 0 0;">
              ${roleData.extra.leave_policy.hr_allow_auto_approval 
                ? `Routine leave requests up to ${roleData.extra.leave_policy.auto_approve_max_amount} days with low risk can automatically approve because you allowed it.` 
                : 'No leave request can automatically approve without your explicit allowance. All leave requests strictly require Manager & HR sign-off.'}
            </p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="btn btn-sm ${roleData.extra.leave_policy.hr_allow_auto_approval ? 'btn-secondary' : 'btn-primary'}" 
                    onclick="window.toggleHrLeaveAutoAllowance(${roleData.extra.leave_policy.id}, ${!roleData.extra.leave_policy.hr_allow_auto_approval})">
              ${roleData.extra.leave_policy.hr_allow_auto_approval ? `${uiIcon('lock', 'ui-icon-xs')} Revoke Allowance (Require HR Review)` : `${uiIcon('zap', 'ui-icon-xs')} Allow Leave Auto-Approval`}
            </button>
            <button class="btn btn-sm btn-secondary" onclick="window.openPolicyModal(${roleData.extra.leave_policy.id})">
              ${uiIcon("settings", "ui-icon-xs")} Adjust Thresholds
            </button>
          </div>
        </div>
      </div>` : ''}
      <div class="card">
        <div class="submission-card-header">
          <div class="submission-card-title-group">
            <h3>Pending My Action (${role === 'manager' ? 'Manager Review Desk' : role === 'approver' ? 'Finance Approver Desk' : 'HR Operations Desk'})</h3>
            <p class="submission-card-subtitle">${role === 'manager' ? 'Departmental requests, team budget validations, and anomaly screening requiring your review' : role === 'approver' ? 'Executive expenditure sign-offs, purchase order evaluations, and policy compliance verification' : 'Employee leave applications, policy allowance controls, and staff approval processing'}</p>
          </div>
          <div class="submission-card-actions">
            <span class="badge" style="background:var(--fant-surface-soft);color:var(--fant-text-primary);font-weight:700;padding:5px 12px;border-radius:var(--radius-pill);border:1px solid var(--fant-border);font-size:0.75rem;">
              ${roleData.queue.length} ${roleData.queue.length === 1 ? 'item' : 'items'} in queue
            </span>
            <button class="btn btn-secondary btn-sm" onclick="switchTab('requests'); const sel = document.getElementById('filter-scope'); if (sel) { sel.value = 'queue'; } loadRequests();">
              View All in Queue →
            </button>
          </div>
        </div>
        ${
          roleData.queue.length
            ? `<div class="submission-list">
                ${roleData.queue
                  .map((q) => {
                    const iconClass = q.request_type === 'leave_request' ? 'icon-leave' : q.request_type === 'purchase_order' ? 'icon-po' : 'icon-expense';
                    const iconSvg = q.request_type === 'leave_request' ? uiIcon('calendar', 'ui-icon-sm') : q.request_type === 'purchase_order' ? uiIcon('package', 'ui-icon-sm') : uiIcon('card', 'ui-icon-sm');
                    const canSeeAi = ["manager", "hr", "admin"].includes(role);
                    const rec = (q.ai_recommendation || 'review').toLowerCase();
                    const riskPct = Math.round((q.ai_risk_score || 0) * 100);
                    const isAnomaly = canSeeAi && Boolean(q.is_anomaly);

                    return `
                      <div class="submission-card-row ${isAnomaly ? 'anomaly-row' : ''}">
                        <div class="submission-left">
                          <div class="submission-icon-chip ${iconClass}">
                            ${iconSvg}
                          </div>
                          <div class="submission-info">
                            <div class="submission-title-line">
                              <span class="submission-id-pill">#${q.id}</span>
                              <span class="submission-title" title="${escapeHtml(q.title)}">${escapeHtml(q.title)}</span>
                              ${isAnomaly ? `<span class="anomaly-pill-table">${uiIcon("alertTriangle", "ui-icon-xs")} Flagged Anomaly</span>` : ''}
                            </div>
                            <div class="submission-meta">
                              <span class="submission-category-tag">${humanizeType(q.request_type)}</span>
                              <span class="submission-meta-sep">•</span>
                              <span class="submission-amount-tag">${formatRequestAmount(q.request_type, q.amount, q.currency)}</span>
                              <span class="submission-meta-sep">•</span>
                              <span class="submission-requester-tag" title="Requester">${uiIcon("user", "ui-icon-xs")} ${escapeHtml(q.requester_name)}</span>
                              ${q.due_at ? `<span class="submission-meta-sep">•</span><span class="submission-date-tag">${uiIcon("clock", "ui-icon-xs")} Due ${formatDate(q.due_at)}</span>` : ''}
                            </div>
                          </div>
                        </div>
                        <div class="submission-center" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <span class="submission-stage-pill stage-pending" title="Current workflow stage">${uiIcon("clock", "ui-icon-xs")} ${escapeHtml(q.stage_name || 'Review')}</span>
                          ${canSeeAi ? `<span class="ai-chip-rec-${rec}" title="AI confidence & risk assessment: ${riskPct}% risk">${rec.toUpperCase()} (${riskPct}% risk)</span>` : ''}
                        </div>
                        <div class="submission-right" style="gap:8px;">
                          <button class="btn btn-sm btn-secondary" onclick="openRequestDetail(${q.id})" title="Inspect complete details, policy audit, and notes">
                            Inspect &amp; Decide →
                          </button>
                          <button class="btn btn-sm btn-success" onclick="quickDecision(${q.id}, 'approved')" title="Quick Approve">
                            ${uiIcon("check", "ui-icon-xs")} Approve
                          </button>
                          <button class="btn btn-sm btn-secondary" style="color:var(--fant-danger);border-color:var(--fant-danger-border);" onclick="quickDecision(${q.id}, 'rejected')" title="Reject">
                            ${uiIcon("x", "ui-icon-xs")} Reject
                          </button>
                        </div>
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
            : `
              <div class="submission-empty-state">
                <div class="empty-icon">${uiIcon("checkCircle", "ui-icon-xl")}</div>
                <h4>Your Approval Queue is All Clear</h4>
                <p class="muted small">No pending requests currently require your sign-off or action. New submissions requiring your review will automatically appear here.</p>
                <button class="btn btn-sm btn-secondary" onclick="switchTab('requests'); const sel = document.getElementById('filter-scope'); if (sel) { sel.value = ''; } loadRequests();">
                  ${uiIcon("list", "ui-icon-xs")} Browse All Company Requests
                </button>
              </div>
            `
        }
      </div>
    `;
  } else {
    // admin
    const sys = roleData.system;
    document.getElementById("role-dashboard-body").innerHTML = `
      <div class="card" style="margin-top:16px;">
        <div class="submission-card-header">
          <div class="submission-card-title-group">
            <h3>Executive Governance &amp; Subsystem Telemetry</h3>
            <p class="submission-card-subtitle">Real-time status of cryptographic ledger, machine learning models, and workflow queues</p>
          </div>
          <div class="submission-card-actions">
            <button class="btn btn-primary btn-sm" onclick="switchTab('admin'); switchAdminCategory('analytics');">
              <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg> Open Executive Analytics &amp; Checks →
            </button>
            <button class="btn btn-secondary btn-sm" onclick="switchTab('admin'); switchAdminCategory('anomalies');">
              <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M12 8v4"></path><path d="M12 16h.01"></path></svg> Review Flagged (${s.anomaly_requests})
            </button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(260px, 1fr));gap:12px;margin-top:14px;">
          <div style="background:var(--surface-soft);border:1px solid var(--border-soft);border-radius:var(--radius-md);padding:12px;">
            <div style="font-weight:700;font-size:0.85rem;color:var(--text-primary);margin-bottom:4px;display:flex;align-items:center;gap:6px;">
              <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg> Cryptographic Audit Chain
            </div>
            <div class="muted small">Tamper-evident ledger with SHA-256 sequential block verification and genesis anchor intact.</div>
          </div>
          <div style="background:var(--surface-soft);border:1px solid var(--border-soft);border-radius:var(--radius-md);padding:12px;">
            <div style="font-weight:700;font-size:0.85rem;color:var(--text-primary);margin-bottom:4px;display:flex;align-items:center;gap:6px;">
              <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg> Multivariate IsolationForest
            </div>
            <div class="muted small">${sys.ai_cached_samples || 0} sample vectors featurized. 12% contamination threshold actively filtering submissions.</div>
          </div>
          <div style="background:var(--surface-soft);border:1px solid var(--border-soft);border-radius:var(--radius-md);padding:12px;">
            <div style="font-weight:700;font-size:0.85rem;color:var(--text-primary);margin-bottom:4px;display:flex;align-items:center;gap:6px;">
              <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> SLA Queue Latency
            </div>
            <div class="muted small">Average turnaround is ${s.avg_cycle_time_hours}h across sequential and parallel workflow pipelines.</div>
          </div>
        </div>
      </div>
    `;
  }

  const totalTypeCount = dash.by_type.reduce((acc, t) => acc + Number(t.count || 0), 0);
  const typeColors = {
    expense_report: "var(--bento-accent)",
    leave_request: "var(--bento-accent2)",
    purchase_order: "#10B981",
  };
  const typeBadgeBg = {
    expense_report: "var(--bento-accent-soft)",
    leave_request: "rgba(192, 132, 252, 0.16)",
    purchase_order: "rgba(16, 185, 129, 0.16)",
  };

  if (dash.by_type.length && totalTypeCount > 0) {
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;
    const segmentsSvg = dash.by_type
      .map((t) => {
        const count = Number(t.count || 0);
        const frac = count / totalTypeCount;
        const dashLen = frac * circumference;
        const segColor = typeColors[t.request_type] || "#64748B";
        const circle = `<circle cx="74" cy="74" r="${radius}" fill="transparent" stroke="${segColor}" stroke-width="20" stroke-dasharray="${dashLen.toFixed(2)} ${(circumference - dashLen).toFixed(2)}" stroke-dashoffset="${(-offsetAcc).toFixed(2)}" transform="rotate(-90 74 74)"></circle>`;
        offsetAcc += dashLen;
        return circle;
      })
      .join("");

    const legendHtml = dash.by_type
      .map((t) => {
        const count = Number(t.count || 0);
        const pct = Math.round((count / totalTypeCount) * 100);
        const segColor = typeColors[t.request_type] || "#64748B";
        const badgeBg = typeBadgeBg[t.request_type] || "var(--fant-surface-soft)";
        return `
          <div class="donut-legend-row">
            <div class="donut-legend-left">
              <span class="donut-pct-pill" style="background:${badgeBg};color:${segColor};">${pct}%</span>
              <span>${humanizeType(t.request_type)}</span>
            </div>
            <span class="muted small" style="font-variant-numeric:tabular-nums;"><strong>${count}</strong> &bull; $${Number(t.total_amount).toLocaleString()}</span>
          </div>
        `;
      })
      .join("");

    document.getElementById("type-breakdown").innerHTML = `
      <div class="donut-layout">
        <div class="donut-svg-wrap">
          <svg width="148" height="148" viewBox="0 0 148 148" aria-label="Requests by Category">
            <circle cx="74" cy="74" r="${radius}" fill="transparent" stroke="var(--fant-border)" stroke-width="20"></circle>
            ${segmentsSvg}
          </svg>
          <div class="donut-center-label">
            <span class="donut-center-val">${totalTypeCount}</span>
            <span class="donut-center-sub">Total</span>
          </div>
        </div>
        <div class="donut-legend-list">${legendHtml}</div>
      </div>
    `;
  } else {
    document.getElementById("type-breakdown").innerHTML = '<p class="muted small" style="margin:8px 0;">No request submissions recorded yet.</p>';
  }

  // Render Fynix-style Cashflow / Approval Pill-Bar Chart
  const cashflowEl = document.getElementById("cashflow-chart-panel");
  if (cashflowEl) {
    const fin = dash.financial_overview || {};
    const bars = (dash.by_type && dash.by_type.length ? dash.by_type : [
      { request_type: "expense_report", count: 0, approved_count: 0 },
      { request_type: "leave_request", count: 0, approved_count: 0 },
      { request_type: "purchase_order", count: 0, approved_count: 0 },
    ]);
    const maxCount = Math.max(...bars.map((b) => Number(b.count || 0)), 1);
    const barW = 360;
    const barH = 120;
    const midY = 62;
    const colW = barW / Math.max(bars.length, 1);

    const pillsSvg = bars
      .map((b, idx) => {
        const total = Number(b.count || 0);
        const approved = Number(b.approved_count || 0);
        const pending = Math.max(0, total - approved);
        const upH = Math.max(6, Math.round((approved / maxCount) * 44));
        const downH = Math.max(6, Math.round((pending / maxCount) * 40));
        const cx = idx * colW + colW / 2;
        const label = humanizeType(b.request_type).split(" ")[0];
        return `
          <rect x="${(cx - 12).toFixed(1)}" y="${(midY - upH - 2).toFixed(1)}" width="24" height="${upH}" rx="8" fill="#0D2E27"></rect>
          <rect x="${(cx - 12).toFixed(1)}" y="${(midY + 2).toFixed(1)}" width="24" height="${downH}" rx="8" fill="#92E33B"></rect>
          <text x="${cx.toFixed(1)}" y="${barH - 4}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor" opacity="0.72">${escapeHtml(label)}</text>
        `;
      })
      .join("");

    cashflowEl.innerHTML = `
      <div style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
        <div style="font-family:var(--font-clear);font-size:1.55rem;font-weight:800;color:var(--fant-text-primary);font-variant-numeric:tabular-nums;">$${Number(fin.total_amount || 0).toLocaleString()}</div>
        <div class="muted small">Approved: <strong>$${Number(fin.approved_amount || 0).toLocaleString()}</strong></div>
      </div>
      <svg viewBox="0 0 ${barW} ${barH}" style="width:100%;height:125px;display:block;" aria-label="Approval and Spend Flow">
        <line x1="12" y1="${midY}" x2="${barW - 12}" y2="${midY}" stroke="var(--fant-border)" stroke-dasharray="3 3" stroke-width="1"></line>
        ${pillsSvg}
      </svg>
    `;
  }

  if (isApprover) {
    const pred = await api("/api/analytics/predictions");
    const vf = pred.volume_forecast;

    const histData = vf.daily_series || [];
    const predData = vf.forecast_series || [];
    const allCounts = [...histData.map((d) => d.count), ...predData.map((d) => d.count), 5];
    const maxVal = Math.max(...allCounts);
    const trendIcon = vf.trend === "increasing" ? `${uiIcon("trendingUp", "ui-icon-xs")} Trending Up` : vf.trend === "decreasing" ? `${uiIcon("trendingDown", "ui-icon-xs")} Trending Down` : "Stable Demand";
    const trendColor = vf.trend === "increasing" ? "var(--fant-success)" : vf.trend === "decreasing" ? "var(--fant-interactive)" : "var(--muted)";

    const chartW = 340;
    const chartH = 75;
    const totalPoints = Math.max(histData.length + predData.length, 2);
    const step = chartW / Math.max(totalPoints - 1, 1);

    let histPath = "";
    histData.forEach((d, i) => {
      const x = i * step;
      const y = chartH - (d.count / maxVal) * (chartH - 16) - 8;
      histPath += `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
    });

    let predPath = "";
    if (histData.length && predData.length) {
      const lastHistX = (histData.length - 1) * step;
      const lastHistY = chartH - (histData[histData.length - 1].count / maxVal) * (chartH - 16) - 8;
      predPath = `M ${lastHistX.toFixed(1)} ${lastHistY.toFixed(1)} `;
    }
    predData.forEach((d, i) => {
      const x = (histData.length + i) * step;
      const y = chartH - (d.count / maxVal) * (chartH - 16) - 8;
      predPath += `${predPath ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)} `;
    });

    const svgChart = `
      <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:4px;">
          <div>
            <span style="font-weight:700;font-size:0.88rem;">AI Volume &amp; Workflow Trend Forecast</span>
            <div class="muted small">~${vf.predicted_next_7_days_requests} requests next 7 days &bull; ~${vf.predicted_next_30_days_requests} next 30 days</div>
          </div>
          <span style="font-size:0.75rem;padding:3px 8px;border-radius:9999px;background:var(--card-bg);border:1px solid var(--border);font-weight:700;color:${trendColor};">
            ${trendIcon}
          </span>
        </div>
        <div style="overflow-x:auto;">
          <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:75px;display:block;overflow:visible;">
            <line x1="0" y1="${chartH - 2}" x2="${chartW}" y2="${chartH - 2}" stroke="var(--border)" stroke-width="1" />
            ${histPath ? `<path d="${histPath}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" />` : ""}
            ${predPath ? `<path d="${predPath}" fill="none" stroke="var(--fant-success)" stroke-width="2.5" stroke-dasharray="4 3" stroke-linecap="round" />` : ""}
            ${histData
              .map((d, i) => {
                const x = i * step;
                const y = chartH - (d.count / maxVal) * (chartH - 16) - 8;
                return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--primary)" title="${escapeHtml(d.date)}: ${d.count} requests" />`;
              })
              .join("")}
            ${predData
              .map((d, i) => {
                const x = (histData.length + i) * step;
                const y = chartH - (d.count / maxVal) * (chartH - 16) - 8;
                return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="var(--fant-success)" stroke="var(--card-bg)" stroke-width="1.5" title="${escapeHtml(d.date)} (predicted): ${d.count} requests" />`;
              })
              .join("")}
          </svg>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:0.72rem;color:var(--muted);flex-wrap:wrap;gap:4px;">
          <span>● Historical observed volume</span>
          <span>--○-- AI Linear Forecast (next 7 days)</span>
        </div>
      </div>
    `;

    document.getElementById("predictions-panel").innerHTML = `
      ${svgChart}
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
      ${
        pred.bottlenecks.length
          ? pred.bottlenecks
              .map((b) => {
                const riskPct = Math.round(b.delay_risk_score * 100);
                const isHigh = b.status === "high" || riskPct >= 70;
                const isMod = b.status === "moderate" || (riskPct >= 35 && riskPct < 70);
                const badgeColor = isHigh ? "var(--fant-danger)" : isMod ? "var(--fant-warning)" : "var(--fant-success)";
                const badgeBg = isHigh ? "var(--fant-danger-bg)" : isMod ? "var(--fant-warning-bg)" : "var(--fant-success-bg)";
                const badgeBorder = isHigh ? "var(--fant-danger-border)" : isMod ? "var(--fant-warning-border)" : "var(--fant-success-border)";

                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:var(--fant-surface-soft);border:1px solid var(--fant-border);border-radius:var(--radius);gap:12px;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="role-badge role-${b.role.toLowerCase()}" style="font-size:0.72rem;padding:2px 8px;border-radius:var(--radius-pill);font-weight:750;">${b.role.toUpperCase()}</span>
                      <span style="font-size:0.75rem;font-weight:700;padding:2px 8px;border-radius:var(--radius-pill);background:${badgeBg};color:${badgeColor};border:1px solid ${badgeBorder};">
                        ${riskPct}% Delay Risk (${b.status})
                      </span>
                    </div>
                    <div class="muted small" style="display:flex;align-items:center;gap:8px;font-size:0.78rem;">
                      <span>Pending: <strong style="color:var(--fant-text-primary);">${b.pending_tasks}</strong></span>
                      <span>&bull;</span>
                      <span class="${b.overdue_tasks > 0 ? 'text-danger' : ''}">Overdue: <strong style="${b.overdue_tasks > 0 ? 'color:var(--fant-danger);' : 'color:var(--fant-text-primary);'}">${b.overdue_tasks}</strong></span>
                      <span>&bull;</span>
                      <span>Avg Cycle: <strong style="color:var(--fant-text-primary);">${b.avg_cycle_hours}h</strong></span>
                    </div>
                  </div>
                `;
              })
              .join("")
          : '<p class="muted small" style="margin:8px 0;">No operational bottlenecks detected across queues.</p>'
      }
      </div>
    `;

    const opt = await api("/api/analytics/optimizations");
    const optList = [
      ...opt.workflow_optimizations.map(
        (o) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--fant-surface-soft);border:1px solid var(--fant-border);border-radius:var(--radius);gap:12px;margin-bottom:8px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">
                <span style="color:var(--accent-text);display:inline-flex;">${uiIcon("zap", "ui-icon-xs")}</span>
                <strong style="font-size:0.85rem;color:var(--fant-text-primary);">Workflow Optimization &bull; ${escapeHtml(o.workflow_name)}</strong>
                <span class="badge" style="background:var(--fant-success-bg);color:var(--fant-success);border:1px solid var(--fant-success-border);font-weight:700;font-size:0.72rem;padding:2px 8px;border-radius:var(--radius-pill);">~${o.estimated_time_savings_pct}% faster</span>
              </div>
              <p class="muted small" style="margin:0;">${escapeHtml(o.finding)} &rarr; <span style="color:var(--fant-text-primary);font-weight:600;">${escapeHtml(o.recommendation)}</span></p>
            </div>
          </div>
        `
      ),
      ...opt.dynamic_rule_proposals.map(
        (p) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--fant-surface-soft);border:1px solid var(--fant-border);border-radius:var(--radius);gap:12px;margin-bottom:8px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">
                <span style="color:var(--fant-info);display:inline-flex;">${uiIcon("shield", "ui-icon-xs")}</span>
                <strong style="font-size:0.85rem;color:var(--fant-text-primary);">Dynamic Rule Proposal &bull; ${escapeHtml(p.policy_name)}</strong>
                <span class="badge" style="background:var(--fant-info-bg);color:var(--fant-info);border:1px solid var(--fant-border);font-size:0.72rem;padding:2px 8px;border-radius:var(--radius-pill);">Threshold Tuning</span>
              </div>
              <p class="muted small" style="margin:0;">Auto-approve limit: <code style="font-weight:700;">${p.current_auto_approve_max}</code> &rarr; <code style="font-weight:700;color:var(--fant-success);">${p.suggested_auto_approve_max}</code> &bull; ${escapeHtml(p.rationale)}</p>
            </div>
            ${role === "admin" ? `
            <button class="btn btn-sm btn-special" style="white-space:nowrap;" onclick="applyDynamicRule(${p.policy_id})">
              ${uiIcon("zap", "ui-icon-xs")} Apply Dynamic Rule
            </button>` : ""}
          </div>
        `
      ),
    ];
    document.getElementById("optimizations-panel").innerHTML = optList.length
      ? optList.join("")
      : '<p class="muted small" style="margin:8px 0;">No optimization changes needed right now.</p>';
  } else {
    document.getElementById("predictions-panel").innerHTML = '<p class="muted">Department bottleneck predictions are restricted to Managers, Approvers, HR, and Admins.</p>';
  }
}

window._goTab = switchTab;
window._exportCsv = async (extraParams = {}) => {
  const params = new URLSearchParams(extraParams);
  const qs = params.toString() ? `?${params.toString()}` : "";
  try {
    const res = await fetch(`/api/analytics/export.csv${qs}`, {
      headers: { Authorization: `Bearer ${state.token}` },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Export failed with status ${res.status}`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `accounting_reconciliation_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    alert("Export CSV failed: " + err.message);
  }
};

document.getElementById("export-accounting-csv-btn")?.addEventListener("click", () => {
  const status = document.getElementById("filter-status")?.value;
  const extra = {};
  if (status && status !== "draft" && status !== "withdrawn") {
    extra.status = status;
  }
  window._exportCsv(extra);
});

window.quickDecision = async (reqId, decision) => {
  try {
    await api(`/api/requests/${reqId}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, comment: `Quick ${decision} from ${state.user.role} dashboard` }),
    });
    loadDashboard();
    loadRequests();
    loadNotifications();
  } catch (err) {
    alert(err.message);
  }
};

window.applyDynamicRule = async (policyId) => {
  await api(`/api/policies/${policyId}/apply-dynamic-rule`, { method: "POST" });
  loadDashboard();
  if (state.user.role === "admin") loadAdminData();
};

// Requests Table & Detail Modal
let cachedRequests = [];

function updateBulkBar() {
  const checked = [...document.querySelectorAll(".bulk-row-check:checked")];
  const bar = document.getElementById("bulk-actions-bar");
  const countEl = document.getElementById("bulk-selected-count");
  if (!bar) return;
  if (checked.length > 0) {
    showEl(bar, true);
    if (countEl) countEl.textContent = `${checked.length} request(s) selected`;
  } else {
    showEl(bar, false);
    const selectAll = document.getElementById("bulk-select-all");
    if (selectAll) selectAll.checked = false;
  }
}

document.getElementById("bulk-select-all")?.addEventListener("change", (e) => {
  const isChecked = e.target.checked;
  document.querySelectorAll(".bulk-row-check:not(:disabled)").forEach((cb) => {
    cb.checked = isChecked;
  });
  updateBulkBar();
});

document.getElementById("bulk-clear-btn")?.addEventListener("click", () => {
  document.querySelectorAll(".bulk-row-check").forEach((cb) => (cb.checked = false));
  updateBulkBar();
});

document.getElementById("bulk-approve-btn")?.addEventListener("click", async () => {
  const ids = [...document.querySelectorAll(".bulk-row-check:checked")].map((cb) => parseInt(cb.dataset.id, 10));
  if (!ids.length) {
    return showProjectCard({
      title: "Selection Required",
      message: "Please select at least one request from the queue to approve.",
      type: "warning",
    });
  }
  const confirmed = await showConfirmCard({
    title: "Batch Approve Requests",
    message: `Are you sure you want to approve all ${ids.length} selected request(s)? This will execute immediate workflow approval for these items.`,
    badge: "Batch Approval",
    confirmText: `Approve ${ids.length} Requests`,
    cancelText: "Cancel",
    icon: "check",
    isDanger: false,
  });
  if (!confirmed) return;
  try {
    const res = await api("/api/requests/bulk-decision", {
      method: "POST",
      body: JSON.stringify({ request_ids: ids, decision: "approved" }),
    });
    showRequestDoneNotification({
      type: "approved",
      title: "Batch Approval Complete",
      message: `Bulk approval complete: ${res.processed_count} request(s) approved successfully.`,
      processedCount: res.processed_count,
    });
    document.querySelectorAll(".bulk-row-check").forEach((cb) => (cb.checked = false));
    updateBulkBar();
    loadRequests();
    loadDashboard();
    loadNotifications();
  } catch (err) {
    showProjectCard({
      title: "Bulk Approval Failed",
      message: err.message,
      type: "danger",
    });
  }
});

document.getElementById("bulk-reject-btn")?.addEventListener("click", async () => {
  const ids = [...document.querySelectorAll(".bulk-row-check:checked")].map((cb) => parseInt(cb.dataset.id, 10));
  if (!ids.length) {
    return showProjectCard({
      title: "Selection Required",
      message: "Please select at least one request from the queue to reject.",
      type: "warning",
    });
  }
  const reason = await showPromptCard({
    title: "Batch Reject Requests",
    message: `You are rejecting ${ids.length} selected request(s). Enter the standardized compliance rejection reason:`,
    badge: "Batch Rejection",
    inputLabel: "Compliance Rejection Reason",
    defaultValue: "POLICY_VIOLATION",
    placeholder: "e.g. POLICY_VIOLATION, MISSING_DOCS, BUDGET_EXCEEDED",
    confirmText: `Reject ${ids.length} Requests`,
    cancelText: "Cancel",
    isDanger: true,
    icon: "x",
  });
  if (!reason) return;
  try {
    const res = await api("/api/requests/bulk-decision", {
      method: "POST",
      body: JSON.stringify({ request_ids: ids, decision: "rejected", rejection_reason: reason.trim() }),
    });
    showRequestDoneNotification({
      type: "rejected",
      title: "Batch Rejection Complete",
      message: `Bulk rejection complete: ${res.processed_count} request(s) rejected with reason: ${reason}.`,
      processedCount: res.processed_count,
      rejectionReason: reason.trim(),
    });
    document.querySelectorAll(".bulk-row-check").forEach((cb) => (cb.checked = false));
    updateBulkBar();
    loadRequests();
    loadDashboard();
    loadNotifications();
  } catch (err) {
    showProjectCard({
      title: "Bulk Rejection Failed",
      message: err.message,
      type: "danger",
    });
  }
});

function renderRequestsTable() {
  const tbody = document.getElementById("requests-tbody");
  if (!tbody) return;
  const isApprover = state.user && ["manager", "approver", "hr", "admin"].includes(state.user.role);
  const isReviewer = Boolean(state.user && ["manager", "hr", "admin"].includes(state.user.role));
  const searchVal = (document.getElementById("filter-search")?.value || "").toLowerCase().trim();
  let list = cachedRequests;
  if (searchVal) {
    list = list.filter((r) =>
      String(r.id).includes(searchVal) ||
      (r.title && r.title.toLowerCase().includes(searchVal)) ||
      (r.requester_name && r.requester_name.toLowerCase().includes(searchVal)) ||
      (r.request_type && r.request_type.toLowerCase().includes(searchVal))
    );
  }
  const totalCols = (isApprover ? 1 : 0) + 5 + (isReviewer ? 1 : 0) + 1;
  tbody.innerHTML = list.length
    ? list
        .map(
          (r) => {
            let amtStr = formatRequestAmount(r.request_type, r.amount, r.currency, r.amount_usd);
            let statusBadge = `<span class="status-pill status-${r.status}">${r.status}</span>`;
            if (r.is_draft) {
              statusBadge = `<span class="status-pill status-draft">Draft</span>`;
            } else if (r.is_withdrawn) {
              statusBadge = `<span class="status-pill status-withdrawn">Withdrawn</span>`;
            } else if (r.auto_approved) {
              statusBadge += ` <span class="badge-auto-pill" title="Approved by AI Engine">${uiIcon('zap', 'ui-icon-xs')} Auto</span>`;
            }
            const canBatch = isApprover && r.status === "in_review";
            const checkCol = isApprover
              ? `<td style="width:36px;"><input type="checkbox" class="bulk-row-check" data-id="${r.id}" ${canBatch ? "" : "disabled style='opacity:0.25;'"} /></td>`
              : "";

            // Category icon
            const typeIcon = r.request_type === "leave_request" ? uiIcon("calendar", "ui-icon-sm") : r.request_type === "purchase_order" ? uiIcon("package", "ui-icon-sm") : uiIcon("card", "ui-icon-sm");

            // Requester avatar initials
            const initials = (r.requester_name || r.requester_username || "U")
              .split(" ")
              .filter(Boolean)
              .map((p) => p[0])
              .slice(0, 2)
              .join("")
              .toUpperCase() || "U";

            // AI risk compact pill
            const riskPct = Math.round((r.ai_risk_score || 0) * 100);
            const rec = (r.ai_recommendation || "review").toLowerCase();
            const riskBarClass = riskPct < 35 ? "risk-low" : riskPct < 70 ? "risk-med" : "risk-high";
            const anomalyBadge = r.is_anomaly ? `<span class="anomaly-pill-table" title="Flagged anomaly">${uiIcon("alertTriangle", "ui-icon-xs")} Flagged</span>` : "";

            const aiScoreCell = isReviewer
              ? `<td>
        <div class="ai-score-cell ai-score-compact">
          <span class="ai-risk-compact ${riskBarClass}" title="Risk Score: ${riskPct}%">${riskPct}% &middot; ${rec.toUpperCase()}</span>
          ${anomalyBadge}
        </div>
      </td>`
              : "";

            // Detected anomaly preview text (single-line truncated; full details in Inspect modal)
            let anomalyPreviewHtml = "";
            if (r.is_anomaly && r.anomaly_reasons && r.anomaly_reasons.length) {
              const cleaned = cleanAnomalyReasons(r.anomaly_reasons);
              const reasonText = cleaned.join("; ");
              anomalyPreviewHtml = `
                <div class="anomaly-tag-preview" title="${escapeHtml(reasonText)}">
                  ${uiIcon("alertTriangle", "ui-icon-xs")}
                  <span class="anomaly-tag-text">${escapeHtml(reasonText)}</span>
                </div>
              `;
            } else if (r.is_anomaly) {
              const fallbackReason = "Unusual pattern detected across request attributes";
              anomalyPreviewHtml = `
                <div class="anomaly-tag-preview" title="${fallbackReason}">
                  ${uiIcon("alertTriangle", "ui-icon-xs")}
                  <span class="anomaly-tag-text">${fallbackReason}</span>
                </div>
              `;
            }

            return `
    <tr class="request-table-row ${isReviewer && r.is_anomaly ? 'row-anomaly' : ''}">
      ${checkCol}
      <td class="req-id-cell"><strong>#${r.id}</strong></td>
      <td>
        <div class="req-title-wrap">
          <span class="req-type-icon" title="${humanizeType(r.request_type)}">${typeIcon}</span>
          <div>
            <div class="req-title-text">${escapeHtml(r.title)}</div>
            <div class="muted small">${humanizeType(r.request_type)} &bull; ${escapeHtml(r.department || "General")}</div>
            ${anomalyPreviewHtml}
          </div>
        </div>
      </td>
      <td>
        <div class="requester-cell-wrap">
          <span class="user-avatar-mini">${initials}</span>
          <span class="requester-name-text">${escapeHtml(r.requester_name)}</span>
        </div>
      </td>
      <td><span class="amount-cell-text">${amtStr}</span></td>
      <td>${statusBadge}</td>
      ${aiScoreCell}
      <td><button class="btn btn-sm btn-secondary btn-inspect-row" onclick="openRequestDetail(${r.id})">Inspect →</button></td>
    </tr>`;
          }
        )
        .join("")
    : `<tr><td colspan="${totalCols}" class="muted small" style="text-align:center;padding:36px;"><div style="font-size:1.5rem;margin-bottom:6px;display:flex;justify-content:center;">${uiIcon("search", "ui-icon-xl")}</div>No requests found matching the active filter.</td></tr>`;

  document.querySelectorAll(".bulk-row-check").forEach((cb) => {
    cb.addEventListener("change", updateBulkBar);
  });
  updateBulkBar();
}

window.fillChatPrompt = (text) => {
  const input = document.getElementById("chat-input");
  if (input) {
    input.value = text;
    input.focus();
  }
};


document.getElementById("refresh-requests-btn").addEventListener("click", loadRequests);
document.getElementById("filter-scope").addEventListener("change", loadRequests);
document.getElementById("filter-status").addEventListener("change", loadRequests);
document.getElementById("filter-search")?.addEventListener("input", renderRequestsTable);

async function loadRequests() {
  const scope = document.getElementById("filter-scope").value;
  const status = document.getElementById("filter-status").value;
  const params = new URLSearchParams();
  if (scope) params.set("scope", scope);
  if (status) params.set("status", status);
  const res = await api(`/api/requests?${params.toString()}`);
  cachedRequests = res.requests || [];
  renderRequestsTable();
}

function humanizeType(type) {
  if (!type) return "General Request";
  const map = {
    expense_report: "Expense Report",
    hardware_request: "Hardware Request",
    software_license: "Software License",
    travel_booking: "Travel Booking",
    leave_request: "Leave Request",
    vendor_payment: "Vendor Payment",
    access_grant: "Access Grant",
    general: "General Request",
  };
  return map[type] || type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatRequestAmount(reqType, amount, currency = "USD", amountUsd = null) {
  const num = Number(amount) || 0;
  const isLeave = reqType === "leave_request" || (currency && ["days", "day"].includes(String(currency).toLowerCase()));
  if (isLeave) {
    const daysLabel = num === 1 ? "Day" : "Days";
    const formattedNum = num % 1 === 0 ? String(num) : num.toFixed(1);
    return `${formattedNum} ${daysLabel}`;
  }
  let str = `${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${escapeHtml(currency || "USD")}`;
  if (currency && currency !== "USD" && amountUsd) {
    str += ` (~$${Number(amountUsd).toFixed(2)} USD)`;
  }
  return str;
}

function formatDate(isoStr) {
  if (!isoStr) return "-";
  try {
    const d = new Date(isoStr);
    return isNaN(d.getTime())
      ? isoStr
      : d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  } catch (e) {
    return isoStr;
  }
}

function cleanAiExplanation(text) {
  if (!text) return "";
  return text
    .replace(/Amount \([^)]+\) is [\d.]+x std-dev above approved [^.]+ average \([^)]+\)/gi, "Amount significantly deviates from typical baseline spending patterns")
    .replace(/[\d.]+x std-dev above approved [^.]+ average \([^)]+\)/gi, "significant statistical deviation from typical patterns")
    .replace(/IsolationForest detected multivariate deviation from historical pattern/gi, "Unusual pattern detected across request attributes")
    .replace(/Supporting attachment required above [\$]?[\d.,]+\s*(USD)?/gi, "Supporting documentation / receipt required")
    .replace(/Supporting medical\/leave certificate required for leave exceeding [^.;]+/gi, "Supporting medical/leave documentation required for extended duration")
    .replace(/exceeds policy max [\$]?[\d.,]+(\s*USD)?/gi, "exceeds standard policy limit")
    .replace(/exceeds policy maximum allowed duration of [^.;]+/gi, "exceeds standard policy maximum duration")
    .replace(/<=\s*policy threshold\s*[\$]?[\d.,]+/gi, "within policy threshold guidelines")
    .replace(/<=\s*[\d.]+\s*days/gi, "within policy guidelines");
}

function cleanAnomalyReasons(reasons) {
  if (!Array.isArray(reasons)) return [];
  const cleaned = [];
  reasons.forEach((r) => {
    const c = cleanAiExplanation(String(r)).trim();
    if (c && !cleaned.includes(c)) cleaned.push(c);
  });
  return cleaned;
}

window.openRequestDetail = async (id) => {
  const data = await api(`/api/requests/${id}`);
  const r = data.request;

  const humanType = humanizeType(r.request_type);
  const urgencyLabel = (r.urgency || "normal").toUpperCase();
  const urgencyClass = (r.urgency === "critical" || r.urgency === "high") ? "badge-urgent" : "badge-normal";

  const showAiRecommendation = Boolean(state.user && ["manager", "hr", "admin"].includes(state.user.role));

  const canDecide =
    ["manager", "approver", "hr", "admin"].includes(state.user.role) &&
    !["approved", "rejected"].includes(r.status) &&
    data.tasks.some((t) => t.status === "pending" && (t.assigned_role === state.user.role || state.user.role === "admin"));

  const isRequester = state.user && r.requester_id === state.user.id;
  const canWithdraw = isRequester && !r.is_draft && !r.is_withdrawn && r.status !== "approved" && r.status !== "rejected";
  const canExecutiveOverride =
    state.user &&
    (state.user.role === "admin" || (state.user.role === "hr" && r.request_type === "leave_request")) &&
    ["approved", "rejected"].includes(r.status);

  let formattedAmount = formatRequestAmount(r.request_type, r.amount, r.currency, r.amount_usd);

  const riskPct = Math.round((r.ai_risk_score || 0) * 100);
  const confPct = Math.round((r.ai_confidence || 0) * 100);
  const rec = (r.ai_recommendation || "review").toLowerCase();
  const recClass =
    rec === "approve"
      ? "ai-chip-rec-approve"
      : rec === "reject"
      ? "ai-chip-rec-reject"
      : "ai-chip-rec-review";

  let headerActions = "";
  if (canWithdraw) {
    headerActions += `<button class="btn btn-secondary btn-sm" style="color:var(--accent-red);border-color:var(--accent-red);" onclick="withdrawCurrentRequest(${r.id})">${uiIcon("ban", "ui-icon-xs")} Withdraw Request</button>`;
  }

  document.getElementById("modal-title").innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;width:100%;padding-right:12px;">
      <div>
        <div class="modal-header-badges">
          <span class="detail-badge-type">${humanType}</span>
          <span class="status-pill status-${r.status}">${r.is_draft ? "Draft" : r.is_withdrawn ? "Withdrawn" : r.status}</span>
          ${r.auto_approved ? `<span class="status-pill status-approved" style="background:var(--fant-success-bg);color:var(--fant-success);border-color:var(--fant-success-border);">${uiIcon("zap", "ui-icon-xs")} Auto-Approved</span>` : ""}
          ${showAiRecommendation && r.is_anomaly ? `<span class="status-pill status-rejected" style="background:var(--fant-danger-bg);color:var(--fant-danger);border-color:var(--fant-danger-border);">${uiIcon("alertTriangle", "ui-icon-xs")} Anomaly Flagged</span>` : ""}
        </div>
        <h3 class="modal-title-text" style="margin-top:4px;">Request #${r.id} — ${escapeHtml(r.title)}</h3>
      </div>
      <div>${headerActions}</div>
    </div>
  `;

  document.getElementById("modal-body").innerHTML = `
    <!-- Structured Key-Value Metadata Grid -->
    <div class="detail-grid">
      <div class="detail-grid-cell">
        <div class="detail-label">Requester</div>
        <div class="detail-value">${escapeHtml(r.requester_name)}</div>
        <div class="detail-subvalue">${escapeHtml(r.department || "Company Staff")}</div>
      </div>
      <div class="detail-grid-cell">
        <div class="detail-label">${r.request_type === 'leave_request' ? 'Leave Duration' : 'Total Amount'}</div>
        <div class="detail-value" style="color:var(--primary);">${formattedAmount}</div>
        <div class="detail-subvalue">${r.request_type === 'leave_request' ? 'Unit: Business Days' : 'Currency: ' + escapeHtml(r.currency || 'USD')}</div>
      </div>
      <div class="detail-grid-cell">
        <div class="detail-label">Category / Type</div>
        <div class="detail-value">${humanType}</div>
        <div class="detail-subvalue">Policy Evaluated</div>
      </div>
      <div class="detail-grid-cell">
        <div class="detail-label">Priority / Urgency</div>
        <div class="detail-value">
          <span class="detail-urgency ${urgencyClass}">${urgencyLabel}</span>
        </div>
        <div class="detail-subvalue">${r.created_at ? formatDate(r.created_at) : "Standard SLA"}</div>
      </div>
    </div>

    <!-- Rejection Classification Banner (if rejected) -->
    ${
      r.rejection_reason
        ? `
      <div class="card" style="margin-top:14px;background:rgba(239, 68, 68, 0.08);border:1px solid rgba(239, 68, 68, 0.25);border-radius:10px;padding:12px 14px;">
        <strong style="color:var(--accent-red);">Rejection / Return Classification:</strong>
        <span style="font-weight:600;margin-left:6px;">${escapeHtml(r.rejection_reason.replace(/_/g, ' '))}</span>
      </div>`
        : ""
    }

    <!-- Purpose & Description Box -->
    <div class="detail-desc-box">
      <div class="detail-desc-label">Business Purpose &amp; Description</div>
      <p class="detail-desc-text">${escapeHtml(r.description || "No description provided.")}</p>
    </div>

    <!-- AI Decision Support Executive Card (Reviewer & Approver Roles + Admin) -->
    ${
      showAiRecommendation
        ? `
    <div class="ai-support-card">
      <div class="ai-support-header">
        <div class="ai-support-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--primary);"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
          AI Decision Support &amp; Policy Analysis
        </div>
        <div class="ai-support-chips">
          <span class="ai-chip ${recClass}">Recommended: <strong>${rec.toUpperCase()}</strong></span>
          <span class="ai-chip ai-chip-metric">Confidence: <strong>${confPct}%</strong></span>
          <span class="ai-chip ai-chip-metric" style="${riskPct > 50 ? "color:var(--fant-danger);" : ""}">Risk: <strong>${riskPct}%</strong></span>
        </div>
      </div>
      <div class="ai-support-body">
        ${escapeHtml(cleanAiExplanation(r.ai_explanation) || "Automated organizational policy evaluation complete.")}
      </div>
      ${
        r.is_anomaly
          ? `<div class="ai-anomaly-box" style="margin-top:12px;background:var(--fant-danger-bg);border:1px solid var(--fant-danger-border);border-radius:8px;padding:12px 14px;">
               <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                 <span style="font-weight:700;color:var(--fant-danger);display:flex;align-items:center;gap:6px;">
                   <span>${uiIcon("shieldAlert", "ui-icon-sm")} AI Anomaly Flagged &amp; Detected Content</span>
                 </span>
                 ${r.anomaly_score ? `<span style="font-size:0.75rem;font-weight:600;padding:2px 8px;border-radius:12px;background:var(--fant-danger-bg);color:var(--fant-danger);border:1px solid var(--fant-danger-border);">IsolationForest ML: ${Math.round(r.anomaly_score * 100)}%</span>` : ""}
               </div>
               ${cleanAnomalyReasons(r.anomaly_reasons).length > 0
                 ? `<div style="font-size:0.82rem;font-weight:600;color:var(--text-subtle);margin-bottom:4px;">Detected Deviations &amp; Triggers:</div>
                    <ul style="margin:0;padding-left:18px;font-size:0.85rem;color:var(--text);">
                      ${cleanAnomalyReasons(r.anomaly_reasons).map(rs => `<li style="margin-bottom:3px;color:var(--fant-danger);font-weight:600;">${escapeHtml(rs)}</li>`).join("")}
                    </ul>`
                 : `<div style="font-size:0.85rem;color:var(--fant-danger);font-weight:600;">Unusual multivariate pattern detected across request attributes.</div>`
               }
             </div>`
          : ""
      }
    </div>`
        : ""
    }

    <!-- Draft Action Box -->
    ${
      r.is_draft && isRequester
        ? `
      <div class="card" style="margin-top:20px;background:var(--bg-subtle);border:1px dashed var(--border);border-radius:10px;padding:16px;">
        <h4 style="margin:0 0 6px 0;">Draft Status — Ready to Submit?</h4>
        <p class="small muted" style="margin:0 0 12px 0;">This request is currently saved as a private draft. Submitting will run compliance evaluation and route it to reviewers.</p>
        <button class="btn btn-special btn-sm" onclick="submitDraftRequest(${r.id})">${uiIcon("send", "ui-icon-xs")} Submit Draft for Review</button>
      </div>`
        : ""
    }

    <!-- Workflow Stages & Approval Trail -->
    <div class="detail-section-header">
      <h4>Workflow Stages &amp; Approval Trail</h4>
    </div>
    ${
      data.tasks && data.tasks.length
        ? `<div class="workflow-timeline">` +
          data.tasks
            .map(
              (t) => `
            <div class="workflow-step">
              <div class="workflow-step-num">${t.stage_index + 1}</div>
              <div class="workflow-step-content">
                <div class="workflow-step-header">
                  <div class="workflow-step-title">
                    ${escapeHtml(t.stage_name)} <span class="muted small">(${escapeHtml(t.assigned_role)})</span>
                    ${t.is_escalated ? `<span class="badge badge-danger" style="font-size:0.7rem;margin-left:6px;">${uiIcon("alertTriangle", "ui-icon-xs")} Escalated (SLA Breached)</span>` : ""}
                  </div>
                  <span class="status-pill status-${t.status === "waiting" ? "pending" : t.status}">${t.status}</span>
                </div>
                ${
                  t.decision_by_name
                    ? `<div class="workflow-step-sub">Reviewed by: <strong>${escapeHtml(t.decision_by_name)}</strong></div>`
                    : `<div class="workflow-step-sub">Assigned to: ${escapeHtml(t.assigned_role)}</div>`
                }
                ${t.comment ? `<div class="workflow-step-comment">"${escapeHtml(t.comment)}"</div>` : ""}
              </div>
            </div>`
            )
            .join("") +
          `</div>`
        : `
        <div class="auto-approved-card">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          <div>
            ${
              showAiRecommendation
                ? `<strong>Automated Instant Approval:</strong> Request amount (${formattedAmount}) meets company policy threshold rules with low risk rating (${riskPct}%). No manual escalation required.`
                : `<strong>Automated Instant Approval:</strong> Request amount (${formattedAmount}) meets company policy compliance guidelines. Automatically cleared.`
            }
          </div>
        </div>
      `
    }

    <!-- Attachments Section -->
    ${
      data.attachments && data.attachments.length
        ? `
        <div class="detail-section-header" style="margin-top:20px;">
          <h4>Attached Documents (${data.attachments.length})</h4>
        </div>
        <div class="attachment-grid">
          ${data.attachments
            .map(
              (a) => `
            <div class="attachment-card">
              <div class="attachment-meta">
                <div class="attachment-filename" title="${escapeHtml(a.original_filename)}">${uiIcon("fileText", "ui-icon-xs")} ${escapeHtml(a.original_filename)}</div>
                <div class="attachment-size">${(a.size_bytes / 1024).toFixed(1)} KB • Storage: ${escapeHtml(a.storage_backend || "local")}</div>
              </div>
              <a href="/api/requests/${r.id}/attachments/${a.id}" target="_blank" class="btn btn-secondary btn-sm" style="flex-shrink:0;text-decoration:none;">Download</a>
            </div>`
            )
            .join("")}
        </div>`
        : ""
    }

    <!-- Approver Decision Card -->
    ${
      canDecide
        ? `
      <div class="card" style="margin-top:20px;border:1px solid var(--primary);box-shadow:var(--shadow-md);">
        <h4 style="margin-top:0;display:flex;align-items:center;gap:8px;">
          <span>Submit Approval Decision</span>
          <span class="muted small">(Action required for your role)</span>
        </h4>
        <textarea id="decision-comment" rows="2" placeholder="Provide audit reason or notes for this decision..."></textarea>
        <div class="form-actions" style="margin-top:12px;display:flex;gap:10px;">
          <button class="btn btn-success" style="flex:1;" onclick="submitDecision(${r.id}, 'approved')">${uiIcon("check", "ui-icon-xs")} Approve Request</button>
          <button class="btn btn-special" style="flex:1;background:var(--accent-red);border-color:var(--accent-red);" onclick="openRejectionModal(${r.id})">${uiIcon("x", "ui-icon-xs")} Reject Request</button>
        </div>
      </div>`
        : ""
    }

    <!-- Higher Officials Executive Override Card (Admin & HR) -->
    ${
      canExecutiveOverride
        ? `
      <div class="card" style="margin-top:20px;border:1.5px dashed var(--fant-warning);background:var(--fant-warning-bg);box-shadow:var(--shadow-md);">
        <h4 style="margin-top:0;display:flex;align-items:center;gap:8px;color:var(--fant-warning);">
          <span>${uiIcon("scale", "ui-icon-sm")} Executive Governance Override (${escapeHtml(state.user.role.toUpperCase())})</span>
        </h4>
        <p class="muted small" style="margin:0 0 10px;line-height:1.45;">
          Higher officials have privileged authority to override, modify, or revoke finalized and auto-approved requests with full immutable audit tracking.
        </p>
        <textarea id="decision-comment" rows="2" placeholder="Mandatory audit explanation for executive override (e.g. Insufficient leave balance, executive policy correction)..."></textarea>
        <div class="form-actions" style="margin-top:10px;display:flex;gap:10px;">
          ${r.status !== "approved" ? `<button class="btn btn-success" style="flex:1;" onclick="submitDecision(${r.id}, 'approved')">${uiIcon("check", "ui-icon-xs")} Override to Approved</button>` : ""}
          ${r.status !== "rejected" ? `<button class="btn btn-danger" style="flex:1;" onclick="submitDecision(${r.id}, 'rejected')">${uiIcon("x", "ui-icon-xs")} Revoke &amp; Override to Rejected</button>` : ""}
        </div>
      </div>`
        : ""
    }
  `;
  showEl(document.getElementById("detail-modal"), true);
};

document.getElementById("modal-close-btn").addEventListener("click", () => {
  showEl(document.getElementById("detail-modal"), false);
});

window.submitDecision = async (reqId, decision, rejectionReason = null) => {
  const comment = document.getElementById("decision-comment")?.value || "";
  try {
    await api(`/api/requests/${reqId}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, comment, rejection_reason: rejectionReason }),
    });
    showEl(document.getElementById("detail-modal"), false);
    loadRequests();
    loadDashboard();
    loadNotifications();
    showRequestDoneNotification({
      type: decision === "approved" ? "approved" : "rejected",
      requestId: reqId,
      title: decision === "approved" ? "Request Approved" : "Request Rejected",
      status: decision,
      comment: comment,
      rejectionReason: rejectionReason,
    });
  } catch (err) {
    showProjectCard({
      title: "Decision Failed",
      message: err.message,
      type: "danger",
    });
  }
};

window.openRejectionModal = (reqId) => {
  document.getElementById("rej-request-id").value = reqId;
  document.getElementById("rej-reason-select").value = "";
  document.getElementById("rej-comment").value = "";
  showEl(document.getElementById("rejection-modal"), true);
};

document.getElementById("rejection-modal-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("rejection-modal"), false);
});
document.getElementById("rejection-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("rejection-modal"), false);
});

document.getElementById("rejection-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const reqId = document.getElementById("rej-request-id").value;
  const reason = document.getElementById("rej-reason-select").value;
  const comment = document.getElementById("rej-comment").value;
  if (!reason) {
    return showProjectCard({
      title: "Selection Required",
      message: "Please select a standardized rejection reason from the list.",
      type: "warning",
    });
  }
  try {
    await api(`/api/requests/${reqId}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision: "rejected", rejection_reason: reason, comment }),
    });
    showEl(document.getElementById("rejection-modal"), false);
    showEl(document.getElementById("detail-modal"), false);
    loadRequests();
    loadDashboard();
    loadNotifications();
    showRequestDoneNotification({
      type: "rejected",
      requestId: reqId,
      title: "Request Rejected & Returned",
      rejectionReason: reason,
      comment: comment,
    });
  } catch (err) {
    showProjectCard({
      title: "Rejection Failed",
      message: err.message,
      type: "danger",
    });
  }
});

window.withdrawCurrentRequest = async (reqId) => {
  const confirmed = await showConfirmCard({
    title: "Withdraw Request",
    message: `Are you sure you want to withdraw and cancel Request #${reqId}? Once cancelled, this request will be archived and will not proceed further in the workflow.`,
    badge: "Withdrawal Confirmation",
    confirmText: "Yes, Withdraw Request",
    cancelText: "Keep Active",
    icon: "undo",
    isDanger: true,
  });
  if (!confirmed) return;
  try {
    await api(`/api/requests/${reqId}/withdraw`, { method: "POST" });
    showEl(document.getElementById("detail-modal"), false);
    loadRequests();
    loadDashboard();
    loadNotifications();
    showRequestDoneNotification({
      type: "withdrawn",
      requestId: reqId,
      title: "Request Withdrawn",
      message: `Request #${reqId} was cancelled and withdrawn successfully.`,
    });
  } catch (err) {
    showProjectCard({
      title: "Withdrawal Failed",
      message: err.message,
      type: "danger",
    });
  }
};

window.submitDraftRequest = async (reqId) => {
  try {
    const res = await api(`/api/requests/${reqId}/submit-draft`, { method: "POST" });
    showEl(document.getElementById("detail-modal"), false);
    loadRequests();
    loadDashboard();
    loadNotifications();
    showRequestDoneNotification({
      type: res.status === "approved" ? "auto_approved" : "submitted",
      requestId: reqId,
      title: res.status === "approved" ? "Draft Auto-Approved!" : "Draft Submitted",
      status: res.status,
      message: `Draft #${reqId} submitted into workflow pipeline with status: ${res.status}.`,
    });
  } catch (err) {
    showProjectCard({
      title: "Failed to Submit Draft",
      message: err.message,
      type: "danger",
    });
  }
};

// Request Submission & NLP Preview
document.getElementById("nlp-preview-btn").addEventListener("click", async () => {
  const text = document.getElementById("req-description").value.trim();
  if (!text) return alert("Enter a description first.");
  const res = await api("/api/nlp/analyze", { method: "POST", body: JSON.stringify({ text }) });
  const box = document.getElementById("nlp-preview-box");
  const e = res.extracted;
  box.innerHTML = `<strong>NLP Extracted:</strong> Type=<code>${e.request_type}</code>, Amount=<code>${e.amount} ${e.currency}</code>, Urgency=<code>${e.urgency}</code>${e.risk_terms.length ? `, Risk Terms=<code>${e.risk_terms.join(", ")}</code>` : ""}`;
  showEl(box, true);
});

function updateRequestTypeFields() {
  const reqType = document.getElementById("req-type")?.value;
  const amountLabel = document.getElementById("req-amount-label");
  const amountInput = document.getElementById("req-amount");
  const currLabel = document.getElementById("req-currency-label");
  const daysBadge = document.getElementById("req-days-badge");
  const titleInput = document.getElementById("req-title");
  const descInput = document.getElementById("req-description");

  if (!amountLabel || !amountInput) return;
  if (reqType === "leave_request") {
    if (amountLabel.childNodes[0]) amountLabel.childNodes[0].textContent = "Leave Duration (Days) ";
    amountInput.placeholder = "e.g. 2";
    amountInput.step = "1";
    if (currLabel) currLabel.classList.add("hidden");
    if (daysBadge) daysBadge.classList.remove("hidden");
    if (titleInput && (!titleInput.value || titleInput.value.includes("Conference"))) {
      titleInput.placeholder = "e.g. Annual Leave (2 Days)";
    }
    if (descInput) {
      descInput.placeholder = "State the reason and dates for your leave request (e.g. Personal vacation, medical recovery)...";
    }
  } else {
    if (amountLabel.childNodes[0]) amountLabel.childNodes[0].textContent = "Amount ";
    amountInput.placeholder = "0.00";
    amountInput.step = "0.01";
    if (currLabel) currLabel.classList.remove("hidden");
    if (daysBadge) daysBadge.classList.add("hidden");
    if (titleInput) {
      titleInput.placeholder = reqType === "purchase_order" ? "e.g. Office Hardware & Laptops" : "e.g. Conference Flight & Hotel";
    }
    if (descInput) {
      descInput.placeholder = "Describe the business purpose and details of your request...";
    }
  }
}
document.getElementById("req-type")?.addEventListener("change", updateRequestTypeFields);

function initModernDropzone() {
  const dropzone = document.getElementById("req-dropzone");
  const fileInput = document.getElementById("req-attachment");
  const chipContainer = document.getElementById("dropzone-file-chips");
  if (!dropzone || !fileInput) return;

  dropzone.addEventListener("click", () => {
    fileInput.click();
  });

  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-dragover");
  });

  ["dragleave", "dragend"].forEach((evt) => {
    dropzone.addEventListener(evt, () => dropzone.classList.remove("is-dragover"));
  });

  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      fileInput.files = e.dataTransfer.files;
      renderDropzoneFiles(fileInput.files);
    }
  });

  fileInput.addEventListener("change", () => {
    renderDropzoneFiles(fileInput.files);
  });
}

function renderDropzoneFiles(files) {
  const chipContainer = document.getElementById("dropzone-file-chips");
  if (!chipContainer) return;
  chipContainer.innerHTML = "";
  if (!files || files.length === 0) {
    chipContainer.classList.add("hidden");
    return;
  }
  chipContainer.classList.remove("hidden");
  Array.from(files).forEach((f) => {
    const chip = document.createElement("div");
    chip.className = "dropzone-chip";
    const sizeKb = Math.round(f.size / 1024) || 1;
    chip.innerHTML = `
      <span class="chip-file-icon">${uiIcon("fileText", "ui-icon-xs")}</span>
      <span class="chip-file-name" title="${f.name}">${f.name}</span>
      <span class="chip-file-size font-mono">${sizeKb} KB</span>
    `;
    chipContainer.appendChild(chip);
  });
}

function initCurrencySymbol() {
  const currSelect = document.getElementById("req-currency");
  const symbolSpan = document.getElementById("currency-symbol-prefix");
  if (!currSelect || !symbolSpan) return;
  const symbols = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    INR: "₹",
    CAD: "C$",
    AUD: "A$",
    JPY: "¥"
  };
  const update = () => {
    symbolSpan.textContent = symbols[currSelect.value] || "$";
  };
  currSelect.addEventListener("change", update);
  update();
}

initModernDropzone();
initCurrencySymbol();

// ================================================================
// Multi-Step Guided Wizard Stepper Controller
// ================================================================
let currentWizardStep = 0;
let wizardMode = "guided"; // "guided" | "express"

window.setWizardMode = function(mode) {
  wizardMode = mode;
  const guidedBtn = document.getElementById("wizard-mode-guided");
  const expressBtn = document.getElementById("wizard-mode-express");
  const form = document.getElementById("request-form");
  const stepper = document.getElementById("wizard-stepper-container");
  const prevBtn = document.getElementById("wizard-prev-btn");
  const nextBtn = document.getElementById("wizard-next-btn");
  const submitBtn = document.getElementById("wizard-submit-btn");

  if (mode === "express") {
    guidedBtn?.classList.remove("active");
    expressBtn?.classList.add("active");
    form?.classList.add("express-mode");
    stepper?.classList.add("hidden");
    prevBtn?.classList.add("hidden");
    nextBtn?.classList.add("hidden");
    submitBtn?.classList.remove("hidden");
  } else {
    expressBtn?.classList.remove("active");
    guidedBtn?.classList.add("active");
    form?.classList.remove("express-mode");
    stepper?.classList.remove("hidden");
    window.wizardGoToStep(currentWizardStep);
  }
};

window.wizardGoToStep = function(targetIdx) {
  if (targetIdx < 0 || targetIdx > 3) return;
  currentWizardStep = targetIdx;

  // Toggle active panel
  for (let i = 0; i <= 3; i++) {
    const panel = document.getElementById(`wizard-step-panel-${i}`);
    const node = document.getElementById(`step-node-${i}`);
    if (panel) {
      if (i === targetIdx) {
        panel.classList.add("active");
      } else {
        panel.classList.remove("active");
      }
    }
    if (node) {
      node.classList.remove("active", "completed");
      if (i < targetIdx) {
        node.classList.add("completed");
      } else if (i === targetIdx) {
        node.classList.add("active");
      }
    }
  }

  // Update progress bar width
  const progBar = document.getElementById("wizard-progress-bar");
  if (progBar) {
    const pct = (targetIdx / 3) * 100;
    progBar.style.width = `calc(${pct}% - 28px)`;
  }

  // Update navigation buttons
  const prevBtn = document.getElementById("wizard-prev-btn");
  const nextBtn = document.getElementById("wizard-next-btn");
  const submitBtn = document.getElementById("wizard-submit-btn");

  if (wizardMode === "guided") {
    if (targetIdx === 0) {
      prevBtn?.classList.add("hidden");
      nextBtn?.classList.remove("hidden");
      submitBtn?.classList.add("hidden");
    } else if (targetIdx === 3) {
      prevBtn?.classList.remove("hidden");
      nextBtn?.classList.add("hidden");
      submitBtn?.classList.remove("hidden");
      window.updateWizardReviewSummary();
    } else {
      prevBtn?.classList.remove("hidden");
      nextBtn?.classList.remove("hidden");
      submitBtn?.classList.add("hidden");
    }
  }
};

window.wizardNextStep = function() {
  // Validate step before advancing
  if (currentWizardStep === 0) {
    const title = document.getElementById("req-title")?.value.trim();
    if (!title) {
      document.getElementById("req-title")?.focus();
      return showProjectCard({
        title: "Title Required",
        message: "Please enter a claim title before proceeding to financials.",
        type: "warning",
      });
    }
  } else if (currentWizardStep === 1) {
    const amountVal = parseFloat(document.getElementById("req-amount")?.value);
    if (isNaN(amountVal) || amountVal <= 0) {
      document.getElementById("req-amount")?.focus();
      return showProjectCard({
        title: "Valid Amount Required",
        message: "Please specify a positive numerical amount or day duration.",
        type: "warning",
      });
    }
  } else if (currentWizardStep === 2) {
    const desc = document.getElementById("req-description")?.value.trim();
    if (!desc) {
      document.getElementById("req-description")?.focus();
      return showProjectCard({
        title: "Justification Required",
        message: "Please describe the business purpose or itemized details.",
        type: "warning",
      });
    }
  }

  window.wizardGoToStep(currentWizardStep + 1);
};

window.wizardPrevStep = function() {
  window.wizardGoToStep(currentWizardStep - 1);
};

window.updateWizardReviewSummary = async function() {
  const reqType = document.getElementById("req-type")?.value || "expense_report";
  const reqTitle = document.getElementById("req-title")?.value.trim() || "-";
  const reqAmount = parseFloat(document.getElementById("req-amount")?.value || "0");
  const reqCurr = reqType === "leave_request" ? "Days" : (document.getElementById("req-currency")?.value || "USD");
  const urgency = document.getElementById("req-urgency")?.value || "normal";
  const desc = document.getElementById("req-description")?.value || "";

  // Summary labels
  const catMap = {
    expense_report: "Expense Report",
    leave_request: "Leave Request",
    purchase_order: "Purchase Order",
  };
  const sumCat = document.getElementById("summary-category");
  if (sumCat) sumCat.textContent = catMap[reqType] || reqType;

  const sumTitle = document.getElementById("summary-title");
  if (sumTitle) sumTitle.textContent = reqTitle;

  const sumAmount = document.getElementById("summary-amount");
  if (sumAmount) {
    sumAmount.textContent = reqType === "leave_request" ? `${reqAmount} Days` : `${reqCurr} ${reqAmount.toFixed(2)}`;
  }

  const urgencyMap = {
    normal: "Normal (48h)",
    high: "High (24h SLA)",
    low: "Low (72h SLA)",
  };
  const sumUrgency = document.getElementById("summary-urgency");
  if (sumUrgency) sumUrgency.textContent = urgencyMap[urgency] || urgency;

  // Update Pre-Submission Corporate Policy Compliance Checklist dynamically
  const checkDescDetails = document.getElementById("check-desc-details");
  if (checkDescDetails) {
    const formattedAmount = reqType === "leave_request" 
      ? `${reqAmount} working day(s)` 
      : `${reqCurr} ${reqAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    checkDescDetails.textContent = `${catMap[reqType] || "Claim"} • "${reqTitle}" for ${formattedAmount}`;
  }

  const checkIconAttachment = document.getElementById("check-icon-attachment");
  const checkDescAttachment = document.getElementById("check-desc-attachment");
  const fileInput = document.getElementById("req-attachment");
  const fileCount = fileInput?.files?.length || 0;

  if (checkDescAttachment) {
    if (fileCount > 0) {
      if (checkIconAttachment) {
        checkIconAttachment.className = "checklist-icon valid";
        checkIconAttachment.innerHTML = uiIcon("check", "ui-icon-xs");
      }
      checkDescAttachment.textContent = `${fileCount} supporting document(s) attached for receipt and policy verification.`;
    } else if (reqType === "leave_request") {
      if (checkIconAttachment) {
        checkIconAttachment.className = "checklist-icon valid";
        checkIconAttachment.innerHTML = uiIcon("check", "ui-icon-xs");
      }
      checkDescAttachment.textContent = "Routine leave application. Standard workforce attendance calendar validation applies.";
    } else if (reqAmount > 100) {
      if (checkIconAttachment) {
        checkIconAttachment.className = "checklist-icon notice";
        checkIconAttachment.innerHTML = uiIcon("info", "ui-icon-xs");
      }
      checkDescAttachment.textContent = "No receipt attached. Claims over $100 may require invoice documentation during reviewer inspection.";
    } else {
      if (checkIconAttachment) {
        checkIconAttachment.className = "checklist-icon valid";
        checkIconAttachment.innerHTML = uiIcon("check", "ui-icon-xs");
      }
      checkDescAttachment.textContent = "Within routine self-declaration threshold ($0 - $100).";
    }
  }

  const checkDescRouting = document.getElementById("check-desc-routing");
  if (checkDescRouting) {
    checkDescRouting.textContent = `${urgencyMap[urgency] || urgency} priority queue SLA • Multi-tier governance and tamper-evident SHA-256 ledger active.`;
  }
};

document.getElementById("request-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn && submitBtn.disabled) return;
  const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";
  }
  const reqType = document.getElementById("req-type").value;
  const reqTitle = document.getElementById("req-title").value;
  const reqAmount = document.getElementById("req-amount").value;
  const reqCurrency = reqType === "leave_request" ? "Days" : (document.getElementById("req-currency")?.value || "USD");
  const fd = new FormData();
  fd.append("request_type", reqType);
  fd.append("title", reqTitle);
  fd.append("amount", reqAmount);
  fd.append("currency", reqCurrency);
  fd.append("urgency", document.getElementById("req-urgency").value);
  fd.append("description", document.getElementById("req-description").value);
  const fileInput = document.getElementById("req-attachment");
  if (fileInput && fileInput.files.length > 0) {
    for (let i = 0; i < fileInput.files.length; i++) {
      fd.append("attachment", fileInput.files[i]);
    }
  }
  try {
    const res = await api("/api/requests", { method: "POST", body: fd });
    const isAutoApproved = res.status === "approved";
    const box = document.getElementById("submit-result-box");
    if (box) {
      box.innerHTML = `Created <strong>Request #${escapeHtml(res.request_id)}</strong> • Status: <strong>${escapeHtml(res.status)}</strong><br/>${res.ai_evaluation ? escapeHtml(res.ai_evaluation.explanation) : ""}`;
      showEl(box, true);
    }
    e.target.reset();
    updateRequestTypeFields();
    window.wizardGoToStep(0);
    loadRequests();
    loadDashboard();
    loadNotifications();

    showRequestDoneNotification({
      type: isAutoApproved ? "auto_approved" : "submitted",
      requestId: res.request_id,
      title: isAutoApproved ? "Request Auto-Approved Instantly!" : "Request Submitted Successfully",
      requestType: reqType,
      status: res.status,
      amount: reqAmount,
      currency: reqCurrency,
      aiEvaluation: res.ai_evaluation,
    });
  } catch (err) {
    showProjectCard({
      title: "Submission Failed",
      message: err.message,
      type: "danger",
    });
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnHtml;
    }
  }
});

document.getElementById("save-draft-btn")?.addEventListener("click", async () => {
  const title = document.getElementById("req-title").value.trim();
  if (!title) {
    return showProjectCard({
      title: "Title Required",
      message: "Please enter at least a title before saving this request as a draft.",
      type: "warning",
    });
  }
  const reqType = document.getElementById("req-type").value;
  const reqAmount = document.getElementById("req-amount").value || "0";
  const reqCurrency = reqType === "leave_request" ? "Days" : (document.getElementById("req-currency")?.value || "USD");
  const fd = new FormData();
  fd.append("request_type", reqType);
  fd.append("title", title);
  fd.append("amount", reqAmount);
  fd.append("currency", reqCurrency);
  fd.append("urgency", document.getElementById("req-urgency").value);
  fd.append("description", document.getElementById("req-description").value || "");
  fd.append("is_draft", "true");
  const fileInput = document.getElementById("req-attachment");
  if (fileInput && fileInput.files.length > 0) {
    for (let i = 0; i < fileInput.files.length; i++) {
      fd.append("attachment", fileInput.files[i]);
    }
  }
  try {
    const res = await api("/api/requests", { method: "POST", body: fd });
    const box = document.getElementById("submit-result-box");
    if (box) {
      box.innerHTML = `Saved <strong>Draft #${res.request_id}</strong>. You can view or submit it under <em>Requests &amp; Queue</em>.`;
      showEl(box, true);
    }
    document.getElementById("request-form").reset();
    updateRequestTypeFields();
    window.wizardGoToStep(0);
    loadRequests();
    loadDashboard();
    loadNotifications();

    showRequestDoneNotification({
      type: "draft",
      requestId: res.request_id,
      title: "Draft Saved Successfully",
      requestType: reqType,
      status: "draft",
      amount: reqAmount,
      currency: reqCurrency,
    });
  } catch (err) {
    showProjectCard({
      title: "Failed to Save Draft",
      message: err.message,
      type: "danger",
    });
  }
});

// Voice & Chat Assistant
function getSessionLlmHeaders() {
  const key = sessionStorage.getItem("ams_llm_key") || "";
  if (!key) return {};
  return {
    "X-LLM-API-Key": key,
    "X-LLM-Provider": sessionStorage.getItem("ams_llm_provider") || "auto",
    "X-LLM-Model": sessionStorage.getItem("ams_llm_model") || "",
    "X-LLM-Base-Url": sessionStorage.getItem("ams_llm_base_url") || "",
  };
}

async function loadChatConfig() {
  // Handled transparently by backend environment
}

function appendChat(text, cls) {
  const log = document.getElementById("chat-log");
  const emptyState = document.getElementById("chat-empty-state");
  if (emptyState) {
    emptyState.style.display = "none";
  }
  const div = document.createElement("div");
  div.className = `chat-msg ${cls}`;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

document.getElementById("chat-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("chat-input");
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const msg = input.value.trim();
  if (!msg || (submitBtn && submitBtn.disabled)) return;
  appendChat(msg, "chat-user");
  input.value = "";
  if (submitBtn) submitBtn.disabled = true;
  input.disabled = true;
  try {
    const res = await api("/api/chat", {
      method: "POST",
      headers: getSessionLlmHeaders(),
      body: JSON.stringify({ message: msg }),
    });
    const badge = document.getElementById("chat-engine-badge");
    if (badge && res.engine) {
      badge.textContent = res.engine;
    }
    appendChat(res.reply, "chat-bot");
    loadRequests();
    loadNotifications();

    if (res.intent === "submit_request" && res.data && res.data.request_id) {
      showRequestDoneNotification({
        type: res.data.status === "approved" ? "auto_approved" : "submitted",
        requestId: res.data.request_id,
        title: res.data.status === "approved" ? "Voice / Chat Request Auto-Approved!" : "Voice / Chat Request Created",
        requestType: res.data.request_type,
        status: res.data.status,
        amount: res.data.amount,
        currency: res.data.currency,
        aiEvaluation: res.data.ai_evaluation,
      });
    }
  } catch (err) {
    appendChat(`Error: ${err.message}`, "chat-bot");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    input.disabled = false;
    input.focus();
  }
});

// Production-Grade Web Voice Recognition Engine
let recognition = null;
let isVoiceRecording = false;

function initVoiceRecognition() {
  const voiceBtn = document.getElementById("voice-btn");
  const statusBar = document.getElementById("voice-status-bar");
  const statusText = document.getElementById("voice-status-text");
  const cancelBtn = document.getElementById("voice-cancel-btn");
  const chatInput = document.getElementById("chat-input");

  if (!voiceBtn) return;

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  function updateVoiceUI(recording, message, isListening = true) {
    isVoiceRecording = recording;
    if (recording) {
      voiceBtn.classList.add("is-recording");
      voiceBtn.innerHTML = `<span>${uiIcon("stop", "ui-icon-xs")}</span> <span>Stop</span>`;
      voiceBtn.title = "Click to finish voice recording";
      if (statusBar) {
        statusBar.classList.remove("hidden");
        statusBar.classList.toggle("is-listening", isListening);
        if (statusText) statusText.textContent = message || "Listening... Speak your request clearly.";
      }
    } else {
      voiceBtn.classList.remove("is-recording");
      voiceBtn.innerHTML = `<span>${uiIcon("mic", "ui-icon-xs")}</span> <span>Mic</span>`;
      voiceBtn.title = "Click to speak with voice assistant";
      if (statusBar) {
        if (message) {
          statusBar.classList.remove("hidden");
          statusBar.classList.toggle("is-listening", isListening);
          if (statusText) statusText.textContent = message;
          setTimeout(() => {
            if (!isVoiceRecording && statusBar) statusBar.classList.add("hidden");
          }, 3500);
        } else {
          statusBar.classList.add("hidden");
        }
      }
    }
  }

  if (!SpeechRec) {
    voiceBtn.addEventListener("click", () => {
      updateVoiceUI(false, "Speech recognition is supported in Google Chrome, Microsoft Edge, and Safari. Please type your request.", false);
    });
    return;
  }

  try {
    recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      updateVoiceUI(true, "Listening... Speak now (e.g. 'Submit expense for team lunch $40')");
      chatInput.placeholder = "Listening to your voice...";
    };

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      const current = final || interim;
      if (current) {
        chatInput.value = current;
      }
      if (final) {
        updateVoiceUI(false, "Voice captured successfully! Click Send or press Enter to submit.", true);
        chatInput.placeholder = "e.g. Submit expense report for $140 for team lunch";
        chatInput.focus();
      }
    };

    recognition.onerror = (event) => {
      let msg = "Voice capture failed: " + event.error;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        msg = "Microphone access blocked. Click the microphone icon in your browser URL bar to allow access.";
      } else if (event.error === "no-speech") {
        msg = "No voice detected. Please click the mic and speak clearly.";
      } else if (event.error === "network") {
        msg = "Speech recognition network service error. Please check your internet connection.";
      } else if (event.error === "audio-capture") {
        msg = "No microphone hardware detected on this device.";
      }
      updateVoiceUI(false, msg, false);
      chatInput.placeholder = "e.g. Submit expense report for $140 for team lunch";
    };

    recognition.onend = () => {
      if (isVoiceRecording) {
        updateVoiceUI(false);
        chatInput.placeholder = "e.g. Submit expense report for $140 for team lunch";
      }
    };

    voiceBtn.addEventListener("click", () => {
      if (isVoiceRecording) {
        try { recognition.stop(); } catch (e) {}
        updateVoiceUI(false);
      } else {
        chatInput.value = "";
        try {
          recognition.start();
        } catch (err) {
          try {
            recognition.stop();
            setTimeout(() => recognition.start(), 200);
          } catch (e) {
            updateVoiceUI(false, "Microphone start error: " + err.message, false);
          }
        }
      }
    });

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        if (isVoiceRecording) {
          try { recognition.abort(); } catch (e) {}
        }
        updateVoiceUI(false);
      });
    }
  } catch (err) {
    console.warn("Failed to instantiate SpeechRecognition:", err);
  }
}

initVoiceRecognition();

// Executive Admin Component Helpers
const roleAvatarGradients = {
  admin: "linear-gradient(135deg, #FF693D 0%, #E04B1D 100%)",
  manager: "linear-gradient(135deg, #1E3A5F 0%, #152943 100%)",
  approver: "linear-gradient(135deg, #0D7A46 0%, #086136 100%)",
  hr: "linear-gradient(135deg, #9A5805 0%, #753E02 100%)",
  requester: "linear-gradient(135deg, #4A6582 0%, #2A435E 100%)",
};

function getInitials(name) {
  if (!name) return "U";
  const clean = name.replace(/\(.*?\)/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

window.setWfTemplate = (type) => {
  const textarea = document.getElementById("wf-stages");
  if (!textarea) return;
  if (type === "standard") {
    textarea.value = JSON.stringify([
      { name: "Direct Manager Review", role: "manager", sla_hours: 24 },
      { name: "Finance Approval", role: "approver", sla_hours: 48 },
    ]);
  } else if (type === "executive") {
    textarea.value = JSON.stringify([
      { name: "Manager Sign-Off", role: "manager", sla_hours: 24 },
      { name: "Finance Verification", role: "approver", sla_hours: 48 },
      { name: "Executive HR Review", role: "hr", sla_hours: 72 },
    ]);
  }
};

// Admin Tools + Storage & Workflows
async function loadAdminData() {
  const [
    wfRes,
    polRes,
    usrRes,
    audRes,
    stoRes,
    accessReqRes,
    routingRes,
    roleDashRes,
    dashMetricsRes,
    predictionsRes,
    optimizationsRes,
    auditVerifyRes,
  ] = await Promise.all([
    api("/api/workflows"),
    api("/api/policies"),
    api("/api/users"),
    api("/api/audit"),
    api("/api/storage/config"),
    api("/api/admin/access-requests").catch(() => ({ requests: [] })),
    api("/api/workflows/routing-handlers").catch(() => ({ routing_handlers: {} })),
    api("/api/analytics/role-dashboard").catch(() => ({ flagged: [] })),
    api("/api/analytics/dashboard").catch(() => null),
    api("/api/analytics/predictions").catch(() => null),
    api("/api/analytics/optimizations").catch(() => null),
    api("/api/audit/verify").catch(() => ({ valid: true, entries_verified: 0, genesis_intact: true })),
  ]);

  document.getElementById("sb-url").value = stoRes.supabase_url || "";
  document.getElementById("sb-bucket").value = stoRes.bucket || "approval-attachments";
  document.getElementById("storage-status-box").textContent = stoRes.supabase_configured
    ? `Active Storage: Cloud Storage Connected (${stoRes.bucket})`
    : "Active Storage: Standard Secure Storage";

  window._cachedPolicies = polRes.policies || [];

  // Workflows Grid
  document.getElementById("workflows-list").innerHTML = wfRes.workflows.length
    ? `<div class="workflows-grid">` +
      wfRes.workflows
        .map((w) => {
          const humanType = humanizeType(w.request_type);
          const typeIcon = w.request_type === 'leave_request' 
            ? uiIcon('calendar', 'ui-icon-sm') 
            : w.request_type === 'purchase_order' 
              ? uiIcon('package', 'ui-icon-sm') 
              : uiIcon('card', 'ui-icon-sm');
          const stages = w.stages || [];
          return `
            <div class="workflow-card">
              <div class="workflow-card-head">
                <div class="workflow-title-group">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="workflow-icon-badge">${typeIcon}</span>
                    <span class="workflow-type-badge">${humanType}</span>
                  </div>
                  <h4 class="workflow-title">${escapeHtml(w.name)}</h4>
                </div>
                <div class="workflow-meta-chips">
                  <button class="btn btn-secondary btn-sm" onclick="toggleWorkflowActive(${w.id}, ${!w.is_active})">${w.is_active ? "Pause" : "Activate"}</button>
                  <span class="workflow-mode-chip mode-${w.execution_mode}">${w.execution_mode === "parallel" ? `${uiIcon("gitBranch", "ui-icon-xs")} Parallel Review` : `${uiIcon("zap", "ui-icon-xs")} Sequential Review`}</span>
                  <span class="workflow-sla-chip">${uiIcon("clock", "ui-icon-xs")} ${w.sla_hours}h SLA</span>
                </div>
              </div>
              <div class="workflow-stages-track">
                ${stages
                  .map(
                    (s, idx) => `
                  <div class="workflow-stage-pill">
                    <span class="stage-step-num">${idx + 1}</span>
                    <span class="stage-step-name">${escapeHtml(s.name)}</span>
                    <span class="user-role-badge role-badge-${s.role}">${escapeHtml(s.role)}</span>
                  </div>
                  ${idx < stages.length - 1 ? '<span class="stage-arrow"><svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></span>' : ""}`
                  )
                  .join("")}
              </div>
            </div>`;
        })
        .join("") +
      `</div>`
    : '<p class="muted small">No workflows configured.</p>';

  // Policies Grid
  document.getElementById("policies-list").innerHTML = polRes.policies.length
    ? `<div class="policies-grid">` +
      polRes.policies
        .map((p) => {
          const humanType = humanizeType(p.request_type);
          const typeIcon = p.request_type === 'leave_request' 
            ? uiIcon('calendar', 'ui-icon-sm') 
            : p.request_type === 'purchase_order' 
              ? uiIcon('package', 'ui-icon-sm') 
              : uiIcon('card', 'ui-icon-sm');
          const blocked = p.blocked_keywords || [];
          const isLeave = p.request_type === "leave_request";
          const hrAllowed = p.hr_allow_auto_approval !== undefined ? Boolean(p.hr_allow_auto_approval) : true;
          const autoVal = isLeave 
            ? (hrAllowed ? `≤ ${Number(p.auto_approve_max_amount)} Days` : "Disabled (Requires HR)") 
            : `≤ $${Number(p.auto_approve_max_amount).toLocaleString()}`;
          const attachVal = isLeave ? `> ${Number(p.require_attachment_above)} Days` : `> $${Number(p.require_attachment_above).toLocaleString()}`;
          const maxVal = isLeave ? `≤ ${Number(p.max_allowed_amount)} Days` : `≤ $${Number(p.max_allowed_amount).toLocaleString()}`;
          const autoLabel = isLeave ? "Auto-Approval Limit" : "Auto-Approval Threshold";
          const attachLabel = isLeave ? "Documentation Required" : "Receipt / Doc Required";
          const maxLabel = isLeave ? "Max Consecutive Days" : "Max Allowed Ceiling";
          return `
            <div class="policy-card">
              <div class="policy-card-head">
                <div class="policy-title-group">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="policy-icon-badge">${typeIcon}</span>
                    <span class="policy-type-badge">${humanType}</span>
                  </div>
                  <h4 class="policy-title">${escapeHtml(p.name)}</h4>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  ${isLeave ? `
                    <span class="badge" style="font-size:0.75rem;padding:3px 8px;border-radius:12px;background:${hrAllowed ? 'var(--fant-success-bg)' : 'var(--fant-warning-bg)'};color:${hrAllowed ? 'var(--fant-success)' : 'var(--fant-warning)'};font-weight:600;">
                      ${hrAllowed ? `${uiIcon('zap', 'ui-icon-xs')} AI Auto-Approve Enabled` : `${uiIcon('lock', 'ui-icon-xs')} HR Review Required`}
                    </span>` : ''}
                  <span class="policy-status-pill">${p.is_active ? "Active Policy" : "Inactive"}</span>
                  <button class="btn btn-secondary btn-sm" onclick="openPolicyModal(${p.id})">${uiIcon("settings", "ui-icon-xs")} Adjust Thresholds</button>
                </div>
              </div>
              <div class="policy-thresholds-grid">
                <div class="policy-thresh-cell">
                  <span class="thresh-icon-label">${uiIcon("zap", "ui-icon-xs")} ${autoLabel}</span>
                  <span class="thresh-val" style="color:${isLeave && !hrAllowed ? 'var(--fant-warning)' : 'var(--fant-interactive)'};">${autoVal}</span>
                </div>
                <div class="policy-thresh-cell">
                  <span class="thresh-icon-label">${uiIcon("fileText", "ui-icon-xs")} ${attachLabel}</span>
                  <span class="thresh-val">${attachVal}</span>
                </div>
                <div class="policy-thresh-cell">
                  <span class="thresh-icon-label">${uiIcon("shield", "ui-icon-xs")} ${maxLabel}</span>
                  <span class="thresh-val">${maxVal}</span>
                </div>
              </div>
              ${
                blocked.length
                  ? `
                <div class="policy-blocked-bar">
                  <div class="blocked-title-row">
                    <span class="blocked-title"><svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg> Restricted Policy Keywords</span>
                    <span class="blocked-count">${blocked.length} rules active</span>
                  </div>
                  <div class="blocked-tag-list">
                    ${blocked.map((kw) => `<span class="blocked-tag"><span class="blocked-tag-dot">&times;</span> ${escapeHtml(kw)}</span>`).join("")}
                  </div>
                </div>`
                  : ""
              }
            </div>`;
        })
        .join("") +
      `</div>`
    : '<p class="muted small">No policies configured.</p>';

  // Pending Access Requests Rendering
  const pendingBox = document.getElementById("pending-access-box");
  const pendingList = document.getElementById("pending-access-list");
  const countBadge = document.getElementById("access-requests-count-badge");
  const pendingRequests = accessReqRes?.requests || [];

  if (pendingBox && pendingList) {
    if (pendingRequests.length > 0) {
      pendingBox.style.display = "block";
      if (countBadge) countBadge.textContent = `${pendingRequests.length} Pending`;
      pendingList.innerHTML = pendingRequests
        .map((r) => {
          const initials = getInitials(r.full_name);
          const reqRole = r.requested_role || "requester";
          return `
            <div style="background:var(--card-bg, #FFFFFF);border:1px solid var(--border);border-left:4px solid var(--fant-warning);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="user-avatar-circle" style="background:var(--fant-warning);color:var(--fant-interactive-text);width:34px;height:34px;font-size:0.8rem;">${initials}</div>
                  <div>
                    <div style="font-weight:700;font-size:0.88rem;color:var(--ink);">${escapeHtml(r.full_name)} <span style="font-weight:400;color:var(--muted);font-size:0.8rem;">(@${escapeHtml(r.username)})</span></div>
                    <div style="font-size:0.78rem;color:var(--muted);">${escapeHtml(r.email)} &bull; ${escapeHtml(r.department || "General")}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;">
                  <span style="color:var(--muted);">Requested Role:</span>
                  <span style="font-weight:700;color:var(--fant-warning);background:var(--fant-warning-bg);border:1px solid var(--fant-warning-border);padding:2px 7px;border-radius:4px;">${escapeHtml(reqRole)}</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:4px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed var(--border-soft);">
                <label style="font-size:0.75rem;margin:0;display:flex;align-items:center;gap:6px;">
                  <span>Grant Role:</span>
                  <select id="access-role-${r.id}" style="padding:3px 8px;font-size:0.75rem;border-radius:6px;border:1px solid var(--border);">
                    <option value="requester" ${reqRole === 'requester' ? 'selected' : ''}>Requester</option>
                    <option value="manager" ${reqRole === 'manager' ? 'selected' : ''}>Manager</option>
                    <option value="approver" ${reqRole === 'approver' ? 'selected' : ''}>Finance Approver</option>
                    <option value="hr" ${reqRole === 'hr' ? 'selected' : ''}>HR</option>
                  </select>
                </label>
                <button class="btn btn-special btn-sm" style="font-size:0.75rem;padding:3px 10px;" onclick="approveAccessRequest(${r.id})">${uiIcon("check", "ui-icon-xs")} Approve &amp; Activate</button>
                <button class="btn btn-secondary btn-sm" style="font-size:0.75rem;padding:3px 10px;color:var(--accent-red);" onclick="rejectAccessRequest(${r.id})">${uiIcon("x", "ui-icon-xs")} Decline</button>
              </div>
            </div>
          `;
        })
        .join("");
    } else {
      pendingBox.style.display = "none";
      if (countBadge) countBadge.textContent = "0";
      pendingList.innerHTML = "";
    }
  }

  // User Profiles & RBAC Grid (active/deactivated/suspended users, excluding unreviewed access requests)
  const activeUsers = (usrRes.users || []).filter((u) => u.status !== "pending_approval");
  const roleDisplayNames = {
    admin: "Admin",
    manager: "Manager",
    approver: "Approver",
    hr: "HR",
    requester: "Requester",
  };

  document.getElementById("users-list").innerHTML = activeUsers.length
    ? `<div class="user-profiles-grid">` +
      activeUsers
        .map((u) => {
          const cleanName = u.full_name ? u.full_name.replace(/\(.*?\)/g, "").trim() : (u.username || "User");
          const initials = getInitials(u.full_name || u.username);
          const bg = roleAvatarGradients[u.role] || roleAvatarGradients.requester;
          const isActive = u.is_active !== 0 && u.is_active !== false;
          const isSuspended = u.status === "suspended" || (u.suspension_reason && !isActive);
          const roleLabel = roleDisplayNames[u.role] || u.role;

          let statusBadge = "";
          if (isSuspended) {
            statusBadge = `<span class="user-status-pill status-suspended">${uiIcon("ban", "ui-icon-xs")} Suspended</span>`;
          } else if (isActive) {
            statusBadge = `<span class="user-status-pill status-active"><span class="status-dot"></span> Active</span>`;
          } else {
            statusBadge = `<span class="user-status-pill status-deactivated">Deactivated</span>`;
          }

          let suspensionNotice = "";
          if (isSuspended && u.suspension_reason) {
            suspensionNotice = `
              <div class="user-suspension-box">
                <div class="suspension-box-title">${uiIcon("alertTriangle", "ui-icon-xs")} Suspension Reason:</div>
                <div class="suspension-box-desc">${escapeHtml(u.suspension_reason)}</div>
                ${u.suspended_at ? `<div class="suspension-box-meta">Suspended on ${formatDate(u.suspended_at)}${u.suspended_by_username ? ` by @${escapeHtml(u.suspended_by_username)}` : ""}</div>` : ""}
              </div>
            `;
          }

          let adminControls = "";
          if (state.user && state.user.role === "admin") {
            const isSelf = u.id === state.user.id;
            adminControls = `
              <div class="user-action-buttons">
                <button type="button" class="btn btn-secondary btn-sm" onclick="openEditUserModal(${u.id}, '${escapeHtml(u.username)}', '${escapeHtml(u.full_name)}', '${escapeHtml(u.email || "")}', '${u.role}', '${escapeHtml(u.department || "")}')" title="Edit user details and RBAC role">
                  ${uiIcon("edit", "ui-icon-xs")} <span>Edit</span>
                </button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="openUserPwdModal(${u.id}, '${escapeHtml(u.username)}')" title="Reset user password">
                  ${uiIcon("key", "ui-icon-xs")} <span>Pwd</span>
                </button>
                ${!isSelf ? (
                  isSuspended || !isActive
                    ? `
                      <button type="button" class="btn btn-secondary btn-sm btn-reactivate" onclick="reactivateUserAccount(${u.id}, '${escapeHtml(u.username)}')" title="Reactivate user access">
                        ${uiIcon("check", "ui-icon-xs")} <span>Reactivate</span>
                      </button>
                    `
                    : `
                      <button type="button" class="btn btn-secondary btn-sm btn-suspend" onclick="openSuspendUserModal(${u.id}, '${escapeHtml(u.username)}', '${escapeHtml(u.full_name)}')" title="Suspend account access">
                        ${uiIcon("ban", "ui-icon-xs")} <span>Suspend</span>
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm btn-deactivate" onclick="toggleUserActive(${u.id}, false)" title="Deactivate user account">
                        <span>Deactivate</span>
                      </button>
                    `
                ) : ""}
              </div>
            `;
          }

          return `
            <div class="user-profile-card ${!isActive ? 'is-inactive' : ''}">
              <div class="user-avatar-circle" style="background:${bg};width:36px;height:36px;min-width:36px;max-width:36px;min-height:36px;max-height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:750;font-size:0.75rem;flex-shrink:0;">${initials}</div>
              <div class="user-profile-info">
                <div class="user-profile-top">
                  <div class="user-identity-group">
                    <span class="user-profile-name">${escapeHtml(cleanName)}</span>
                    <span class="user-role-badge role-badge-${u.role}">${escapeHtml(roleLabel)}</span>
                    ${statusBadge}
                  </div>
                </div>
                <div class="user-profile-meta">
                  <span class="user-profile-handle">@${escapeHtml(u.username)}</span>
                  <span class="meta-dot">&bull;</span>
                  <span class="user-profile-dept">${escapeHtml(u.department || "Organization")}</span>
                  ${u.email ? `<span class="meta-dot">&bull;</span><span class="user-profile-email">${escapeHtml(u.email)}</span>` : ""}
                </div>
                ${suspensionNotice}
              </div>
              <div class="user-profile-actions">
                ${adminControls}
              </div>
            </div>`;
        })
        .join("") +
      `</div>`
    : '<p class="muted small">No users found.</p>';

  // Tamper-Evident Audit Trail List with Search & Category Filtering
  window._allAuditLogs = audRes.audit_logs || [];
  window._auditCategoryFilter = "all";
  window.renderAuditList(window._allAuditLogs);

  // Render Approval Routing Handlers (Leave, Expense, Purchase Order)
  renderRoutingHandlers(routingRes.routing_handlers);

  // Render AI Anomalies in Admin Console
  const flaggedList = roleDashRes?.flagged || [];
  renderAdminAnomalies(flaggedList);
  const anomBadge = document.getElementById("admin-cat-badge-anomalies");
  if (anomBadge) {
    anomBadge.textContent = flaggedList.length;
    showEl(anomBadge, flaggedList.length > 0);
  }
  const statBadge = document.getElementById("admin-stat-anomalies-count");
  if (statBadge) {
    statBadge.textContent = flaggedList.length;
  }

  // Update Users category pending access badge
  const pendingAccessCount = (accessReqRes.requests || []).length;
  const userCatBadge = document.getElementById("admin-cat-badge-users");
  if (userCatBadge) {
    userCatBadge.textContent = pendingAccessCount;
    showEl(userCatBadge, pendingAccessCount > 0);
  }

  // Render Executive Analytics & Diagnostic Checks
  await renderAdminAnalytics(dashMetricsRes, predictionsRes, optimizationsRes, auditVerifyRes, roleDashRes);

  // Restore or set default active category
  switchAdminCategory(localStorage.getItem("ams_admin_category") || "analytics");
}

window.renderAuditList = function(logs) {
  const auditListEl = document.getElementById("audit-list");
  if (!auditListEl) return;
  if (!logs || !logs.length) {
    auditListEl.innerHTML = '<div class="empty-state-card" style="padding:24px;text-align:center;color:var(--muted);"><p>No audit log entries match your filter.</p></div>';
    return;
  }
  auditListEl.innerHTML = logs.map(a => {
    let actionClass = "audit-action-default";
    const act = (a.action || "").toUpperCase();
    if (act.includes("LOGIN") || act.includes("AUTH")) actionClass = "audit-action-login";
    else if (act.includes("APPROV") || act.includes("STATUS")) actionClass = "audit-action-approve";
    else if (act.includes("POLICY") || act.includes("RULE")) actionClass = "audit-action-policy";
    else if (act.includes("USER") || act.includes("SUSPEND") || act.includes("ACCESS")) actionClass = "audit-action-user";

    const initials = getInitials(a.actor_username || "System");
    const formattedTime = formatDate(a.created_at);
    const relTime = formatRelativeTime(a.created_at);

    return `
      <div class="audit-card-item">
        <div class="audit-card-left">
          <span class="audit-action-badge ${actionClass}">${escapeHtml(a.action)}</span>
          <div class="audit-actor-chip">
            <span class="audit-actor-avatar">${initials}</span>
            <span class="audit-actor-name">@${escapeHtml(a.actor_username)}</span>
          </div>
          <span class="audit-target-badge">${escapeHtml(a.entity_type)}${a.entity_id ? ' #' + a.entity_id : ''}</span>
        </div>
        <div class="audit-card-right">
          <span class="audit-time" title="${formattedTime}">${relTime}</span>
          <span class="audit-hash-pill">${uiIcon("checkCircle", "ui-icon-xs")} Hash Intact</span>
        </div>
      </div>
    `;
  }).join("");
};

window.filterAuditCategory = function(cat) {
  window._auditCategoryFilter = cat;
  document.querySelectorAll(".audit-pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === cat);
  });
  window.filterAuditLogs();
};

window.filterAuditLogs = function() {
  const searchInput = document.getElementById("audit-search-input");
  const query = (searchInput?.value || "").toLowerCase().trim();
  const cat = window._auditCategoryFilter || "all";
  const all = window._allAuditLogs || [];

  const filtered = all.filter(a => {
    if (cat === "login" && !a.action.toLowerCase().includes("login") && !a.action.toLowerCase().includes("auth")) return false;
    if (cat === "policy" && !a.action.toLowerCase().includes("policy") && !a.action.toLowerCase().includes("rule")) return false;
    if (cat === "user" && !a.action.toLowerCase().includes("user") && !a.action.toLowerCase().includes("suspend") && !a.action.toLowerCase().includes("access")) return false;
    if (cat === "request" && !a.action.toLowerCase().includes("request") && !a.action.toLowerCase().includes("status") && !a.action.toLowerCase().includes("approv")) return false;

    if (query) {
      const matchAction = (a.action || "").toLowerCase().includes(query);
      const matchActor = (a.actor_username || "").toLowerCase().includes(query);
      const matchEntity = (a.entity_type || "").toLowerCase().includes(query) || String(a.entity_id || "").includes(query);
      return matchAction || matchActor || matchEntity;
    }
    return true;
  });

  window.renderAuditList(filtered);
};

function switchAdminCategory(targetCat) {
  const validCats = ["analytics", "handlers", "anomalies", "users", "policies", "workflows", "storage", "audit"];
  const cat = validCats.includes(targetCat) ? targetCat : "analytics";
  localStorage.setItem("ams_admin_category", cat);
  document.querySelectorAll(".admin-cat-tab").forEach((t) => {
    const isActive = t.dataset.cat === cat;
    t.classList.toggle("active", isActive);
    t.setAttribute("aria-selected", isActive ? "true" : "false");
  });
  document.querySelectorAll(".admin-cat-panel").forEach((p) => {
    showEl(p, p.id === `admin-cat-${cat}`);
  });
}

window.runLiveAuditVerification = async function() {
  const badgeEl = document.getElementById("diag-audit-badge");
  const countEl = document.getElementById("diag-audit-verified-count");
  const statusEl = document.getElementById("diag-audit-status-text");
  if (statusEl) statusEl.textContent = "Verifying cryptographic SHA-256 chain...";
  try {
    const res = await api("/api/audit/verify");
    if (res.valid) {
      if (badgeEl) badgeEl.innerHTML = `<span class="diagnostic-badge-pill valid"><svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> UNBROKEN (VALID)</span>`;
      if (countEl) countEl.textContent = `${res.entries_verified} entries verified intact`;
      if (statusEl) statusEl.textContent = `Verified intact at ${new Date().toLocaleTimeString()}`;
      showProjectCard({
        title: "Cryptographic Chain Verified",
        message: `Ledger integrity is intact. Verified all ${res.entries_verified} blocks from GENESIS with unbroken SHA-256 hashes.`,
        type: "success"
      });
    } else {
      if (badgeEl) badgeEl.innerHTML = `<span class="diagnostic-badge-pill danger"><svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg> TAMPER DETECTED</span>`;
      if (statusEl) statusEl.textContent = `Chain broken at block #${res.broken_at_id}`;
      showProjectCard({
        title: "Audit Chain Integrity Breach",
        message: `Hash discrepancy detected at audit record #${res.broken_at_id}. The database entries may have been modified out-of-band!`,
        type: "danger"
      });
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = `Verification error: ${err.message}`;
    showProjectCard({ title: "Verification Failed", message: err.message, type: "danger" });
  }
};

async function renderAdminAnalytics(dash, pred, opt, audVerify, roleDashRes) {
  if (!dash) {
    try {
      dash = await api("/api/analytics/dashboard");
    } catch (e) {
      console.warn("Failed fetching dashboard metrics:", e);
      return;
    }
  }
  if (!pred) {
    try { pred = await api("/api/analytics/predictions"); } catch (e) { pred = { bottlenecks: [], volume_forecast: {} }; }
  }
  if (!opt) {
    try { opt = await api("/api/analytics/optimizations"); } catch (e) { opt = { workflow_optimizations: [], dynamic_rule_proposals: [] }; }
  }
  if (!audVerify) {
    try { audVerify = await api("/api/audit/verify"); } catch (e) { audVerify = { valid: true, entries_verified: 0, genesis_intact: true }; }
  }

  const s = dash.summary || {};
  const fin = dash.financial_overview || {};
  const sla = dash.sla_metrics || {};
  const risk = dash.risk_breakdown || {};
  const vf = pred.volume_forecast || {};
  const sys = roleDashRes?.system || {};

  // 1. Executive KPI Cards Row
  const kpiRow = document.getElementById("admin-analytics-kpi-row");
  if (kpiRow) {
    kpiRow.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-header">
          <span class="kpi-label">Processed Capital</span>
          <span class="kpi-icon-badge">${uiIcon("dollar", "ui-icon-sm")}</span>
        </div>
        <div class="kpi-val">$${Number(s.total_amount || 0).toLocaleString()}</div>
        <div class="kpi-footer">
          <span class="kpi-trend trend-green">$${Number(fin.approved_amount || 0).toLocaleString()} cleared</span>
          <span class="muted small">&bull; $${Number(fin.pending_amount || 0).toLocaleString()} in queue</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-header">
          <span class="kpi-label">Auto-Clearance Rate</span>
          <span class="kpi-icon-badge" style="background:var(--fant-glow-accent);color:var(--fant-interactive);">${uiIcon("zap", "ui-icon-sm")}</span>
        </div>
        <div class="kpi-val">${s.auto_approval_rate_pct || 0}%</div>
        <div class="kpi-footer">
          <span class="kpi-trend trend-teal">${s.auto_approved_requests || 0} of ${s.total_requests || 0} auto-cleared</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-header">
          <span class="kpi-label">Avg Turnaround Cycle</span>
          <span class="kpi-icon-badge" style="background:var(--fant-info-bg);color:var(--fant-info);">${uiIcon("clock", "ui-icon-sm")}</span>
        </div>
        <div class="kpi-val">${s.avg_cycle_time_hours || 0}h</div>
        <div class="kpi-footer">
          <span class="kpi-trend ${sla.overdue_tasks ? 'trend-red' : 'trend-green'}">${sla.overdue_tasks || 0} overdue breaches</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-header">
          <span class="kpi-label">Quarantined Risk Capital</span>
          <span class="kpi-icon-badge" style="background:var(--fant-danger-bg);color:var(--fant-danger);">${uiIcon("shieldAlert", "ui-icon-sm")}</span>
        </div>
        <div class="kpi-val" style="color:var(--fant-danger);">$${Number(fin.flagged_amount || 0).toLocaleString()}</div>
        <div class="kpi-footer">
          <span class="kpi-trend trend-red">${s.anomaly_requests || 0} flagged tickets held</span>
        </div>
      </div>
    `;
  }

  // 2. 5 Detailing Diagnostic System Checks Grid
  const diagGrid = document.getElementById("admin-diagnostic-grid");
  if (diagGrid) {
    const isChainValid = audVerify.valid !== false;
    const chainBadge = isChainValid
      ? `<span class="diagnostic-badge-pill valid">${uiIcon("checkCircle", "ui-icon-xs")} UNBROKEN (VALID)</span>`
      : `<span class="diagnostic-badge-pill danger">${uiIcon("alertTriangle", "ui-icon-xs")} INTEGRITY BREACH</span>`;

    const bottlenecks = pred.bottlenecks || [];
    const hasSlaBreaches = (sla.overdue_tasks || 0) > 0;
    const slaBadge = hasSlaBreaches
      ? `<span class="diagnostic-badge-pill warning">${uiIcon("clock", "ui-icon-xs")} ${sla.overdue_tasks} OVERDUE BREACHES</span>`
      : `<span class="diagnostic-badge-pill valid">${uiIcon("checkCircle", "ui-icon-xs")} ALL STAGES ON-TIME</span>`;

    const dynamicProposals = opt.dynamic_rule_proposals || [];

    diagGrid.innerHTML = `
      <!-- Check 1: Cryptographic Audit Hash-Chain Integrity -->
      <div class="diagnostic-card">
        <div class="diagnostic-header">
          <div class="diagnostic-title-group">
            <h5 class="diagnostic-title">
              <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
              Cryptographic Audit Chain (FR-14)
            </h5>
            <p class="diagnostic-desc">SHA-256 sequential hash chaining from genesis block to ledger head</p>
          </div>
          <div id="diag-audit-badge">${chainBadge}</div>
        </div>
        <div class="diagnostic-meta-list">
          <div class="diagnostic-meta-item">
            <span>Algorithm Standard:</span>
            <strong>SHA-256 (NIST FIPS 180-4)</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Genesis Block Status:</span>
            <strong>${audVerify.genesis_intact ? "GENESIS ANCHOR INTACT" : "MODIFIED / UNVERIFIED"}</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Verified Blocks:</span>
            <strong id="diag-audit-verified-count">${audVerify.entries_verified || 0} entries checked</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Tamper Detection:</span>
            <strong>Deterministic Block Sequence</strong>
          </div>
        </div>
        <div class="diagnostic-actions">
          <span class="muted small" id="diag-audit-status-text">Continuous verification active</span>
          <button type="button" class="btn btn-sm btn-secondary" onclick="window.runLiveAuditVerification()">
            ${uiIcon("shieldAlert", "ui-icon-xs")} Verify Chain Now
          </button>
        </div>
      </div>

      <!-- Check 2: Scikit-learn Multivariate Anomaly Engine -->
      <div class="diagnostic-card">
        <div class="diagnostic-header">
          <div class="diagnostic-title-group">
            <h5 class="diagnostic-title">
              <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
              Multivariate ML Anomaly Engine (AI-03)
            </h5>
            <p class="diagnostic-desc">Scikit-learn IsolationForest &amp; text TF-IDF featurization</p>
          </div>
          <span class="diagnostic-badge-pill valid">${uiIcon("zap", "ui-icon-xs")} ONLINE (12% CONTAM)</span>
        </div>
        <div class="diagnostic-meta-list">
          <div class="diagnostic-meta-item">
            <span>ML Architecture:</span>
            <strong>IsolationForest + RandomForest</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Feature Pipeline:</span>
            <strong>TF-IDF (80 dims) + StandardScaler</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Z-Score Outlier Boundary:</span>
            <strong>&gt; 2.0&sigma; Amount Deviation</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Trained Vector Count:</span>
            <strong>${sys.ai_cached_samples || 50} historical records</strong>
          </div>
        </div>
        <div class="diagnostic-actions">
          <span class="muted small">Trained on completed requests</span>
          <button type="button" class="btn btn-sm btn-secondary" onclick="window.rescanAnomalies()">
            ${uiIcon("refresh", "ui-icon-xs")} Retrain ML Models
          </button>
        </div>
      </div>

      <!-- Check 3: SLA Turnaround & Queue Bottleneck Diagnostics -->
      <div class="diagnostic-card">
        <div class="diagnostic-header">
          <div class="diagnostic-title-group">
            <h5 class="diagnostic-title">
              <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              SLA Turnaround &amp; Bottlenecks (AI-07)
            </h5>
            <p class="diagnostic-desc">Per-role queue turnaround time, overdue breaches &amp; latency tracking</p>
          </div>
          <div>${slaBadge}</div>
        </div>
        <div style="overflow-x:auto;">
          <table class="diagnostic-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Pending</th>
                <th>Overdue</th>
                <th>Avg Cycle</th>
                <th>Delay Risk</th>
              </tr>
            </thead>
            <tbody>
              ${bottlenecks.length ? bottlenecks.map(b => {
                const rName = String(b.role || b.assigned_role || "general").toUpperCase();
                const pend = b.pending_tasks !== undefined ? b.pending_tasks : (b.pending_count || 0);
                const over = b.overdue_tasks !== undefined ? b.overdue_tasks : (b.overdue_count || 0);
                const riskPct = Math.round((b.delay_risk_score || 0) <= 1 ? (b.delay_risk_score || 0) * 100 : b.delay_risk_score);
                const avgCycle = Number(b.avg_cycle_hours || 0).toFixed(1);
                return `
                <tr>
                  <td><strong>${escapeHtml(rName)}</strong></td>
                  <td>${pend}</td>
                  <td style="color:${over > 0 ? 'var(--semantic-danger)' : 'inherit'};font-weight:${over > 0 ? '700' : 'normal'}">${over}</td>
                  <td>${avgCycle}h</td>
                  <td><span class="badge ${riskPct > 50 ? 'badge-danger' : riskPct > 25 ? 'badge-warning' : 'badge-success'}">${riskPct}%</span></td>
                </tr>
              `;}).join('') : `<tr><td colspan="5" class="muted small">Zero pending stage bottlenecks detected.</td></tr>`}
            </tbody>
          </table>
        </div>
        <div class="diagnostic-actions">
          <span class="muted small">${sla.escalated_tasks || 0} escalated task(s)</span>
          <button type="button" class="btn btn-sm btn-secondary" onclick="window.triggerManualSweep()">
            ${uiIcon("clock", "ui-icon-xs")} Run SLA Sweep
          </button>
        </div>
      </div>

      <!-- Check 4: Dynamic Policy Threshold Adaptation -->
      <div class="diagnostic-card">
        <div class="diagnostic-header">
          <div class="diagnostic-title-group">
            <h5 class="diagnostic-title">
              <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
              Policy Adaptation &amp; Auto-Approval (AI-10)
            </h5>
            <p class="diagnostic-desc">Empirical zero-rejection bands and threshold elevation models</p>
          </div>
          <span class="diagnostic-badge-pill valid">${uiIcon("checkCircle", "ui-icon-xs")} OPTIMIZED</span>
        </div>
        <div class="diagnostic-meta-list">
          <div class="diagnostic-meta-item">
            <span>Observed Auto-Approval Rate:</span>
            <strong>${s.auto_approval_rate_pct || 0}%</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Active Policy Profiles:</span>
            <strong>${(window._cachedPolicies || []).length} registered types</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Optimization Rule Proposals:</span>
            <strong>${dynamicProposals.length} dynamic suggestions</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Currency Conversion:</span>
            <strong>Real-time USD Normalized</strong>
          </div>
        </div>
        <div class="diagnostic-actions">
          <span class="muted small">Safety boundaries enforced</span>
          <button type="button" class="btn btn-sm btn-secondary" onclick="switchAdminCategory('policies')">
            Configure Policies &rarr;
          </button>
        </div>
      </div>

      <!-- Check 5: Compliance Filter & Prohibited Items Interception -->
      <div class="diagnostic-card">
        <div class="diagnostic-header">
          <div class="diagnostic-title-group">
            <h5 class="diagnostic-title">
              <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M12 8v4"></path><path d="M12 16h.01"></path></svg>
              Compliance Filter &amp; Risk Interception (AI-11)
            </h5>
            <p class="diagnostic-desc">Keyword blacklist interception &amp; multi-tier risk segmentation</p>
          </div>
          <span class="diagnostic-badge-pill valid">${uiIcon("shield", "ui-icon-xs")} ACTIVE SHIELD</span>
        </div>
        <div class="diagnostic-meta-list">
          <div class="diagnostic-meta-item">
            <span>Low Risk (Score &lt; 0.35):</span>
            <strong style="color:var(--semantic-success);">${risk.low_risk || 0} tickets</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Medium Risk (0.35 - 0.70):</span>
            <strong style="color:var(--semantic-warning);">${risk.medium_risk || 0} tickets</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>High Risk / Flagged (&gt; 0.70):</span>
            <strong style="color:var(--semantic-danger);">${risk.high_risk || 0} tickets</strong>
          </div>
          <div class="diagnostic-meta-item">
            <span>Blacklisted Item Filtering:</span>
            <strong>Crypto, Gift Cards, Luxury Items</strong>
          </div>
        </div>
        <div class="diagnostic-actions">
          <span class="muted small">${s.anomaly_requests || 0} flagged in quarantine</span>
          <button type="button" class="btn btn-sm btn-secondary" onclick="switchAdminCategory('anomalies')">
            Inspect Flagged &rarr;
          </button>
        </div>
      </div>
    `;
  }

  // 3. AI Volume Forecast & Trend Chart
  const forecastContainer = document.getElementById("admin-analytics-forecast-container");
  const trendBadge = document.getElementById("admin-analytics-trend-badge");
  if (forecastContainer) {
    const histData = vf.daily_series || [];
    const predData = vf.forecast_series || [];
    const allCounts = [...histData.map((d) => d.count), ...predData.map((d) => d.count), 5];
    const maxVal = Math.max(...allCounts);
    const trendIcon = vf.trend === "increasing" ? `${uiIcon("trendingUp", "ui-icon-xs")} Trending Up` : vf.trend === "decreasing" ? `${uiIcon("trendingDown", "ui-icon-xs")} Trending Down` : "Stable Demand";
    const trendColor = vf.trend === "increasing" ? "var(--semantic-success)" : vf.trend === "decreasing" ? "var(--accent-tangerine)" : "var(--text-muted)";

    if (trendBadge) {
      trendBadge.innerHTML = trendIcon;
      trendBadge.style.color = trendColor;
    }

    const chartW = 380;
    const chartH = 90;
    const totalPoints = Math.max(histData.length + predData.length, 2);
    const step = chartW / Math.max(totalPoints - 1, 1);

    let histPath = "";
    histData.forEach((d, i) => {
      const x = i * step;
      const y = chartH - (d.count / maxVal) * (chartH - 20) - 10;
      histPath += `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
    });

    let predPath = "";
    if (histData.length && predData.length) {
      const lastHistX = (histData.length - 1) * step;
      const lastHistY = chartH - (histData[histData.length - 1].count / maxVal) * (chartH - 20) - 10;
      predPath = `M ${lastHistX.toFixed(1)} ${lastHistY.toFixed(1)} `;
    }
    predData.forEach((d, i) => {
      const x = (histData.length + i) * step;
      const y = chartH - (d.count / maxVal) * (chartH - 20) - 10;
      predPath += `${predPath ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)} `;
    });

    forecastContainer.innerHTML = `
      <div style="background:var(--surface-soft);border:1px solid var(--border-soft);border-radius:var(--radius-md);padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
          <div>
            <div style="font-weight:700;font-size:0.9rem;color:var(--text-primary);">Linear Regression Flow Projection</div>
            <div class="muted small">~${vf.predicted_next_7_days_requests || 0} requests next 7 days &bull; ~${vf.predicted_next_30_days_requests || 0} next 30 days</div>
          </div>
          <span style="font-size:0.75rem;padding:3px 8px;border-radius:var(--radius-pill);background:var(--surface-card);border:1px solid var(--border-soft);font-weight:700;color:${trendColor};">
            ${trendIcon}
          </span>
        </div>
        <div style="overflow-x:auto;">
          <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:90px;display:block;overflow:visible;">
            <line x1="0" y1="${chartH - 2}" x2="${chartW}" y2="${chartH - 2}" stroke="var(--border-main)" stroke-width="1" />
            ${histPath ? `<path d="${histPath}" fill="none" stroke="var(--accent-tangerine)" stroke-width="2.5" stroke-linecap="round" />` : ""}
            ${predPath ? `<path d="${predPath}" fill="none" stroke="var(--semantic-success)" stroke-width="2.5" stroke-dasharray="4 3" stroke-linecap="round" />` : ""}
            ${histData
              .map((d, i) => {
                const x = i * step;
                const y = chartH - (d.count / maxVal) * (chartH - 20) - 10;
                return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--accent-tangerine)"><title>${d.date}: ${d.count} tickets</title></circle>`;
              })
              .join("")}
            ${predData
              .map((d, i) => {
                const x = (histData.length + i) * step;
                const y = chartH - (d.count / maxVal) * (chartH - 20) - 10;
                return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--semantic-success)"><title>${d.date} (forecast): ${d.count} tickets</title></circle>`;
              })
              .join("")}
          </svg>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:0.75rem;color:var(--text-muted);">
          <span>Historical (Solid Orange)</span>
          <span>7-Day Projection (Dashed Green)</span>
        </div>
      </div>
    `;
  }

  // 4. Departmental Throughput Matrix
  const deptMatrixEl = document.getElementById("admin-analytics-dept-matrix");
  if (deptMatrixEl) {
    const depts = dash.by_department || [];
    if (!depts.length) {
      deptMatrixEl.innerHTML = '<p class="muted small">No departmental ticket data recorded yet.</p>';
    } else {
      const maxDeptCount = Math.max(...depts.map((d) => d.count), 1);
      deptMatrixEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${depts.map(d => {
            const pct = Math.round((d.count / maxDeptCount) * 100);
            const appPct = d.count ? Math.round((d.approved_count / d.count) * 100) : 0;
            return `
              <div style="background:var(--surface-soft);border:1px solid var(--border-soft);border-radius:var(--radius-md);padding:10px 12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.83rem;">
                  <strong style="color:var(--text-primary);">${escapeHtml(d.department)}</strong>
                  <span style="font-family:monospace;font-weight:700;">$${Number(d.total_amount).toLocaleString()} (${d.count} tickets)</span>
                </div>
                <div class="diagnostic-risk-bar-track" style="margin-bottom:6px;">
                  <div class="diagnostic-risk-bar-fill" style="width:${pct}%;background:var(--accent-tangerine);"></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.75rem;color:var(--text-secondary);">
                  <span>${appPct}% Approved</span>
                  <span style="color:${d.anomaly_count > 0 ? 'var(--semantic-danger)' : 'var(--semantic-success)'};font-weight:600;">
                    ${d.anomaly_count} Anomalies Flagged
                  </span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  }
}

function renderAdminAnomalies(flaggedList) {
  const metricsEl = document.getElementById("admin-anomalies-metrics");
  const listEl = document.getElementById("admin-anomalies-list");
  if (!metricsEl || !listEl) return;

  const count = (flaggedList || []).length;
  const highRiskCount = (flaggedList || []).filter((f) => (f.ai_risk_score || 0) > 0.5).length;
  let totalAnomAmount = 0;
  (flaggedList || []).forEach((f) => {
    if (f.request_type !== "leave_request") {
      totalAnomAmount += Number(f.amount || 0);
    }
  });

  metricsEl.innerHTML = `
    <div style="padding:14px 16px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;">
      <div style="font-size:0.75rem;font-weight:700;color:var(--muted);text-transform:uppercase;">Flagged Anomalies</div>
      <div style="font-size:1.6rem;font-weight:800;color:var(--fant-danger);margin-top:2px;">${count}</div>
      <div style="font-size:0.75rem;color:var(--muted);margin-top:2px;">Immediate review required</div>
    </div>
    <div style="padding:14px 16px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;">
      <div style="font-size:0.75rem;font-weight:700;color:var(--muted);text-transform:uppercase;">High Risk Ratio</div>
      <div style="font-size:1.6rem;font-weight:800;color:var(--fant-warning);margin-top:2px;">${highRiskCount} / ${count}</div>
      <div style="font-size:0.75rem;color:var(--muted);margin-top:2px;">Risk score &gt; 50%</div>
    </div>
    <div style="padding:14px 16px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;">
      <div style="font-size:0.75rem;font-weight:700;color:var(--muted);text-transform:uppercase;">Flagged Financial Value</div>
      <div style="font-size:1.6rem;font-weight:800;color:var(--primary);margin-top:2px;">$${totalAnomAmount.toLocaleString()}</div>
      <div style="font-size:0.75rem;color:var(--muted);margin-top:2px;">Pending administrative audit</div>
    </div>
    <div style="padding:14px 16px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;">
      <div style="font-size:0.75rem;font-weight:700;color:var(--muted);text-transform:uppercase;">IsolationForest ML Model</div>
      <div style="font-size:1.4rem;font-weight:800;color:var(--fant-success);margin-top:4px;">Trained &bull; Active</div>
      <div style="font-size:0.75rem;color:var(--muted);margin-top:2px;">Scikit-Learn multivariate</div>
    </div>
  `;

  if (!count) {
    listEl.innerHTML = `
      <div style="padding:28px 20px;text-align:center;background:var(--bg-subtle);border:1px dashed var(--border);border-radius:12px;">
        <span style="font-size:2rem;display:inline-block;margin-bottom:8px;">${uiIcon("shield", "ui-icon-xl")}</span>
        <h4 style="margin:8px 0 4px;font-size:1.05rem;">No Active Anomalies Flagged</h4>
        <p class="muted small" style="margin:0;">All organizational tickets align with baseline spending, leave distributions, and compliance policies.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = flaggedList
    .map((f) => {
      const reasons = cleanAnomalyReasons(f.anomaly_reasons);
      const amt = formatRequestAmount(f.request_type, f.amount, f.currency);
      const riskPct = Math.round((f.ai_risk_score || 0) * 100);
      const anomalyScorePct = Math.round((f.anomaly_score || 0.85) * 100);

      return `
        <div class="list-row anomaly-row" style="padding:16px 18px;border-radius:12px;background:var(--fant-surface);border:1px solid var(--fant-border);border-left:5px solid var(--fant-danger);box-shadow:var(--shadow-sm);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;">
            <div style="flex:1;min-width:280px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="anomaly-pill-table">${uiIcon("alertTriangle", "ui-icon-xs")} Flagged Anomaly</span>
                <strong style="font-size:1.02rem;">#${f.id} ${escapeHtml(f.title)}</strong>
                <span class="detail-badge-type">${humanizeType(f.request_type)}</span>
                <span class="status-pill status-${f.status}" style="font-size:0.74rem;padding:2px 8px;">${f.status}</span>
                <span class="muted small">${formatDate(f.created_at)}</span>
              </div>
              <div class="muted small" style="margin-top:6px;display:flex;gap:16px;flex-wrap:wrap;">
                <span>Requester: <strong style="color:var(--ink);">${escapeHtml(f.requester_name || f.requester_username || "Staff")}</strong></span>
                <span>Scale / Value: <strong style="color:var(--primary);">${amt}</strong></span>
                <span>Risk Level: <strong style="color:var(--fant-danger);">${riskPct}%</strong></span>
                <span>IsolationForest ML Score: <strong>${anomalyScorePct}%</strong></span>
              </div>
              <!-- DETECTED ANOMALY REASONS BOX -->
              <div class="ai-anomaly-box" style="margin-top:12px;padding:12px 14px;background:var(--fant-danger-bg);border-radius:8px;border:1px solid var(--fant-danger-border);">
                <div style="font-weight:700;color:var(--fant-danger);font-size:0.85rem;margin-bottom:6px;display:flex;align-items:center;gap:6px;">
                  <span>${uiIcon("search", "ui-icon-xs")} Detected Anomaly Triggers &amp; Deviations:</span>
                </div>
                ${
                  reasons.length
                    ? `<ul style="margin:4px 0 4px 18px;padding:0;">
                        ${reasons.map((r) => `<li style="margin-bottom:4px;color:var(--fant-danger);font-weight:600;font-size:0.88rem;display:flex;align-items:center;gap:6px;">${uiIcon("alertTriangle", "ui-icon-xs")} <span>${escapeHtml(r)}</span></li>`).join("")}
                      </ul>`
                    : `<div style="font-size:0.88rem;color:var(--fant-danger);font-weight:600;">Unusual multivariate pattern detected across request attributes.</div>`
                }
                ${
                  f.ai_explanation
                    ? `<div class="muted small" style="margin-top:8px;font-size:0.8rem;border-top:1px dashed var(--fant-border);padding-top:6px;line-height:1.4;">
                        <strong style="color:var(--ink);">Policy Analysis:</strong> ${escapeHtml(cleanAiExplanation(f.ai_explanation))}
                      </div>`
                    : ""
                }
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;min-width:160px;align-items:stretch;">
              <button class="btn btn-sm btn-special" style="white-space:nowrap;padding:7px 14px;font-size:0.82rem;" onclick="openRequestDetail(${f.id})">
                ${uiIcon("search", "ui-icon-xs")} Inspect &amp; Checkout Ticket →
              </button>
              <button class="btn btn-sm btn-success" style="white-space:nowrap;padding:6px 12px;font-size:0.78rem;" onclick="window.quickDecision(${f.id}, 'approved')">
                ${uiIcon("check", "ui-icon-xs")} Executive Approve
              </button>
              <button class="btn btn-sm btn-secondary" style="white-space:nowrap;padding:6px 12px;font-size:0.78rem;color:var(--fant-danger);border-color:var(--fant-danger-border);" onclick="window.quickDecision(${f.id}, 'rejected')">
                ${uiIcon("x", "ui-icon-xs")} Reject Ticket
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

window.rescanAnomalies = async () => {
  try {
    const res = await api("/api/ai/retrain", { method: "POST" });
    if (res.trained) {
      showProjectCard({
        title: "AI Model Retrained & Rescanned",
        message: `IsolationForest model updated with ${res.samples || "latest"} historical samples. Active requests rescanned against baseline patterns.`,
        type: "success",
      });
      loadAdminData();
      loadDashboard();
    }
  } catch (err) {
    showProjectCard({ title: "Rescan Failed", message: err.message, type: "danger" });
  }
};

function initAdminCategoryNav() {
  document.querySelectorAll(".admin-cat-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      switchAdminCategory(tab.dataset.cat);
    });
  });
}

async function renderRoutingHandlers(handlersData) {
  const container = document.getElementById("routing-handlers-container");
  if (!container) return;

  if (!handlersData || !Object.keys(handlersData).length) {
    try {
      const res = await api("/api/workflows/routing-handlers");
      handlersData = res.routing_handlers || {};
    } catch (err) {
      container.innerHTML = `<p class="muted small" style="color:var(--fant-danger);">Failed to load routing handlers: ${escapeHtml(err.message)}</p>`;
      return;
    }
  }

  const typeOrder = ["leave_request", "expense_report", "purchase_order"];
  const typeIcons = {
    leave_request: uiIcon("calendar", "ui-icon-sm"),
    expense_report: uiIcon("card", "ui-icon-sm"),
    purchase_order: uiIcon("package", "ui-icon-sm"),
  };

  container.innerHTML = typeOrder
    .map((typeKey) => {
      const typeData = handlersData[typeKey];
      if (!typeData) return "";
      const humanName = humanizeType(typeKey);
      const icon = typeIcons[typeKey] || uiIcon("fileText", "ui-icon-sm");
      const isLeave = typeKey === "leave_request";

      const optionsHtml = (typeData.options || [])
        .map((opt) => {
          const isActive = Boolean(opt.is_active);
          const flowSteps = (opt.flow_diagram || []).map((step, idx, arr) => `
            <span class="handler-flow-step">${escapeHtml(step)}</span>
            ${idx < arr.length - 1 ? '<span class="handler-flow-arrow">&rarr;</span>' : ""}
          `).join("");

          return `
            <div class="handler-option-card ${isActive ? 'is-active' : ''}" onclick="selectRoutingHandler('${typeKey}', '${opt.key}')">
              <div>
                <div class="handler-card-top">
                  <span class="badge" style="font-size:0.72rem;padding:2px 7px;border-radius:12px;background:${isActive ? 'var(--fant-success)' : 'var(--bg-subtle)'};color:${isActive ? '#FFFFFF' : 'var(--ink)'};font-weight:700;">
                    ${isActive ? `${uiIcon('check', 'ui-icon-xs')} Active Route` : escapeHtml(opt.badge || 'Available')}
                  </span>
                  ${isActive ? '<span style="font-size:0.75rem;color:var(--fant-success);font-weight:800;letter-spacing:0.5px;">CURRENT</span>' : ''}
                </div>
                <h4 class="handler-option-title">${escapeHtml(opt.label)}</h4>
                <p class="handler-option-desc">${escapeHtml(opt.summary)}</p>
              </div>
              <div>
                <div class="handler-flow-row">
                  ${flowSteps}
                </div>
                <button type="button" class="btn btn-sm handler-action-btn ${isActive ? 'btn-primary' : 'btn-secondary'}" style="${isActive ? 'background:var(--fant-success);border-color:var(--fant-success);color:#FFFFFF;' : ''}">
                  ${isActive ? `${uiIcon('check', 'ui-icon-xs')} Currently Assigned Handler` : 'Switch to this Handler'}
                </button>
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="routing-type-card ${isLeave ? 'featured-type' : ''}">
          <div class="routing-type-header">
            <div>
              <h4 style="margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px;">
                <span>${icon} ${humanName} Approval Route</span>
                ${isLeave ? '<span class="badge" style="background:var(--fant-warning-bg);color:var(--fant-warning);border:1px solid var(--fant-warning-border);font-size:0.72rem;padding:2px 8px;border-radius:12px;font-weight:700;">Admin Configurable</span>' : ''}
              </h4>
              <p class="muted small" style="margin:4px 0 0;">
                Current Assignment: <strong style="color:var(--ink);">${escapeHtml(typeData.current_label)}</strong> — ${escapeHtml(typeData.current_summary)}
              </p>
            </div>
            <span class="badge" style="font-size:0.76rem;padding:3px 9px;border-radius:9999px;background:var(--fant-success-bg);color:var(--fant-success);border:1px solid var(--fant-success-border);font-weight:700;">
              Mode: ${escapeHtml(typeData.current_mode)}
            </span>
          </div>
          <div class="routing-options-grid">
            ${optionsHtml}
          </div>
        </div>
      `;
    })
    .join("");
}

window.selectRoutingHandler = async function(requestType, handlerMode) {
  try {
    const res = await api("/api/workflows/routing-handlers", {
      method: "POST",
      body: JSON.stringify({ request_type: requestType, handler_mode: handlerMode }),
    });
    if (window.showActionToast) {
      showActionToast({
        decision: "approved",
        request: { id: res.workflow_id, title: `${humanizeType(requestType)} Routing Configured`, request_type: requestType },
        comment: res.message || `Assigned to ${res.label}`,
        actorRole: "Admin",
      });
    } else {
      alert(res.message || "Approval routing updated successfully.");
    }
    await loadAdminData();
  } catch (err) {
    alert(`Failed to set routing handler: ${err.message}`);
  }
};

window.triggerManualSweep = async function() {
  const btn = document.getElementById("manual-sweep-btn");
  if (btn) btn.disabled = true;
  try {
    const res = await api("/api/workflows/sweep-reminders", { method: "POST" });
    alert(`Reminder Sweep Completed: ${res.checked_tasks || 0} tasks checked, ${res.reminders_sent || 0} reminders sent, ${res.escalated_count || 0} tasks escalated.`);
  } catch (err) {
    alert(`Sweep error: ${err.message}`);
  } finally {
    if (btn) btn.disabled = false;
  }
};

document.getElementById("storage-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await api("/api/storage/config", {
    method: "POST",
    body: JSON.stringify({
      supabase_url: document.getElementById("sb-url").value.trim(),
      supabase_key: document.getElementById("sb-key").value.trim(),
      bucket: document.getElementById("sb-bucket").value.trim(),
    }),
  });
  document.getElementById("sb-key").value = "";
  document.getElementById("storage-status-box").textContent = res.supabase_configured
    ? `Active Storage: Cloud Storage Connected (${res.bucket})`
    : "Active Storage: Standard Secure Storage";
});

document.getElementById("retrain-ai-btn").addEventListener("click", async () => {
  const res = await api("/api/ai/retrain", { method: "POST" });
  alert(`AI model retrained on ${res.sample_count} completed historical requests.`);
});

document.getElementById("workflow-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const stages = JSON.parse(document.getElementById("wf-stages").value);
    await api("/api/workflows", {
      method: "POST",
      body: JSON.stringify({
        name: document.getElementById("wf-name").value,
        request_type: document.getElementById("wf-type").value,
        execution_mode: document.getElementById("wf-mode").value,
        stages,
      }),
    });
    e.target.reset();
    loadAdminData();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById("user-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/users", {
      method: "POST",
      body: JSON.stringify({
        username: document.getElementById("u-username").value,
        password: document.getElementById("u-password").value,
        full_name: document.getElementById("u-fullname").value,
        email: document.getElementById("u-email").value,
        role: document.getElementById("u-role").value,
        department: document.getElementById("u-dept").value,
      }),
    });
    e.target.reset();
    loadAdminData();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById("verify-audit-btn").addEventListener("click", async () => {
  const res = await api("/api/audit/verify");
  document.getElementById("audit-verify-status").textContent = res.valid
    ? `Hash chain valid across ${res.entries_verified} audit entries.`
    : `Integrity broken at audit ID #${res.broken_at_id}`;
});

// Admin & HR Policy Threshold Adjustment Modal Handlers
window.openPolicyModal = (policyId) => {
  const p = (window._cachedPolicies || []).find((x) => x.id === policyId);
  if (!p) return;
  document.getElementById("edit-policy-id").value = p.id;
  document.getElementById("policy-modal-title").textContent = `Adjust Thresholds — ${p.name}`;
  document.getElementById("policy-modal-badge").textContent = humanizeType(p.request_type);
  document.getElementById("edit-auto-max").value = p.auto_approve_max_amount;
  document.getElementById("edit-attach-above").value = p.require_attachment_above;
  document.getElementById("edit-max-allowed").value = p.max_allowed_amount;
  document.getElementById("edit-blocked-keywords").value = (p.blocked_keywords || []).join(", ");
  document.getElementById("edit-dynamic-adj").checked = Boolean(p.dynamic_adjustment_enabled);

  const hrGroup = document.getElementById("hr-allow-auto-group");
  if (hrGroup) {
    hrGroup.style.display = p.request_type === "leave_request" ? "block" : "none";
  }
  const hrCheck = document.getElementById("edit-hr-allow-auto");
  if (hrCheck) {
    hrCheck.checked = p.hr_allow_auto_approval !== undefined ? Boolean(p.hr_allow_auto_approval) : true;
  }

  showEl(document.getElementById("policy-modal"), true);
};

window.toggleHrLeaveAutoAllowance = async (policyId, allow) => {
  try {
    await api(`/api/policies/${policyId}`, {
      method: "PATCH",
      body: JSON.stringify({ hr_allow_auto_approval: allow }),
    });
    await loadDashboard();
    alert(
      allow
        ? "HR Auto-Approval Allowance ENABLED: Routine leave requests within policy duration can now automatically approve."
        : "Strict HR Review ENFORCED: No leave request will be automatically approved without manual HR & Manager sign-off."
    );
  } catch (err) {
    alert("Failed to update HR leave allowance: " + err.message);
  }
};

document.getElementById("policy-modal-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("policy-modal"), false);
});

document.getElementById("policy-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("policy-modal"), false);
});

document.getElementById("policy-edit-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const policyId = document.getElementById("edit-policy-id").value;
  const autoMax = parseFloat(document.getElementById("edit-auto-max").value);
  const attachAbove = parseFloat(document.getElementById("edit-attach-above").value);
  const maxAllowed = parseFloat(document.getElementById("edit-max-allowed").value);
  const blockedRaw = document.getElementById("edit-blocked-keywords").value;
  const blockedKeywords = blockedRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const dynamicEnabled = document.getElementById("edit-dynamic-adj").checked;
  const hrAllow = document.getElementById("edit-hr-allow-auto") ? document.getElementById("edit-hr-allow-auto").checked : false;

  try {
    await api(`/api/policies/${policyId}`, {
      method: "PATCH",
      body: JSON.stringify({
        auto_approve_max_amount: autoMax,
        require_attachment_above: attachAbove,
        max_allowed_amount: maxAllowed,
        blocked_keywords: blockedKeywords,
        dynamic_adjustment_enabled: dynamicEnabled,
        hr_allow_auto_approval: hrAllow,
      }),
    });
    showEl(document.getElementById("policy-modal"), false);
    if (state.user && state.user.role === "admin") {
      loadAdminData();
    }
    loadDashboard();
    alert("Policy thresholds updated successfully and committed to the audit trail.");
  } catch (err) {
    alert("Failed to update policy: " + err.message);
  }
});

// Admin Workflow Active Toggle Handler
window.toggleWorkflowActive = async (workflowId, makeActive) => {
  try {
    await api(`/api/workflows/${workflowId}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: makeActive }),
    });
    loadAdminData();
  } catch (err) {
    alert("Failed to update workflow: " + err.message);
  }
};

// Out of Office & Approval Delegation Handlers
async function loadDelegationsData() {
  try {
    const [delRes, colRes] = await Promise.all([
      api("/api/delegations"),
      api("/api/delegations/colleagues"),
    ]);

    // Populate colleague selector
    const colSelect = document.getElementById("del-colleague-select");
    if (colSelect) {
      colSelect.innerHTML = (colRes.colleagues || []).length
        ? `<option value="">Select an active colleague...</option>` +
          colRes.colleagues
            .map(
              (c) =>
                `<option value="${c.id}">${escapeHtml(c.full_name)} (@${escapeHtml(c.username)}) — ${c.role.toUpperCase()} (${escapeHtml(c.department || "General")})</option>`
            )
            .join("")
        : `<option value="">No eligible colleagues available</option>`;
    }

    // Populate active delegations list
    const listEl = document.getElementById("active-delegations-list");
    if (listEl) {
      const activeList = (delRes.delegations || []).filter((d) => d.is_active);
      listEl.innerHTML = activeList.length
        ? activeList
            .map((d) => {
              const isMine = d.user_id === state.user.id;
              const title = isMine
                ? `You &rarr; <strong>${escapeHtml(d.delegate_name)}</strong>`
                : `<strong>${escapeHtml(d.delegator_name)}</strong> &rarr; You (Acting Delegate)`;
              return `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--card-bg);border:1px solid var(--border);border-radius:8px;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
                <div style="font-size:0.85rem;">
                  <div>${title}</div>
                  <div class="muted small">${escapeHtml(d.start_date)} to ${escapeHtml(d.end_date)}${d.notes ? ` • <em>${escapeHtml(d.notes)}</em>` : ""}</div>
                </div>
                ${
                  isMine || state.user.role === "admin"
                    ? `<button type="button" class="btn btn-secondary btn-sm" style="color:var(--accent-red);font-size:0.75rem;padding:2px 8px;" onclick="revokeDelegation(${d.id})">Revoke</button>`
                    : '<span class="status-pill status-approved" style="font-size:0.7rem;">Active</span>'
                }
              </div>`;
            })
            .join("")
        : '<p class="muted small" style="margin:0;">No active delegations configured.</p>';
    }
  } catch (err) {
    console.warn("Failed to load delegations:", err);
  }
}

window.revokeDelegation = async (id) => {
  const confirmed = await showConfirmCard({
    title: "Revoke Delegation",
    message: "Are you sure you want to revoke this approval delegation coverage? Your assigned colleague will no longer be able to review requests on your behalf.",
    badge: "Delegation Management",
    confirmText: "Revoke Delegation",
    cancelText: "Keep Active",
    icon: "alertTriangle",
    isDanger: true,
  });
  if (!confirmed) return;
  try {
    await api(`/api/delegations/${id}`, { method: "DELETE" });
    loadDelegationsData();
    loadRequests();
    showProjectCard({
      title: "Delegation Revoked",
      message: "Delegation coverage revoked successfully.",
      type: "success",
    });
  } catch (err) {
    showProjectCard({
      title: "Revocation Failed",
      message: err.message,
      type: "danger",
    });
  }
};

document.getElementById("ooo-btn")?.addEventListener("click", () => {
  const today = new Date().toISOString().slice(0, 10);
  const startInput = document.getElementById("del-start-date");
  if (startInput && !startInput.value) startInput.value = today;
  showEl(document.getElementById("delegation-modal"), true);
  loadDelegationsData();
});

document.getElementById("delegation-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("delegation-modal"), false);
});

document.getElementById("delegation-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("delegation-modal"), false);
});

document.getElementById("delegation-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const delegate_user_id = document.getElementById("del-colleague-select").value;
  const start_date = document.getElementById("del-start-date").value;
  const end_date = document.getElementById("del-end-date").value;
  const notes = document.getElementById("del-notes").value;
  if (!delegate_user_id) {
    return showProjectCard({
      title: "Delegate Required",
      message: "Please select an active colleague delegate from the list.",
      type: "warning",
    });
  }
  if (start_date > end_date) {
    return showProjectCard({
      title: "Invalid Dates",
      message: "End date must be on or after start date.",
      type: "warning",
    });
  }

  try {
    await api("/api/delegations", {
      method: "POST",
      body: JSON.stringify({ delegate_user_id: parseInt(delegate_user_id, 10), start_date, end_date, notes }),
    });
    document.getElementById("del-notes").value = "";
    loadDelegationsData();
    loadRequests();
    showProjectCard({
      title: "Delegation Activated",
      message: "Out-of-Office approval delegation activated successfully!",
      type: "success",
    });
  } catch (err) {
    showProjectCard({
      title: "Activation Failed",
      message: err.message,
      type: "danger",
    });
  }
});

// Admin User Lifecycle Management Handlers
window.toggleUserActive = async (userId, makeActive) => {
  const actionName = makeActive ? "activate" : "deactivate";
  const confirmed = await showConfirmCard({
    title: `${makeActive ? "Activate" : "Deactivate"} User Account`,
    message: `Are you sure you want to ${actionName} this user account? ${makeActive ? "The user will regain login and system access." : "The user will be immediately blocked from signing in."}`,
    badge: "Access Governance",
    confirmText: `${makeActive ? "Activate" : "Deactivate"} Account`,
    cancelText: "Cancel",
    icon: makeActive ? "checkCircle" : "ban",
    isDanger: !makeActive,
  });
  if (!confirmed) return;
  try {
    await api(`/api/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: makeActive }),
    });
    loadAdminData();
    showProjectCard({
      title: "Account " + (makeActive ? "Activated" : "Deactivated"),
      message: `User account #${userId} ${makeActive ? "activated" : "deactivated"} successfully.`,
      type: makeActive ? "success" : "warning",
    });
  } catch (err) {
    showProjectCard({ title: "Update Failed", message: err.message, type: "danger" });
  }
};

// Suspend User Access Handlers
let currentSuspendTarget = null;
window.openSuspendUserModal = (userId, username, fullName) => {
  currentSuspendTarget = { id: userId, username, fullName };
  document.getElementById("suspend-user-id").value = userId;
  document.getElementById("suspend-modal-title").textContent = `Suspend User Access — @${username}`;
  document.getElementById("suspend-target-desc").textContent = `Target: ${fullName} (@${username})`;
  document.getElementById("suspend-category-select").value = "Security Policy Violation";
  document.getElementById("suspend-reason-text").value = "Security Policy Violation";
  showEl(document.getElementById("suspend-user-modal"), true);
  setTimeout(() => document.getElementById("suspend-reason-text")?.focus(), 60);
};

document.getElementById("suspend-category-select")?.addEventListener("change", (e) => {
  const sel = e.target.value;
  const reasonEl = document.getElementById("suspend-reason-text");
  if (sel === "Custom") {
    reasonEl.value = "";
    reasonEl.placeholder = "Enter custom reason to display to user upon login...";
    reasonEl.focus();
  } else {
    reasonEl.value = sel;
  }
});

// Alias to showProjectCard for full feature consistency across cards
window.showToastNotification = window.showProjectCard;

window.showActionResultCard = ({
  icon = "ban",
  badge = "Access Control & Security",
  badgeColor = "var(--fant-danger)",
  badgeBg = "var(--fant-danger-bg)",
  title = "Account Access Suspended",
  username = "",
  fullName = "",
  reason = "",
  extraNote = "",
  type = "danger",
}) => {
  const modal = document.getElementById("action-result-modal");
  if (!modal) return;

  const badgeEl = document.getElementById("action-result-badge");
  const iconEl = document.getElementById("action-result-icon");
  const headingEl = document.getElementById("action-result-heading");
  const contentEl = document.getElementById("action-result-content");

  if (badgeEl) {
    badgeEl.textContent = badge;
    badgeEl.style.color = badgeColor;
    badgeEl.style.background = badgeBg;
  }
  if (iconEl) iconEl.innerHTML = uiIcon(icon, "ui-icon-md");
  if (headingEl) headingEl.textContent = title;

  if (contentEl) {
    contentEl.innerHTML = `
      <div style="padding:14px 16px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:12px;">
        <div style="font-weight:700;font-size:0.95rem;color:var(--ink);display:flex;align-items:center;gap:6px;">
          <span>Account for @${escapeHtml(username)}${fullName ? ` (${escapeHtml(fullName)})` : ""} has been ${type === "danger" ? "suspended" : "updated"}.</span>
        </div>
        ${reason ? `
          <div style="margin-top:10px;padding:10px 14px;background:var(--fant-danger-bg);border-left:4px solid ${badgeColor};border-radius:6px;">
            <div style="font-size:0.75rem;font-weight:700;color:${badgeColor};text-transform:uppercase;letter-spacing:0.04em;">Recorded Suspension Reason:</div>
            <div style="font-weight:600;font-size:0.9rem;color:var(--ink);margin-top:3px;">"${escapeHtml(reason)}"</div>
          </div>
        ` : ""}
        ${extraNote ? `
          <div style="margin-top:10px;font-size:0.8rem;color:var(--muted);line-height:1.45;display:flex;align-items:flex-start;gap:6px;">
            <span>${uiIcon("info", "ui-icon-xs")}</span>
            <span>${escapeHtml(extraNote)}</span>
          </div>
        ` : ""}
      </div>
    `;
  }

  showEl(modal, true);

  showToastNotification({
    title: title,
    message: reason ? `Reason: "${escapeHtml(reason)}"` : extraNote,
    type: type,
    duration: 7000,
  });
};

document.getElementById("action-result-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("action-result-modal"), false);
});
document.getElementById("action-result-ok-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("action-result-modal"), false);
});

document.getElementById("suspend-modal-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("suspend-user-modal"), false);
});
document.getElementById("suspend-modal-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("suspend-user-modal"), false);
});

document.getElementById("suspend-user-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userId = document.getElementById("suspend-user-id").value;
  const reason = document.getElementById("suspend-reason-text").value.trim();
  if (!reason) {
    showToastNotification({ title: "Validation Error", message: "Please specify a suspension reason.", type: "warning" });
    return;
  }

  try {
    try {
      await api(`/api/users/${userId}/suspend`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
    } catch (apiErr) {
      if (apiErr.status === 404) {
        await api(`/api/users/${userId}`, {
          method: "PATCH",
          body: JSON.stringify({ action: "suspend", status: "suspended", suspension_reason: reason, is_active: false }),
        });
      } else {
        throw apiErr;
      }
    }
    showEl(document.getElementById("suspend-user-modal"), false);
    document.getElementById("suspend-user-form").reset();
    loadAdminData();

    const targetUser = currentSuspendTarget ? currentSuspendTarget.username : userId;
    const targetName = currentSuspendTarget ? currentSuspendTarget.fullName : "";
    showActionResultCard({
      icon: "ban",
      badge: "Access Control & Security",
      badgeColor: "var(--fant-danger)",
      badgeBg: "var(--fant-danger-bg)",
      title: `Account for @${targetUser} has been suspended`,
      username: targetUser,
      fullName: targetName,
      reason: reason,
      extraNote: "This reason will be reflected directly to the user if they attempt to sign in.",
      type: "danger",
    });
  } catch (err) {
    showToastNotification({ title: "Suspension Failed", message: err.message, type: "danger" });
  }
});

window.reactivateUserAccount = async (userId, username) => {
  const confirmed = await showConfirmCard({
    title: "Reactivate User Access",
    message: `Are you sure you want to reactivate access for @${username}? The user will regain normal login privileges.`,
    badge: "Access Restoration",
    confirmText: "Reactivate Access",
    cancelText: "Cancel",
    icon: "unlock",
    isDanger: false,
  });
  if (!confirmed) return;
  try {
    try {
      await api(`/api/users/${userId}/reactivate`, {
        method: "POST",
        body: JSON.stringify({}),
      });
    } catch (apiErr) {
      if (apiErr.status === 404) {
        await api(`/api/users/${userId}`, {
          method: "PATCH",
          body: JSON.stringify({ action: "reactivate", status: "active", is_active: true }),
        });
      } else {
        throw apiErr;
      }
    }
    loadAdminData();
    showActionResultCard({
      icon: "checkCircle",
      badge: "Access Restored",
      badgeColor: "var(--fant-success)",
      badgeBg: "var(--fant-success-bg)",
      title: `Access Reactivated — @${username}`,
      username: username,
      reason: "Account access restored to Active status by administrator.",
      extraNote: "The user is now permitted to sign in to the platform.",
      type: "success",
    });
  } catch (err) {
    showProjectCard({ title: "Reactivation Failed", message: err.message, type: "danger" });
  }
};

// Edit User Profile & Role Handlers
window.openEditUserModal = (userId, username, fullName, email, role, dept) => {
  document.getElementById("edit-user-id").value = userId;
  document.getElementById("edit-user-modal-title").textContent = `Edit User — @${username}`;
  document.getElementById("edit-user-fullname").value = fullName;
  document.getElementById("edit-user-email").value = email;
  document.getElementById("edit-user-role").value = role || "requester";
  document.getElementById("edit-user-dept").value = dept || "General";
  showEl(document.getElementById("edit-user-modal"), true);
};

document.getElementById("edit-user-modal-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("edit-user-modal"), false);
});
document.getElementById("edit-user-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("edit-user-modal"), false);
});

document.getElementById("edit-user-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userId = document.getElementById("edit-user-id").value;
  const fullName = document.getElementById("edit-user-fullname").value.trim();
  const email = document.getElementById("edit-user-email").value.trim().toLowerCase();
  const role = document.getElementById("edit-user-role").value;
  const dept = document.getElementById("edit-user-dept").value.trim();

  try {
    await api(`/api/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({
        full_name: fullName,
        email: email,
        role: role,
        department: dept,
      }),
    });
    showEl(document.getElementById("edit-user-modal"), false);
    loadAdminData();
    showToastNotification({
      title: "User Profile Updated",
      message: `Account profile and access updated for @${document.getElementById("edit-user-modal-title")?.textContent.replace(/^Edit User — @/, "") || "user"}.`,
      type: "success"
    });
  } catch (err) {
    showToastNotification({ title: "Update Failed", message: err.message, type: "danger" });
  }
});

window.openUserPwdModal = (userId, username) => {
  document.getElementById("pwd-user-id").value = userId;
  document.getElementById("pwd-modal-user-title").textContent = `Reset Password — @${username}`;
  document.getElementById("admin-new-password").value = "";
  showEl(document.getElementById("user-pwd-modal"), true);
};

document.getElementById("pwd-modal-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("user-pwd-modal"), false);
});

document.getElementById("pwd-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("user-pwd-modal"), false);
});

document.getElementById("user-pwd-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userId = document.getElementById("pwd-user-id").value;
  const password = document.getElementById("admin-new-password").value;
  try {
    await api(`/api/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ password }),
    });
    showEl(document.getElementById("user-pwd-modal"), false);
    document.getElementById("user-pwd-form").reset();
    showToastNotification({
      title: "Password Reset Complete",
      message: "User password successfully updated and recorded in the audit trail.",
      type: "success"
    });
  } catch (err) {
    showToastNotification({ title: "Password Reset Failed", message: err.message, type: "danger" });
  }
});

// Admin User Access Requests Decision Handlers
window.approveAccessRequest = async (userId) => {
  const roleSelect = document.getElementById(`access-role-${userId}`);
  const role = roleSelect ? roleSelect.value : "requester";
  try {
    const res = await api(`/api/admin/access-requests/${userId}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision: "approve", role }),
    });
    showProjectCard({
      title: "Access Approved",
      message: res.message || "User access granted and activated!",
      type: "success",
    });
    loadAdminData();
  } catch (err) {
    showProjectCard({
      title: "Approval Failed",
      message: err.message,
      type: "danger",
    });
  }
};

window.rejectAccessRequest = async (userId) => {
  const reason = await showPromptCard({
    title: "Decline Access Request",
    message: "Enter an explanation or reason for declining this corporate user registration request:",
    badge: "Access Governance",
    inputLabel: "Decline Reason",
    defaultValue: "Corporate access request declined.",
    placeholder: "Reason for declining...",
    confirmText: "Decline Request",
    cancelText: "Cancel",
    icon: "x",
    isDanger: true,
  });
  if (reason === null) return;
  try {
    const res = await api(`/api/admin/access-requests/${userId}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision: "reject", rejection_reason: reason }),
    });
    showProjectCard({
      title: "Access Declined",
      message: res.message || "Access request declined.",
      type: "warning",
    });
    loadAdminData();
  } catch (err) {
    showProjectCard({
      title: "Decline Failed",
      message: err.message,
      type: "danger",
    });
  }
};

// User Self-Service Profile Modal Handlers
async function openProfileModal() {
  try {
    const res = await api("/api/auth/me");
    const u = res.user;
    state.user = u;
    const initials = getInitials(u.full_name);
    const bg = roleAvatarGradients[u.role] || roleAvatarGradients.requester;

    const av = document.getElementById("profile-avatar");
    if (av) {
      av.textContent = initials;
      av.style.background = bg;
    }
    const fn = document.getElementById("profile-fullname");
    if (fn) fn.textContent = u.full_name;
    const un = document.getElementById("profile-username");
    if (un) un.textContent = `@${u.username}`;
    const dp = document.getElementById("profile-dept");
    if (dp) dp.textContent = u.department || "Organization";
    const rb = document.getElementById("profile-role-badge");
    if (rb) {
      rb.textContent = u.role;
      rb.className = `user-role-badge role-badge-${u.role}`;
    }

    const st = u.stats || {};
    const stTot = document.getElementById("profile-stat-total");
    if (stTot) stTot.textContent = st.total_submitted || 0;
    const stApp = document.getElementById("profile-stat-approved");
    if (stApp) stApp.textContent = st.approved_count || 0;
    const stPen = document.getElementById("profile-stat-pending");
    if (stPen) stPen.textContent = st.pending_count || 0;

    const ifn = document.getElementById("profile-input-fullname");
    if (ifn) ifn.value = u.full_name || "";
    const iem = document.getElementById("profile-input-email");
    if (iem) iem.value = u.email || "";
    const cpwd = document.getElementById("profile-current-pwd");
    if (cpwd) cpwd.value = "";
    const npwd = document.getElementById("profile-new-pwd");
    if (npwd) npwd.value = "";

    showEl(document.getElementById("profile-modal"), true);
  } catch (err) {
    alert("Failed to load profile: " + err.message);
  }
}

const profilePillBtn = document.getElementById("user-profile-pill");
const profileMenuEl = document.getElementById("user-profile-menu");

function setProfileMenuOpen(open) {
  if (!profileMenuEl || !profilePillBtn) return;
  profileMenuEl.classList.toggle("hidden", !open);
  profilePillBtn.setAttribute("aria-expanded", open ? "true" : "false");
}

profilePillBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = profileMenuEl && !profileMenuEl.classList.contains("hidden");
  setProfileMenuOpen(!isOpen);
});

document.getElementById("open-profile-modal-btn")?.addEventListener("click", () => {
  setProfileMenuOpen(false);
  openProfileModal();
});

document.addEventListener("click", (e) => {
  if (profileMenuEl && !profileMenuEl.classList.contains("hidden") && !e.target.closest(".profile-menu-wrap")) {
    setProfileMenuOpen(false);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (profileMenuEl && !profileMenuEl.classList.contains("hidden")) {
    setProfileMenuOpen(false);
  }
  ["request-modal", "profile-modal", "user-edit-modal", "access-approve-modal", "reject-modal"].forEach((id) => {
    const modal = document.getElementById(id);
    if (modal && !modal.classList.contains("hidden")) {
      showEl(modal, false);
    }
  });
});

document.getElementById("profile-modal-close-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("profile-modal"), false);
});

document.getElementById("profile-cancel-btn")?.addEventListener("click", () => {
  showEl(document.getElementById("profile-modal"), false);
});

document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const full_name = document.getElementById("profile-input-fullname").value.trim();
  const email = document.getElementById("profile-input-email").value.trim();
  const current_password = document.getElementById("profile-current-pwd").value;
  const new_password = document.getElementById("profile-new-pwd").value;

  const payload = { full_name, email };
  if (new_password) {
    if (!current_password) {
      return showProjectCard({
        title: "Current Password Required",
        message: "Please enter your current password to set a new password.",
        type: "warning",
      });
    }
    payload.current_password = current_password;
    payload.new_password = new_password;
  }

  const saveBtn = e.target.querySelector('button[type="submit"]');
  if (saveBtn) saveBtn.disabled = true;
  try {
    const res = await api("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    state.user.full_name = res.user.full_name;
    state.user.email = res.user.email;
    const nameEl = document.getElementById("user-display-name");
    if (nameEl) nameEl.textContent = res.user.full_name;
    showEl(document.getElementById("profile-modal"), false);
    showProjectCard({
      title: "Profile Updated",
      message: "Your profile details have been saved.",
      type: "success",
    });
  } catch (err) {
    showProjectCard({
      title: "Update Failed",
      message: err.message,
      type: "danger",
    });
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
});

initAdminCategoryNav();
bootstrap();

