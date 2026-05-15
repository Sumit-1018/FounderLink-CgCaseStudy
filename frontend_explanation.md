# FounderLink — Complete Frontend Explanation

---

## 1. Technology Stack at a Glance

| Layer | Technology |
|---|---|
| UI Library | React 19 (JSX) |
| Build Tool | Vite 8 |
| Language | JavaScript (ESM) |
| State Management | Redux Toolkit + React-Redux |
| Routing | React Router DOM v7 |
| Styling | Vanilla CSS (custom design system) |
| Font | Google Fonts — Inter |
| HTTP | Native `fetch` API (no Axios) |
| Linting | ESLint 10 with react-hooks & react-refresh plugins |

---

## 2. Entry Point — `index.html`

The single HTML file Vite serves. It contains:
- `<div id="root">` — the mount point for the entire React app
- `<script type="module" src="/src/main.jsx">` — loads the ES module entry point
- A favicon link

Everything else is injected into `#root` by React.

---

## 3. Build Toolchain

### Vite (`vite.config.js`)
Vite is the dev server and bundler. Key config:
- **`@vitejs/plugin-react`** — enables JSX transform and Fast Refresh (HMR)
- **Dev server port**: `5173`
- **Proxy rule**: any request to `/api/*` is forwarded to `http://localhost:6003` (the Spring Boot API Gateway). This avoids CORS during development — the browser thinks it's talking to the same origin.

### ESLint (`eslint.config.js`)
Uses the modern flat config format:
- **`@eslint/js`** — base JS rules
- **`eslint-plugin-react-hooks`** — enforces Rules of Hooks (no hooks in conditions, etc.)
- **`eslint-plugin-react-refresh`** — warns if a component export won't hot-reload correctly
- **`globals.browser`** — makes browser globals like `window`, `document`, `fetch` recognized

### `package.json` Scripts
| Script | What it does |
|---|---|
| `npm run dev` | Starts Vite dev server with HMR |
| `npm run build` | Produces a production bundle in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint across all `.js`/`.jsx` files |

---

## 4. Application Entry — `src/main.jsx`

```jsx
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>
);
```

Three things happen here:
1. **`StrictMode`** — React development mode that double-invokes renders to catch side effects
2. **`<Provider store={store}>`** — Makes the Redux store available to every component via `useSelector` / `useDispatch`
3. **`App`** is the root component that sets up routing

---

## 5. Routing — `src/App.jsx`

Uses **React Router DOM v7** with `BrowserRouter` (HTML5 history API, no `#` in URLs).

### Route Structure

```
/login           → LoginPage       (public, redirects to / if logged in)
/register        → RegisterPage    (public, redirects to / if logged in)

/                → DashboardLayout (protected — requires login)
  index          → DashboardPage
  startups       → StartupsPage
  startups/:id   → StartupDetailPage
  investments    → InvestmentsPage
  team           → TeamPage
  messages       → MessagesPage
  notifications  → NotificationsPage
  profile        → ProfilePage

*                → Navigate to /   (catch-all redirect)
```

### Route Guards
- **`<ProtectedRoute>`** — wraps all dashboard routes. If the user is not logged in (`!token` in Redux), redirects to `/login`
- **`<RedirectIfLoggedIn>`** — wraps `/login` and `/register`. If already logged in, redirects to `/` so a logged-in user can't land on the auth pages again

### Nested Routes & `<Outlet>`
The dashboard routes are nested under `/`. `DashboardLayout` renders `<Outlet />` which Vite/React Router replaces with the active child route's page component.

---

## 6. State Management — `src/store/`

Uses **Redux Toolkit (RTK)**, which is the officially recommended way to write Redux. RTK eliminates boilerplate with `createSlice` and `createAsyncThunk`.

### Store Setup (`store/index.js`)

```js
configureStore({
  reducer: {
    auth, startups, investments, team, messages, notifications
  }
})
```

Six domain slices, each managing its own piece of state.

---

### 6.1 `authSlice.js`
**State shape:** `{ token, email, fullName, role, status, error }`

