# Interview Prep — Part 2: Frontend & SQL

---

## 1. React Hooks — What & Types

Hooks are **functions that let you use React state and lifecycle features inside function components** (no class components needed).

### Rules of Hooks
1. Only call hooks **at the top level** (not inside loops, conditions, or nested functions)
2. Only call hooks **inside React function components or custom hooks**

### Types of Hooks

#### `useState` — local component state
```jsx
// From FounderLink StartupsPage.jsx
const [search, setSearch]     = useState('');
const [showForm, setShowForm] = useState(false);
const [form, setForm]         = useState({
  startupName: '', industry: '', fundingStage: 'IDEA',
  description: '', founderEmail: '', fundingGoal: '', location: ''
});

// Usage
<input value={search} onChange={e => setSearch(e.target.value)} />
```

#### `useEffect` — side effects (API calls, subscriptions)
```jsx
// From FounderLink DashboardPage.jsx
useEffect(() => {
  if (!email) return;
  if (isFounder) {
    dispatch(fetchStartupsByFounder(email));
    dispatch(fetchInvestmentsByFounder(email));
  } else {
    dispatch(fetchStartups());
  }
  dispatch(fetchNotifications(email));
}, [email]); // runs when email changes

// Cleanup example
useEffect(() => {
  const timer = setInterval(() => console.log('tick'), 1000);
  return () => clearInterval(timer); // cleanup on unmount
}, []);
```

#### `useSelector` — read from Redux store
```jsx
// From FounderLink
const startups    = useSelector(selectStartups);
const unread      = useSelector(selectUnreadCount);
const investments = useSelector(selectInvestments);
```

#### `useDispatch` — dispatch Redux actions
```jsx
const dispatch = useDispatch();
dispatch(fetchStartups());
dispatch(logout());
```

#### `useNavigate` — programmatic navigation (React Router)
```jsx
const navigate = useNavigate();
navigate('/', { replace: true }); // go home, no back history
navigate(-1);                      // go back
navigate(`/startups/${id}`);       // go to detail page
```

#### `useLocation` — current URL info
```jsx
// From Navbar.jsx
const { pathname } = useLocation();
// pathname = "/startups" → maps to "Startups" title
```

#### `useParams` — URL path parameters
```jsx
// From StartupDetailPage.jsx
const { id } = useParams(); // extracts :id from /startups/:id
dispatch(fetchStartupById(id));
```

#### `useRef` — mutable ref, no re-render
```jsx
const inputRef = useRef(null);
// Focus input on mount
useEffect(() => { inputRef.current.focus(); }, []);
<input ref={inputRef} />
```

#### Custom Hooks — reuse stateful logic
```jsx
// From FounderLink: useAuth.js
export function useAuth() {
  const auth = useSelector(selectAuth);
  const isLoggedIn = useSelector(selectIsLoggedIn);
  return { ...auth, isLoggedIn };
}

// useRole.js
export function useRole() {
  const role = useSelector(selectRole);
  return {
    role,
    isFounder:  role === 'ROLE_FOUNDER',
    isInvestor: role === 'ROLE_INVESTOR',
    isCofunder: role === 'ROLE_COFUNDER',
    isAdmin:    role === 'ROLE_ADMIN',
  };
}

// Usage in any component
const { email, fullName, isLoggedIn } = useAuth();
const { isFounder, isInvestor }       = useRole();
```

---

## 2. React Props — Parent to Child

Props flow **one way: parent → child**. Children cannot modify props directly.

```jsx
// PARENT — StartupsPage.jsx
function StartupsPage() {
  const startups = useSelector(selectStartups);

  return (
    <div>
      {startups.map(s => (
        <StartupCard
          key={s.id}
          startup={s}           // passing object as prop
          onDelete={handleDelete} // passing function as prop
          isOwner={s.founderEmail === email}
        />
      ))}
    </div>
  );
}

// CHILD — StartupCard.jsx
function StartupCard({ startup, onDelete, isOwner }) {
  return (
    <div className="card">
      <h3>{startup.startupName}</h3>
      <Badge label={startup.fundingStage} />
      <p>{startup.description}</p>
      {isOwner && (
        <button onClick={() => onDelete(startup.id)}>Delete</button>
      )}
    </div>
  );
}
```

### Child to Parent — via callback props
```jsx
// Parent passes a function down
function Parent() {
  const [selected, setSelected] = useState(null);

  return <Child onSelect={(item) => setSelected(item)} />;
}

// Child calls it to "send data up"
function Child({ onSelect }) {
  return <button onClick={() => onSelect('startup-123')}>Select</button>;
}
```

---

## 3. HTML Form Validation