**Thunks (async actions):**
- `loginThunk` — POST `/api/auth/login`, saves response to Redux + `localStorage`
- `registerThunk` — POST `/api/auth/register`, same persistence

**Reducers:**
- `logout` — clears all auth state and removes `fl_auth` from `localStorage`
- `clearError` — resets the error field

**Persistence:** On app load, `loadAuth()` reads `fl_auth` from `localStorage` and uses it as the Redux initial state. This means a page refresh keeps the user logged in.

**Selectors:** `selectAuth`, `selectToken`, `selectEmail`, `selectFullName`, `selectRole`, `selectIsLoggedIn`

---

### 6.2 `startupSlice.js`
**State shape:** `{ list: [], selected: null, status, error }`

**Thunks:**
- `fetchStartups` — GET all startups
- `fetchStartupById(id)` — GET one startup → stored in `selected`
- `fetchStartupsByFounder(email)` — GET startups owned by a founder
- `createStartup(body)` — POST → prepends new startup to `list`
- `updateStartup({ id, body })` — PUT → replaces in-place in `list` and `selected`
- `deleteStartup(id)` — DELETE → filters out from `list`

**Selectors:** `selectStartups`, `selectSelectedStartup`, `selectStartupStatus`, `selectStartupError`

---

### 6.3 `investmentSlice.js`
**State shape:** `{ list: [], status, error }`

**Thunks:**
- `fetchInvestments` — admin view, all investments
- `fetchInvestmentsByEmail(email)` — investor's own investments
- `fetchInvestmentsByFounder(email)` — investments targeting a founder's startups
- `createInvestment(body)` — POST → prepends to list
- `approveInvestment(id)` / `rejectInvestment(id)` — PUT → updates the matching record in-place using a shared `updateOne` helper
- `deleteInvestment(id)` — DELETE → filters out

**Selectors:** `selectInvestments`, `selectInvestmentStatus`, `selectInvestmentError`

---

### 6.4 `teamSlice.js`
**State shape:** `{ members: [], invitations: [], status, error }`

**Thunks:**
- `fetchTeam` — all team members
- `fetchTeamByStartup(name)` — members of a specific startup
- `fetchInvitations(email)` — pending invitations for a co-founder
- `inviteMember(body)` — POST → prepends to invitations
- `joinStartup(body)` — POST → prepends to members
- `deleteMember(id)` — DELETE → filters out of members

**Selectors:** `selectMembers`, `selectInvitations`, `selectTeamStatus`, `selectTeamError`

---

### 6.5 `messageSlice.js`
**State shape:** `{ sent: [], received: [], conversation: [], status, activeReceiver, error }`

**Thunks:**
- `fetchSentMessages(email)` — fills `sent`
- `fetchReceivedMessages(email)` — fills `received`
- `fetchConversationOut({ me, other })` — one direction of a chat thread
- `fetchConversationIn({ me, other })` — other direction
- `sendMessage(body)` — POST → appends new message to `conversation`

Both `fetchConversationOut` and `fetchConversationIn` **merge** results into `conversation` by deduplicating on `id`, then sorting by `id` ascending — giving a unified chronological thread.

**Reducers:**
- `setActiveReceiver(email)` — sets who the user is chatting with, and clears `conversation` so there's no stale data from a previous chat

**Selectors:** `selectConversation`, `selectActiveReceiver`, `selectMessageStatus`

**Factory Selector:** `selectContacts(email)` — derives a unique list of contact emails from the union of `sent` and `received` arrays.

---

### 6.6 `notificationSlice.js`
**State shape:** `{ items: [], status, error }`

**Thunks:**
- `fetchNotifications(email)` — GET all notifications for the user
- `markAsRead(id)` — PUT → updates the item in-place
- `deleteNotification(id)` — DELETE → filters out

**Selectors:** `selectNotifications`, `selectUnreadCount` (derived: filters `items` where `!n.read`), `selectNotifStatus`

---

## 7. API Layer — `src/api/apiClient.js`

A lightweight, hand-rolled API client using the native browser **`fetch` API**.

### How it works

1. **`getToken()`** — reads `fl_auth` from `localStorage`, extracts the JWT token
2. **`authHeaders()`** — builds the request headers, automatically attaching `Authorization: Bearer <token>` if logged in
3. **`request(method, path, body)`** — core function that:
   - Calls `fetch('/api' + path, options)` (Vite proxy handles routing to `:6003`)
   - Throws an `Error` with the backend's error message on non-2xx responses
   - Handles empty responses (e.g., 204 No Content) gracefully by returning `null`

### API Methods Exposed (`api` object)

| Domain | Methods |
|---|---|
| Auth | `register`, `login` |
| Users | `createProfile`, `getProfileByEmail`, `updateProfile` |
| Startups | `getAllStartups`, `getStartupById`, `getStartupsByFounder`, `createStartup`, `updateStartup`, `deleteStartup` |
| Investments | `getAllInvestments`, `getInvestmentsByEmail`, `getInvestmentsByFounder`, `createInvestment`, `approveInvestment`, `rejectInvestment`, `deleteInvestment` |
| Team | `getAllMembers`, `getMembersByStartup`, `inviteMember`, `joinStartup`, `getInvitationsByEmail`, `deleteMember` |
| Messages | `sendMessage`, `getConversation`, `getMessagesBySender`, `getMessagesByReceiver` |
| Notifications | `getNotificationsByEmail`, `getUnreadByEmail`, `markAsRead`, `deleteNotification` |

---

## 8. Custom Hooks — `src/hooks/`

### `useAuth.js`
A convenience hook. Reads `selectAuth` and `selectIsLoggedIn` from Redux and returns them in one flat object: `{ token, email, fullName, role, status, error, isLoggedIn }`. Components call `useAuth()` instead of calling `useSelector` twice.

### `useRole.js`
Reads `selectRole` from Redux and returns role-based boolean flags:
```js
{ role, isFounder, isInvestor, isCofunder, isAdmin }
```
These are used throughout the app to conditionally render UI elements (e.g., only Founders see the "New Startup" button).

---

## 9. Layouts — `src/layouts/`

### `AuthLayout.jsx`
A simple wrapper that centers its children vertically and horizontally on the screen. Used by `LoginPage` and `RegisterPage`.

### `DashboardLayout.jsx`
The shell for all authenticated pages. Renders:
```
┌──────────────────────────────────────┐
│  <Sidebar />  │  <Navbar />          │
│               │  <Outlet />          │
│  (fixed)      │  (scrollable page)   │
└──────────────────────────────────────┘
```
- `<Sidebar>` is position-fixed on the left
- `<Navbar>` is position-fixed at the top right
- `<Outlet>` renders the active child route inside `.page-container`

---

## 10. Common Components — `src/components/common/`

### `ProtectedRoute.jsx`
Route guard component. Uses `useAuth()` to check `isLoggedIn`. If false, renders `<Navigate to="/login" replace />`. If true, renders `children`. This component wraps the entire dashboard layout in `App.jsx`.

### `Navbar.jsx`
Fixed top bar. Shows:
- Current page title (derived by matching `useLocation().pathname` against a `PAGE_TITLES` map)
- The user's role label as a badge
- An unread notification count badge (`selectUnreadCount` from Redux)
- An avatar showing the user's initials (derived by splitting `fullName` on spaces)
- Uses `useEffect` to update `document.title` dynamically per page

### `Sidebar.jsx`
Fixed left navigation panel. Contains:
- Logo (🔗 FounderLink)
- Navigation links defined in a `NAV` config array — each entry has `{ to, icon, label, roles }`
- **Role-based filtering**: links are shown only if `roles` is `null` (everyone) or the user's role is in the `roles` array. For example, `Investments` is hidden from Co-founders.
- Uses `<NavLink>` from React Router which automatically adds an `active` class to the current route
- A Logout button that dispatches `logout()` action and navigates to `/login`