### Built-in HTML5 Validation (used in FounderLink)
```html
<form onSubmit={handleSubmit}>

  <!-- required — field must not be empty -->
  <input type="text" name="startupName" required />

  <!-- email type — validates email format automatically -->
  <input type="email" name="email" required />

  <!-- minlength / maxlength -->
  <input type="password" name="password" minlength="8" required />

  <!-- number type + min -->
  <input type="number" name="fundingGoal" min="1" required />

  <!-- pattern — regex -->
  <input type="tel" name="phone" pattern="[0-9]{10}" />

  <button type="submit">Submit</button>
</form>
```

### React Controlled Validation (used in FounderLink)
```jsx
// From StartupsPage.jsx
async function handleCreate(e) {
  e.preventDefault(); // Prevents default HTML submission
  setFormErr('');

  // Manual validation before calling API
  if (!form.startupName || !form.industry ||
      !form.description  || !form.fundingGoal) {
    setFormErr('Please fill all required fields.');
    return;
  }

  const result = await dispatch(createStartup({
    ...form, fundingGoal: parseFloat(form.fundingGoal)
  }));
  if (createStartup.fulfilled.match(result)) setShowForm(false);
  else setFormErr(result.payload);
}

// Error display
{formErr && <ErrorMessage message={formErr} />}
```

---

## 4. CSS Selectors & Types

### Types Used in FounderLink's `index.css`

#### Element Selector
```css
h1 { font-size: 1.6rem; font-weight: 700; }
button { font-family: inherit; cursor: pointer; }
input, textarea, select { font-family: inherit; }
```

#### Class Selector (most used)
```css
.card { background: var(--bg-card); border-radius: var(--radius-lg); }
.btn-primary { background: var(--sea-green); color: #fff; }
.badge { display: inline-flex; padding: 0.2rem 0.55rem; }
```

#### Compound Class (element + class)
```css
textarea.form-input { resize: vertical; min-height: 80px; }
select.form-input option { background: #fff; }
```

#### Descendant Selector
```css
/* Any .sidebar-icon inside .sidebar-link */
.sidebar-link .sidebar-icon { font-size: 1rem; }
```

#### Pseudo-class Selector
```css
.card:hover { box-shadow: var(--shadow-sm); border-color: var(--accent-light); }
.sidebar-link:hover { background: rgba(243,233,210,0.08); }
a:hover { text-decoration: underline; }
.btn-primary:hover { background: var(--accent-hover); }
```

#### State Class (active)
```css
.sidebar-link.active { background: var(--sea-green); color: #fff; }
.conversation-item.active { background: var(--tea-green); }
```

#### Universal + Pseudo-element
```css
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
::-webkit-scrollbar { width: 5px; }
::-webkit-scrollbar-thumb { background: var(--tea-green); }
```

#### CSS Custom Properties (Variables)
```css
:root {
  --sea-green: #1A936F;
  --sidebar-w: 220px;
  --radius-lg: 12px;
}
/* Usage */
.sidebar { width: var(--sidebar-w); background: var(--bg-sidebar); }
```

#### At-rules
```css
@import url('https://fonts.googleapis.com/css2?family=Inter...');
@keyframes slideUp {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}
```

---

## 5. What is Axios & Why Not Used in FounderLink

**Axios** is a popular HTTP client library for JavaScript.

```js
// Axios (NOT used in FounderLink)
import axios from 'axios';

// GET
const response = await axios.get('/api/startups', {
  headers: { Authorization: `Bearer ${token}` }
});
const data = response.data; // axios auto-parses JSON

// POST
await axios.post('/api/startups', body, {
  headers: { Authorization: `Bearer ${token}` }
});

// axios interceptors — add token to every request automatically
axios.interceptors.request.use(config => {
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

**FounderLink uses native `fetch` instead:**
```js
// apiClient.js — custom fetch wrapper
async function request(method, path, body = null) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: authHeaders(), // adds Bearer token automatically
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(await extractError(res));
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
```

**Axios advantages over fetch:**
- Auto JSON parsing
- Interceptors for global auth headers
- Better error messages (response body in error)
- Request cancellation built-in
- Older browser support

**Why FounderLink used fetch:** No extra dependency needed, keeps bundle small.

---

## 6. Why TypeScript?

FounderLink's frontend uses **plain JavaScript** (`.jsx`). TypeScript is mentioned as a potential improvement. Here's why teams choose TypeScript:

```ts
// Without TypeScript — no guarantee of shape
function createStartup(data) { ... }  // what is data? no idea