### `Badge.jsx`
Reusable status/label badge. Accepts `label` and optional `variant`. Has a built-in `VARIANTS` map that automatically maps domain values like `PENDING`, `APPROVED`, `ROLE_FOUNDER`, etc. to CSS classes like `badge-warning`, `badge-success`, etc.

### `LoadingSpinner.jsx`
Renders a CSS-animated spinning ring (`.spinner` inside `.spinner-wrap`). Used while async data is loading.

### `ErrorMessage.jsx`
Renders a styled error box with a ⚠️ icon if `message` is non-null. Returns `null` if there's no error, so it's safe to always include.

---

## 11. Pages — `src/pages/`

### `LoginPage.jsx`
- Controlled form with `email` and `password` fields using `useState`
- On submit: dispatches `loginThunk`, then navigates to `/` if fulfilled
- Shows `<ErrorMessage>` for Redux auth error
- `<Link to="/register">` to switch to registration

### `RegisterPage.jsx`
- Controlled form with `fullName`, `email`, `password`, and a role `<select>` dropdown
- Role options: Founder, Investor, Co-founder (Admin is not self-registrable)
- On submit: dispatches `registerThunk`, navigates to `/` on success

### `DashboardPage.jsx`
The home screen after login. Role-aware:
- **Founder**: fetches their own startups + investments directed at them + team members
- **Investor**: fetches all startups + their own investments
- **Co-founder**: fetches all startups + all team members
- **Admin**: fetches all startups + all investments

Renders:
- **Stats grid** — tiles showing counts (startups, investments, pending, approved, team members, unread notifications), shown conditionally per role
- **Quick Actions** — role-specific buttons linking to relevant pages
- **Recent Notifications** — first 5 notifications shown inline

### `StartupsPage.jsx`
- Fetches all startups on mount
- **Search bar** — client-side filter on `startupName` or `industry`
- **Card grid** — each card shows name, funding stage (`<Badge>`), industry, description (clamped to 2 lines with `-webkit-line-clamp`), location, and funding goal
- **Founders** see a "+ New Startup" button that opens a **modal form**
- Modal form fields: Startup Name, Industry, Funding Stage (`<select>`), Description (`<textarea>`), Funding Goal, Location
- **Founders and Admins** see a "Delete" button on cards they own

### `StartupDetailPage.jsx`
- Reads `id` from URL params (`useParams()`)
- Dispatches `fetchStartupById(id)` and `fetchTeamByStartup(startupName)`
- Shows: full startup info card + team members grid
- "← Back" button uses `navigate(-1)` to go back in history

### `InvestmentsPage.jsx`
- Fetches investments based on role (founder sees received offers, investor sees sent offers, admin sees all)
- Renders a **`<table>`** with columns: Startup, Investor/Founder email, Amount, Status badge, Actions
- **Investors** see a "+ New Offer" button → modal form to select a startup from a dropdown and enter an amount
- When a startup is selected from the dropdown, the `founderEmail` is auto-populated
- **Founders** see Approve / Reject buttons on PENDING investments
- Always re-fetches from backend after approve/reject to get the true state

### `TeamPage.jsx`
- **Co-founders**: see their pending invitations (cards with "Accept & Join" button)
- **Founders**: see "+ Invite Member" button → modal to enter startup name, member email, and role
- All roles see the **team members grid** — each card shows avatar (first letter of name), name, email, role badge, startup name
- **Founders** see a "Remove" button on each member card

### `MessagesPage.jsx`
A two-panel chat UI:
- **Left panel**: list of contacts (derived from `selectContacts`) + a "New Chat" input at the bottom for starting a conversation with any email
- **Right panel**: chronological message bubbles (`.bubble-sent` vs `.bubble-received`), a message input bar with a Send button
- Loads the full bidirectional conversation (both directions fetched separately and merged in Redux) whenever the active contact changes
- Supports new conversations: type an email in the "New Chat" input, which clears the active contact, then the first message sent sets them as the active contact

### `NotificationsPage.jsx`
- Splits notifications into `unread` and `read` arrays
- Renders unread first (with a green left border and a dot indicator), then read (with a divider label)
- Each item shows: title, notification type badge, message, and action buttons (Mark read, Delete)
- "Mark all as read" button dispatches `markAsRead` for every unread item

### `ProfilePage.jsx`
- Directly calls `api.getProfileByEmail(email)` (not via Redux) on mount — a deliberate choice since profile data doesn't need to be globally shared
- **View mode**: shows avatar (initials), name, email, role badge, and profile fields in a grid
- **Edit mode**: 2-column form grid (Full Name, Email disabled, Phone, City, Skills, LinkedIn, Bio textarea)
- On save: calls `api.updateProfile` if profile exists, else `api.createProfile`
- Shows a green success banner on successful save

---

## 12. CSS Design System — `src/index.css`

The entire UI is styled using a single global CSS file — no CSS modules, no Tailwind.

### Google Font
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
```
Inter is used as the body font for a clean, modern look.

### CSS Custom Properties (`:root`)
A palette of semantic design tokens:

| Token | Purpose |
|---|---|
| `--dark-teal` (#114B5F) | Primary brand color, text, sidebar |
| `--sea-green` (#1A936F) | Accent, buttons, active states |
| `--celadon` (#88D498) | Light accent |
| `--tea-green` (#C6DABF) | Borders, hover backgrounds |
| `--vanilla` (#F3E9D2) | Background base, sidebar text |
| `--bg-page` | Page background |
| `--bg-card` | Card/modal background (white) |
| `--bg-sidebar` | Sidebar background (dark teal) |
| `--sidebar-w` (220px) | Sidebar width |
| `--navbar-h` (60px) | Navbar height |
| `--radius-sm/md/lg` | Border radius scale |
| `--shadow-sm/md` | Box shadow scale |

### Layout System
- `.dashboard-layout` — `display: flex` to put sidebar and content side by side
- `.main-content` — `margin-left: var(--sidebar-w)` and `padding-top: var(--navbar-h)` to clear the fixed sidebar and navbar
- `.page-container` — `padding: 1.75rem 2rem`, `max-width: 1100px`
- `.card-grid` — `display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr))` — responsive card layout
- `.stats-grid` — same pattern but with `minmax(170px, 1fr)` for narrower stat tiles
- `.messages-layout` — `grid-template-columns: 260px 1fr` for contacts + chat panels
- `.table-wrapper` — `overflow-x: auto` for scrollable tables on small screens

### Component Styles
Every piece of UI has a corresponding CSS class:
- **Buttons**: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-success`, `.btn-danger`, `.btn-warning`, `.btn-sm`
- **Forms**: `.form-group`, `.form-label`, `.form-input`, `.form-error`
- **Badges**: `.badge`, `.badge-accent`, `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-info`, `.badge-muted`
- **Modals**: `.modal-overlay`, `.modal`, `.modal-header`, `.modal-close`
- **Sidebar**: `.sidebar`, `.sidebar-logo`, `.sidebar-nav`, `.sidebar-link`, `.sidebar-link.active`, `.sidebar-footer`, `.sidebar-logout`
- **Navbar**: `.navbar`, `.navbar-title`, `.navbar-right`, `.navbar-user`, `.navbar-avatar`, `.navbar-name`
- **Notifications**: `.notification-item`, `.notification-item.unread`, `.notification-dot`
- **Messages**: `.conversations-panel`, `.conversation-item`, `.chat-panel`, `.chat-messages`, `.chat-input-bar`, `.bubble`, `.bubble-sent`, `.bubble-received`, `.bubble-meta`
- **Feedback**: `.spinner-wrap`, `.spinner`, `.error-box`, `.empty-state`, `.empty-state-icon`

### Utility Classes
A small set of utility helpers: `.w-full`, `.text-muted`, `.text-sm`, `.divider`, `.flex`, `.items-center`, `.justify-between`, `.gap-1`, `.gap-2`, `.mt-1`, `.mt-2`