// With TypeScript — explicit contract
interface StartupRequest {
  startupName: string;
  industry:    string;
  fundingStage: 'IDEA' | 'MVP' | 'EARLY_TRACTION' | 'SCALING';
  description: string;
  founderEmail: string;
  fundingGoal:  number;
  location?:    string; // optional
}

function createStartup(data: StartupRequest): Promise<Startup> { ... }
// Now: wrong type = compile error, not runtime crash
```

**Key benefits:**
1. **Catch bugs at compile time** — wrong property name, wrong type = immediate red underline
2. **Autocomplete** — IDE knows exactly what fields an object has
3. **Refactoring safety** — rename a field, TypeScript finds all usages
4. **Self-documenting** — the type IS the documentation
5. **Better team collaboration** — clear contracts between components

---

## 7. Why Beans & Types of Beans

A **Spring Bean** is an object managed by the Spring IoC (Inversion of Control) container. Instead of you calling `new Service()`, Spring creates and manages the object lifecycle.

**Why beans?**
- **Dependency Injection** — Spring wires dependencies automatically
- **Singleton by default** — one shared instance saves memory
- **AOP support** — `@Cacheable`, `@Transactional` etc. work only on beans
- **Testability** — mock beans in tests easily

### Declaring Beans

```java
// Method 1: Stereotype annotations (most common in FounderLink)
@Service    // business logic
public class StartupService { ... }

@Repository // data access
public interface StartupRepository extends JpaRepository<...> { ... }

@Component  // generic bean
public class StartupEventPublisher { ... }

@RestController // web layer
public class StartupController { ... }

// Method 2: @Bean in @Configuration class
@Configuration
public class CacheConfig {
    @Bean
    public CacheManager cacheManager() {
        return new ConcurrentMapCacheManager(
            "startups", "startupById", "startupsByFounder"
        );
    }
}

@Configuration
public class RabbitMQConfig {
    @Bean
    public Queue startupQueue() {
        return new Queue("startup.created.queue", true); // durable
    }

    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
```

### Bean Scopes

| Scope | What it means |
|---|---|
| `singleton` | One instance for the entire app lifetime (default) |
| `prototype` | New instance each time it's requested |
| `request` | One instance per HTTP request (web apps) |
| `session` | One instance per HTTP session |

---

## 8. SQL — Self Join (Full Example)

```sql
-- Table: employees (id, name, designation, salary, manager_id)
-- manager_id references the same table (self-referential FK)

-- Q: Show each employee with their manager's name and designation
SELECT
    e.id              AS employee_id,
    e.name            AS employee_name,
    e.designation     AS employee_designation,
    e.salary,
    m.name            AS manager_name,
    m.designation     AS manager_designation
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id
ORDER BY e.id;

-- Q: Show employees who earn more than their manager
SELECT e.name AS employee, e.salary AS emp_salary,
       m.name AS manager,  m.salary AS mgr_salary
FROM employees e
JOIN employees m ON e.manager_id = m.id
WHERE e.salary > m.salary;

-- Q: Show employees without a manager (top-level)
SELECT id, name, designation
FROM employees
WHERE manager_id IS NULL;
```

---

## 9. FounderLink-Specific Quick Answers

### Q: Where is validation done in your project?
- **Backend (gateway):** JWT token validation in `JwtAuthenticationFilter` — returns 401 if missing/invalid
- **Backend (auth):** Email uniqueness check in `AuthService.register()` before saving
- **Backend (team):** Invitation email match check in `TeamMemberService.joinStartup()`
- **Backend (global):** `GlobalExceptionHandler` catches `RuntimeException` and returns 400
- **Frontend:** Manual validation in form submit handlers (`if (!form.startupName) setFormErr(...)`)
- **Frontend:** HTML5 `required`, `type="email"`, `type="number"` attributes on all form inputs

### Q: Where is caching done?
Every business service (User, Startup, Investment, Team) uses Spring Cache with `ConcurrentMapCacheManager`. Annotations: `@Cacheable`, `@CacheEvict`, `@CachePut`, `@Caching`.

### Q: What CSS selectors did you actually use?
From `index.css`: element, class, compound (element + class), pseudo-class (`:hover`, `:focus`), state class (`.active`), universal (`*`), pseudo-element (`::before`, `::-webkit-scrollbar`), and CSS custom properties (`:root` + `var()`).

### Q: What is the role of `@Disabled` in your tests?
`@Disabled` marks a test method or class to be **skipped** during the test run. Used when:
- A test is not yet ready / work-in-progress
- A test depends on infrastructure not available in CI
- A known bug is being fixed and the test would always fail

```java
@Test
@Disabled("Depends on RabbitMQ — skipping in unit test phase")
void publishEvent_ShouldSendToQueue() { ... }
```