### Animations
```css
@keyframes spin    { to { transform: rotate(360deg); } }
@keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
@keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
```
- `.fade-in` — applied to `.page-container` for route transitions
- `.slide-up` — applied to each page's root div for an upward entrance animation
- `.spinner` — the loading indicator animation

---

## 13. Complete File Map

```
frontend/
├── index.html                  # HTML shell
├── package.json                # Dependencies & scripts
├── vite.config.js              # Build tool + dev proxy
├── eslint.config.js            # Linting rules
└── src/
    ├── main.jsx                # App entry — Redux Provider + React root
    ├── App.jsx                 # Router + route definitions
    ├── index.css               # Global design system CSS
    ├── App.css                 # (minor app-level styles)
    ├── api/
    │   └── apiClient.js        # Fetch-based HTTP client, all API calls
    ├── store/
    │   ├── index.js            # configureStore (6 reducers)
    │   ├── authSlice.js        # Auth state + localStorage persistence
    │   ├── startupSlice.js     # Startups CRUD state
    │   ├── investmentSlice.js  # Investments CRUD + approve/reject
    │   ├── teamSlice.js        # Team members + invitations
    │   ├── messageSlice.js     # Bidirectional messaging state
    │   └── notificationSlice.js# Notifications + read/unread
    ├── hooks/
    │   ├── useAuth.js          # Convenience hook: auth fields + isLoggedIn
    │   └── useRole.js          # Role booleans: isFounder, isInvestor, etc.
    ├── layouts/
    │   ├── AuthLayout.jsx      # Centered card layout for login/register
    │   └── DashboardLayout.jsx # Sidebar + Navbar + Outlet shell
    ├── components/common/
    │   ├── ProtectedRoute.jsx  # Redirects to /login if not authenticated
    │   ├── Navbar.jsx          # Top bar: page title, role, avatar, unread count
    │   ├── Sidebar.jsx         # Nav links (role-filtered) + logout
    │   ├── Badge.jsx           # Status/label badge with auto-variant mapping
    │   ├── LoadingSpinner.jsx  # CSS spinning ring
    │   └── ErrorMessage.jsx    # Styled error banner
    └── pages/
        ├── LoginPage.jsx       # Login form
        ├── RegisterPage.jsx    # Registration form with role picker
        ├── DashboardPage.jsx   # Stats + quick actions + recent notifications
        ├── StartupsPage.jsx    # Startup list, search, create modal
        ├── StartupDetailPage.jsx # Single startup detail + team
        ├── InvestmentsPage.jsx # Investment table, create/approve/reject
        ├── TeamPage.jsx        # Team members grid + invite modal
        ├── MessagesPage.jsx    # Two-panel real-time-style chat UI
        ├── NotificationsPage.jsx # Read/unread notification management
        └── ProfilePage.jsx     # View & edit user profile
```

---

## 14. Key Design Patterns

| Pattern | Where Used |
|---|---|
| **Role-Based UI** | `Sidebar`, `DashboardPage`, `StartupsPage`, `InvestmentsPage`, `TeamPage` — use `useRole()` to conditionally render buttons and data |
| **Optimistic-ish Updates** | Redux state is updated immediately on `fulfilled`, but approve/reject always re-fetch from the backend |
| **Controlled Components** | All forms use `useState` + `onChange` → `setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))` |
| **Modal Pattern** | `showForm` boolean in local state toggles a `.modal-overlay` div; clicking the overlay background closes it |
| **Derived Selectors** | `selectUnreadCount`, `selectContacts` — computed from raw state without storing derived data |
| **Factory Selector** | `selectContacts(email)` returns a selector function that closes over `email` — used with `useSelector` |
| **Auth Persistence** | JWT + user info stored in `localStorage` under `fl_auth`; loaded back into Redux initial state on every page load |
| **Proxy-based API** | All API calls go to `/api/*` which Vite proxies to the backend; no hardcoded backend URLs in the frontend |
