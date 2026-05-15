# FounderLink — Complete Project Runbook

> **Project Structure**
> ```
> FounderLink/
> ├── backend/      ← Spring Boot microservices (8 services + infra)
> ├── frontend/     ← React + Vite app (port 5173)
> ├── README.md
> └── founderlink_runbook.md   ← you are here
> ```

> **FundingStage valid values**: `PRE_SEED` · `SEED` · `SERIES_A` · `SERIES_B` · `SERIES_C` · `IPO`

---

## STEP 0 — Prerequisites

Ensure the following are installed:
- **Java 17** + **Maven** (or use `mvnw.cmd` bundled in each service)
- **Docker Desktop** (running)
- **Node.js 18+** + **npm** (for frontend)
- **Git**

---

## STEP 1 — Start Backend Infrastructure

Navigate to the `backend/` folder first:

```cmd
cd backend
```

### 1.1 Build All JAR Files

> **When to rebuild:** Only needed if you changed Java source files. If only frontend files changed, skip this step entirely — containers keep running.

**Option A — Command Prompt (cmd.exe):**
```cmd
for /d %d in (founderlink-*) do (cd %d && .\mvnw.cmd clean package -DskipTests && cd ..)
```

**Option B — PowerShell:**
```powershell
Get-ChildItem -Directory -Filter "founderlink-*" | ForEach-Object { Set-Location $_.FullName; .\mvnw.cmd clean package -DskipTests; Set-Location .. }
```

> Each service's JAR lands in `<service>/target/*.jar`. **Must run before every `docker-compose up --build` if Java source was changed.**

### 1.2 Start All Containers

```cmd
docker-compose up --build -d
```

```cmd
docker ps                                     # check all containers are Up
docker logs -f founderlink-auth-service       # tail logs for a specific service
docker-compose down                           # stop everything
```

---

## STEP 2 — Start Frontend

In a **new terminal**, navigate to the `frontend/` folder:

```cmd
cd frontend
npm install        # only needed first time
npm run dev
```

Frontend is now available at: **http://localhost:5173**

> The Vite dev server proxies all `/api/*` calls to `http://localhost:6003` (API Gateway) automatically — no CORS setup required.

---

## STEP 3 — Port Map

| Container / Service | Role | Port | URL |
|---------------------|------|------|-----|
| **React Frontend** | UI | **5173** | http://localhost:5173 |
| `founderlink-mysql` | MySQL DB | 3306 | — |
| `founderlink-rabbitmq` | Message Broker | 5672 / **15672** | http://localhost:15672 |
| `founderlink-zipkin` | Tracing | **9411** | http://localhost:9411 |
| `founderlink-sonarqube` | Code Quality | **9000** | http://localhost:9000 |
| `founderlink-loki` | Log Aggregation | 3100 | internal |
| `founderlink-grafana` | Dashboards | **3000** | http://localhost:3000 |
| `founderlink-config-server` | Config Server | **6001** | http://localhost:6001/actuator/health |
| `founderlink-eureka-server` | Service Registry | **6002** | http://localhost:6002 |
| `founderlink-api-gateway` | API Gateway | **6003** | http://localhost:6003 |
| `founderlink-auth-service` | Auth | **6004** | http://localhost:6004/swagger-ui.html |
| `founderlink-user-service` | User Profiles | **6005** | http://localhost:6005/swagger-ui.html |
| `founderlink-startup-service` | Startups | **6006** | http://localhost:6006/swagger-ui.html |
| `founderlink-investment-service` | Investments | **6007** | http://localhost:6007/swagger-ui.html |
| `founderlink-team-service` | Teams | **6008** | http://localhost:6008/swagger-ui.html |
| `founderlink-messaging-service` | Messaging | **6009** | http://localhost:6009/swagger-ui.html |
| `founderlink-notification-service` | Notifications | **6010** | http://localhost:6010/swagger-ui.html |

---

## STEP 4 — Verify Infrastructure

### 4.1 Eureka — http://localhost:6002
✅ All 7 services show status `UP`:
`AUTH` · `USER` · `STARTUP` · `INVESTMENT` · `TEAM` · `MESSAGING` · `NOTIFICATION`

### 4.2 RabbitMQ — http://localhost:15672
- Login: `guest` / `guest`
- Go to **Queues** tab — expect 3 queues once services are up:

| Queue | Triggered by |
|-------|-------------|
| `startup.created.queue` | `POST /api/startups` |
| `investment.created.queue` | `POST /api/investments` |
| `team.member.added.queue` | `POST /api/teams/join` |

### 4.3 Zipkin — http://localhost:9411
Click **Run Query** → traces appear after hitting endpoints (especially investment → startup Feign call gives a 2-span trace).

### 4.4 Grafana — http://localhost:3000
- Login: `admin` / `admin`
- **Explore → Loki** → filter by `app = founderlink-startup-service` → Run query

### 4.5 SonarQube — http://localhost:9000
- Login: `admin` / `admin` (prompted to change on first login)
- Run `run-sonar.bat` from the `backend/` folder after `mvn verify`

---

## STEP 5 — Using the Frontend (http://localhost:5173)

### 5.1 Register Users via UI
Navigate to `/register` and create the 4 test users:

| Name | Email | Password | Role |
|------|-------|----------|------|
| Sumit Gupta | sumit.gupta@founderlink.com | Sumit@1234 | Founder |
| Rahul Mehta | rahul.mehta@founderlink.com | Rahul@5678 | Investor |
| Priya Sharma | priya.sharma@founderlink.com | Priya@9999 | Co-founder |
| Arjun Singh | arjun.singh@founderlink.com | Arjun@0000 | (register as Founder, then update via API for Admin) |

### 5.2 Frontend Feature Map by Role

| Feature | Founder | Investor | Co-founder |
|---------|---------|---------|---------|
| Create Startup | ✅ (Startups page) | ❌ | ❌ |
| Browse Startups | ✅ | ✅ | ✅ |
| Startup Detail (`:id` route) | ✅ | ✅ | ✅ |
| Submit Investment | ❌ | ✅ (Investments page) | ❌ |
| Approve / Reject Investment | ✅ (Investments table) | ❌ | ❌ |
| Invite Team Member | ✅ (Team page) | ❌ | ❌ |
| Accept Invitation | ❌ | ❌ | ✅ (Team page) |
| Send Messages | ✅ | ✅ | ✅ |
| View Notifications | ✅ | ✅ | ✅ |
| Edit Profile | ✅ | ✅ | ✅ |

### 5.3 Typical User Flow (Frontend)
1. Register → auto-login → lands on **Dashboard**
2. **Founder**: Dashboard → Startups → "+ New Startup" → fill form → submit
3. **Investor**: Dashboard → Startups → View a startup → Investments → "+ New Offer"
4. **Founder**: Investments → click "Approve" on pending offer
5. **Co-founder**: Team → view pending invitations → "Accept & Join"
6. Any role: Messages → start a chat → Notifications → mark as read

---

## STEP 6 — Dummy Users (One Per Role)

> Register all 4 before starting API service tests.

| # | Name | Email | Password | Role |
|---|------|-------|---------|------|
| 1 | Sumit Gupta | sumit.gupta@founderlink.com | Sumit@1234 | ROLE_FOUNDER |
| 2 | Rahul Mehta | rahul.mehta@founderlink.com | Rahul@5678 | ROLE_INVESTOR |
| 3 | Priya Sharma | priya.sharma@founderlink.com | Priya@9999 | ROLE_COFUNDER |
| 4 | Arjun Singh | arjun.singh@founderlink.com | Arjun@0000 | ROLE_ADMIN |

---

## STEP 7 — Auth Service (http://localhost:6004/swagger-ui.html)

### ✅ 7.1 Register FOUNDER
`POST /api/auth/register`
```json
{
  "fullName": "Sumit Gupta",
  "email": "sumit.gupta@founderlink.com",
  "password": "Sumit@1234",
  "role": "ROLE_FOUNDER"
}
```
**Expected: 201** — copy the `token` (call it `TOKEN_SUMIT`)

### ✅ 7.2 Register INVESTOR
`POST /api/auth/register`
```json
{
  "fullName": "Rahul Mehta",
  "email": "rahul.mehta@founderlink.com",
  "password": "Rahul@5678",
  "role": "ROLE_INVESTOR"
}
```
**Expected: 201** — copy the `token` (call it `TOKEN_RAHUL`)

### ✅ 7.3 Register COFUNDER
`POST /api/auth/register`
```json
{
  "fullName": "Priya Sharma",
  "email": "priya.sharma@founderlink.com",
  "password": "Priya@9999",
  "role": "ROLE_COFUNDER"
}
```
**Expected: 201** — copy the `token` (call it `TOKEN_PRIYA`)

### ✅ 7.4 Register ADMIN
`POST /api/auth/register`
```json
{
  "fullName": "Arjun Singh",
  "email": "arjun.singh@founderlink.com",
  "password": "Arjun@0000",
  "role": "ROLE_ADMIN"
}
```
**Expected: 201** — copy the `token` (call it `TOKEN_ARJUN`)

### ✅ 7.5 Login (refresh token anytime)
`POST /api/auth/login`
```json
{
  "email": "sumit.gupta@founderlink.com",
  "password": "Sumit@1234"
}
```

### ❌ 7.6 Negative — Duplicate Email
`POST /api/auth/register` — use same email as Sumit again → **Expected: 400** `"Email already registered"`

### ❌ 7.7 Negative — Wrong Password
`POST /api/auth/login` with wrong password → **Expected: 400** `"Invalid email or password"`

---

## STEP 8 — User Service (http://localhost:6005/swagger-ui.html)

> Authorize with `TOKEN_SUMIT`

### ✅ 8.1 Create Profile for Sumit
`POST /api/users`
```json
{
  "fullName": "Sumit Gupta",
  "email": "sumit.gupta@founderlink.com",
  "role": "ROLE_FOUNDER",
  "phone": "+91-9876543210",
  "city": "Bengaluru",
  "bio": "Serial entrepreneur with 10 years in EdTech and SaaS",
  "skills": "Product Management, Fundraising, Go-to-Market",
  "linkedinUrl": "https://linkedin.com/in/sumitgupta"
}
```
**Expected: 201**

### ✅ 8.2 Create Profile for Rahul
Re-authorize with `TOKEN_RAHUL`, then `POST /api/users`
```json
{
  "fullName": "Rahul Mehta",
  "email": "rahul.mehta@founderlink.com",
  "role": "ROLE_INVESTOR",
  "phone": "+91-9988776655",
  "city": "Mumbai",
  "bio": "Angel investor with focus on EdTech and FinTech startups",
  "skills": "Due Diligence, Valuation, Portfolio Management",
  "linkedinUrl": "https://linkedin.com/in/rahulmehta"
}
```

### ✅ 8.3 Get All Profiles — `GET /api/users`
### ✅ 8.4 Get Profile by Email — `GET /api/users/email/sumit.gupta@founderlink.com`

### ❌ 8.5 Negative — Non-ADMIN Tries to Delete a Profile
Authorize with `TOKEN_RAHUL` (INVESTOR) → `DELETE /api/users/1` → **Expected: 403**

### ✅ 8.6 Admin Deletes a Profile
Authorize with `TOKEN_ARJUN` → `DELETE /api/users/2` → **Expected: 200**

---

## STEP 9 — Startup Service (http://localhost:6006/swagger-ui.html)

> Authorize with `TOKEN_SUMIT` (FOUNDER)

### ✅ 9.1 Create Startup
`POST /api/startups`
```json
{
  "startupName": "EduVerse",
  "industry": "EdTech",
  "fundingStage": "SEED",
  "description": "AI-powered personalized learning platform for K-12 students across India",
  "founderEmail": "sumit.gupta@founderlink.com",
  "fundingGoal": 5000000.00,
  "location": "Bengaluru, India"
}
```
**Expected: 201** — note the `id`
> ⚡ Fires `StartupCreatedEvent` → RabbitMQ → Notification for Sumit

### ✅ 9.2 Get All Startups — `GET /api/startups`
### ✅ 9.3 Get by Founder Email — `GET /api/startups/founder/sumit.gupta@founderlink.com`
### ✅ 9.4 Get by Industry — `GET /api/startups/industry/EdTech`
### ✅ 9.5 Get by Funding Stage — `GET /api/startups/stage/SEED`
### ✅ 9.6 Get by Name — `GET /api/startups/name/EduVerse`

### ✅ 9.7 Update Startup
`PUT /api/startups/1`
```json
{
  "startupName": "EduVerse",
  "industry": "EdTech",
  "fundingStage": "SERIES_A",
  "description": "AI-powered personalized learning platform — now expanding to South-East Asia",
  "founderEmail": "sumit.gupta@founderlink.com",
  "fundingGoal": 15000000.00,
  "location": "Bengaluru, India"
}
```

### ❌ 9.8 Negative — Investor Tries to Create a Startup
`TOKEN_RAHUL` + `POST /api/startups` → **Expected: 403**

### ❌ 9.9 Negative — Get Non-existent Startup
`GET /api/startups/999` → **Expected: 500** `"Startup not found: 999"`

---

## STEP 10 — Investment Service (http://localhost:6007/swagger-ui.html)

> Authorize with `TOKEN_RAHUL` (INVESTOR)

### ✅ 10.1 Create Investment Offer
`POST /api/investments`
```json
{
  "investorName": "Rahul Mehta",
  "investorEmail": "rahul.mehta@founderlink.com",
  "startupName": "EduVerse",
  "founderEmail": "sumit.gupta@founderlink.com",
  "amountOffered": 1500000.00,
  "notes": "Looking for 8% equity in exchange for strategic investment and board participation."
}
```
**Expected: 201, `status: PENDING`**
> ⚡ Fires `InvestmentCreatedEvent` → Notification for Sumit

### ✅ 10.2 Get All Investments — `GET /api/investments`
### ✅ 10.3 Get by Investor Email — `GET /api/investments/investor/rahul.mehta@founderlink.com`
### ✅ 10.4 Get by Status — `GET /api/investments/status/PENDING`

### ✅ 10.5 Approve Investment *(switch to TOKEN_SUMIT — FOUNDER)*
`PUT /api/investments/1/approve` → **Expected: 200, `status: APPROVED`**

### ✅ 10.6 Complete Investment *(switch to TOKEN_ARJUN — ADMIN)*
`PUT /api/investments/1/complete` → **Expected: 200, `status: COMPLETED`**

### ❌ 10.7 Negative — Founder Tries to Create Investment
`TOKEN_SUMIT` + `POST /api/investments` → **Expected: 403**

### ❌ 10.8 Negative — Wrong Founder Email
`founderEmail: "wrong.founder@founderlink.com"` → **Expected: 500** `"Founder email does not match the startup owner"`

### ❌ 10.9 Negative — Non-existent Startup
`startupName: "GhostStartup"` → **Expected: 500** `"Startup not found: GhostStartup"`

---

## STEP 11 — Team Service (http://localhost:6008/swagger-ui.html)

> Authorize with `TOKEN_SUMIT` (FOUNDER)

### ✅ 11.1 Invite Priya as CTO
`POST /api/teams/invite`
```json
{
  "memberEmail": "priya.sharma@founderlink.com",
  "startupName": "EduVerse",
  "role": "ROLE_COFUNDER"
}
```
**Expected: 201, `status: PENDING`**

### ✅ 11.2 Get Invitations for Priya
`GET /api/teams/invitations/member/priya.sharma@founderlink.com`

### ✅ 11.3 Priya Accepts *(Re-authorize with TOKEN_PRIYA)*
`POST /api/teams/join`
```json
{
  "invitationId": 1,
  "memberEmail": "priya.sharma@founderlink.com",
  "memberName": "Priya Sharma",
  "experience": "5 years in distributed systems and ML infrastructure",
  "skills": "Java, Python, Kubernetes, TensorFlow"
}
```
**Expected: 201**
> ⚡ Fires `TeamMemberAddedEvent` → Notification for Priya

### ✅ 11.4 Get All Members of EduVerse — `GET /api/teams/startup/EduVerse`
### ✅ 11.5 Get Member by Email — `GET /api/teams/email/priya.sharma@founderlink.com`
### ❌ 11.6 Negative — Investor Tries to Invite → **Expected: 403**
### ❌ 11.7 Negative — Founder Tries to Join → **Expected: 403**

---

## STEP 12 — Messaging Service (http://localhost:6009/swagger-ui.html)

> Authorize with `TOKEN_RAHUL` (INVESTOR)

### ✅ 12.1 Investor Sends Message to Founder
`POST /api/messages`
```json
{
  "senderEmail": "rahul.mehta@founderlink.com",
  "receiverEmail": "sumit.gupta@founderlink.com",
  "subject": "Investment Term Sheet Discussion",
  "content": "Hi Sumit! Excited about EduVerse. Can we schedule a call to discuss the term sheet?"
}
```

### ✅ 12.2 Founder Replies *(TOKEN_SUMIT)*
```json
{
  "senderEmail": "sumit.gupta@founderlink.com",
  "receiverEmail": "rahul.mehta@founderlink.com",
  "subject": "Re: Investment Term Sheet Discussion",
  "content": "Hi Rahul! Absolutely, let's connect this Friday at 3 PM IST."
}
```

### ✅ 12.3 Get Full Conversation
`GET /api/messages/conversation?senderEmail=rahul.mehta@founderlink.com&receiverEmail=sumit.gupta@founderlink.com`

### ✅ 12.4 Get All Messages by Sender
`GET /api/messages/sender/rahul.mehta@founderlink.com`

### ❌ 12.5 Negative — Non-Admin Tries to Delete a Message
`TOKEN_SUMIT` + `DELETE /api/messages/1` → **Expected: 403**

---

## STEP 13 — Notification Service (http://localhost:6010/swagger-ui.html)

> Authorize with `TOKEN_SUMIT`

### ✅ 13.1 Get Sumit's Notifications
`GET /api/notifications/user/sumit.gupta@founderlink.com`

**Expect 2+ notifications:**
| # | Title | Type | Trigger |
|---|-------|------|---------|
| 1 | Startup Created | STARTUP | EduVerse was registered |
| 2 | New Investment Offer | INVESTMENT | Rahul offered ₹1.5M |

### ✅ 13.2 Get Unread Notifications
`GET /api/notifications/user/sumit.gupta@founderlink.com/unread`

### ✅ 13.3 Mark as Read — `PUT /api/notifications/1/read` → **Expected: `isRead: true`**
### ❌ 13.4 Negative — Non-Admin Gets All Notifications
`TOKEN_SUMIT` + `GET /api/notifications` → **Expected: 403**

### ✅ 13.5 Admin Views All — `TOKEN_ARJUN` + `GET /api/notifications` → **Expected: 200**

---

## STEP 14 — Verify Zipkin Traces (http://localhost:9411)

1. **Service** = `founderlink-investment-service` → Run Query
2. Click the `POST /api/investments` trace
3. Verify **2 spans**: `investment-service` + `startup-service` (Feign call)
4. **Service** = `founderlink-api-gateway` → see all intercepted requests

---

## STEP 15 — Run SonarQube Analysis

From the `backend/` folder:

```cmd
run-sonar.bat
```

> Make sure SonarQube is running at http://localhost:9000 first.
> View results at http://localhost:9000 → Projects

---

## Quick Reference — Who Can Do What

| Action | FOUNDER | INVESTOR | COFUNDER | ADMIN |
|--------|---------|---------|---------|-------|
| Register / Login | ✅ | ✅ | ✅ | ✅ |
| Create Startup | ✅ | ❌ | ❌ | ❌ |
| Update / Delete Startup | ✅ | ❌ | ❌ | ❌ |
| Submit Investment Offer | ❌ | ✅ | ❌ | ❌ |
| Approve / Reject Investment | ✅ | ❌ | ❌ | ❌ |
| Complete / Delete Investment | ❌ | ❌ | ❌ | ✅ |
| Invite Team Member | ✅ | ❌ | ❌ | ❌ |
| Join Startup as Co-founder | ❌ | ❌ | ✅ | ❌ |
| Remove Team Member | ✅ | ❌ | ❌ | ✅ |
| Send Message | ✅ | ✅ | ✅ | ❌ |
| Delete Message | ❌ | ❌ | ❌ | ✅ |
| Delete User Profile | ❌ | ❌ | ❌ | ✅ |
| Get All Notifications | ❌ | ❌ | ❌ | ✅ |
| Read Own Notifications | ✅ | ✅ | ✅ | ✅ |

---

## Dummy Data Summary

| User | Email | Password | Role | Token Alias |
|------|-------|---------|------|-------------|
| Sumit Gupta | sumit.gupta@founderlink.com | Sumit@1234 | ROLE_FOUNDER | TOKEN_SUMIT |
| Rahul Mehta | rahul.mehta@founderlink.com | Rahul@5678 | ROLE_INVESTOR | TOKEN_RAHUL |
| Priya Sharma | priya.sharma@founderlink.com | Priya@9999 | ROLE_COFUNDER | TOKEN_PRIYA |
| Arjun Singh | arjun.singh@founderlink.com | Arjun@0000 | ROLE_ADMIN | TOKEN_ARJUN |

| Entity | Key Data |
|--------|---------|
| Startup | Name: **EduVerse**, Industry: EdTech, Stage: SEED → SERIES_A, Goal: ₹5M → ₹15M |
| Investment | Investor: Rahul, Amount: ₹1.5M, Flow: PENDING → APPROVED → COMPLETED |
| Team | Member: Priya, Role: Co-founder, Startup: EduVerse |

---

## STEP 16 — Stopping the Stack

```cmd
cd backend

REM Stop all containers (keep data)
docker-compose stop

REM Stop and remove containers (keep volumes/data)
docker-compose down

REM Full reset — removes ALL data
docker-compose down -v
```

To stop the frontend, press `Ctrl + C` in the terminal running `npm run dev`.

---

## SECTION A — Frontend Testing Guide (http://localhost:5173)

> **Prerequisites:** Backend is running (`docker-compose up -d` from `backend/`) and frontend dev server is running (`npm run dev` from `frontend/`).

### Dummy Users for Frontend Testing

| Name | Email | Password | Role | What they can do |
|------|-------|----------|------|-----------------|
| Sumit Gupta | sumit.gupta@founderlink.com | Sumit@1234 | Founder | Create startups, approve investments, invite team |
| Rahul Mehta | rahul.mehta@founderlink.com | Rahul@5678 | Investor | Browse startups, submit investment offers |
| Priya Sharma | priya.sharma@founderlink.com | Priya@9999 | Co-founder | Join startup teams, browse startups |

> **Note:** JWT is handled automatically — once you log in, all pages use your token. No manual copy-pasting needed.

---

### A.1 — Register All Users

Go to **http://localhost:5173/register**

**Register Sumit (Founder):**
- Full Name: `Sumit Gupta`
- Email: `sumit.gupta@founderlink.com`
- Password: `Sumit@1234`
- Role: `Founder — I'm building a startup`
- Click **Create Account** → auto-redirected to Dashboard

**Register Rahul (Investor):**
- Click "Don't have an account?" or go to `/register`
- Full Name: `Rahul Mehta`
- Email: `rahul.mehta@founderlink.com`
- Password: `Rahul@5678`
- Role: `Investor — I want to fund startups`
- Click **Create Account**

**Register Priya (Co-founder):**
- Full Name: `Priya Sharma`
- Email: `priya.sharma@founderlink.com`
- Password: `Priya@9999`
- Role: `Co-founder — I want to join a startup`
- Click **Create Account**

---

### A.2 — Login as Sumit (Founder)

Go to `/login`:
- Email: `sumit.gupta@founderlink.com`
- Password: `Sumit@1234`
- Click **Sign In** → lands on Dashboard

✅ Dashboard shows: **0 startups, 0 investments, 0 team members, 0 unread notifications**

---

### A.3 — Create a Startup (as Sumit)

1. Click **Startups** in the sidebar
2. Click **+ New Startup** (top right)
3. Fill the form:
   - Startup Name: `EduVerse`
   - Industry: `EdTech`
   - Funding Stage: `MVP`
   - Description: `AI-powered personalized learning platform for K-12 students across India`
   - Funding Goal: `5000000`
   - Location: `Bengaluru`
4. Click **Create Startup**

✅ EduVerse card appears on the Startups page  
✅ Dashboard tile shows **1 startup**  
✅ A notification is generated in the backend (check Notifications page)

---

### A.4 — View Startup Detail

1. On the Startups page, click **View Details** on the EduVerse card
2. URL changes to `/startups/1` (dynamic route)
3. Full startup info is displayed — name, stage badge, description, funding goal, founder email
4. Team Members section shows **empty** (no team yet)
5. Click **← Back** to return to Startups list

---

### A.5 — Complete Sumit's Profile

1. Click **Profile** in the sidebar
2. Click **Edit Profile**
3. Fill in:
   - Phone: `+91-9876543210`
   - City: `Bengaluru`
   - Skills: `Product Management, Fundraising, Go-to-Market`
   - LinkedIn URL: `https://linkedin.com/in/sumitgupta`
   - Bio: `Serial entrepreneur with 10 years in EdTech and SaaS`
4. Click **Save Profile**

✅ Profile view shows all filled details

---

### A.6 — Login as Rahul (Investor) and Submit Investment

1. Go to `/login`
   - Email: `rahul.mehta@founderlink.com`
   - Password: `Rahul@5678`

2. Click **Startups** in sidebar → EduVerse card is visible
3. Click **View Details** on EduVerse → review the startup

4. Click **Investments** in sidebar
5. Click **+ New Offer**
6. Fill the form:
   - Startup: select `EduVerse` from dropdown
   - Amount (₹): `1500000`
   - Notes: `Looking for 8% equity in exchange for strategic investment and board participation.`
7. Click **Submit Offer**

✅ Investment row appears in the table with status **PENDING**  
✅ Founder (Sumit) gets a notification about the new offer

---

### A.7 — Login as Sumit and Approve Investment

1. Go to `/login`
   - Email: `sumit.gupta@founderlink.com`
   - Password: `Sumit@1234`

2. Click **Investments** in the sidebar
3. Find Rahul's offer (status: PENDING) in the table
4. Click **Approve**

✅ Status changes to **APPROVED** immediately  
✅ Rahul's investment page would show APPROVED if he logs in

---

### A.8 — Invite Priya to the Team (as Sumit)

> Still logged in as Sumit (Founder)

1. Click **Team** in the sidebar
2. Click **+ Invite Member**
3. Fill the form:
   - Startup Name: `EduVerse`
   - Member Email: `priya.sharma@founderlink.com`
   - Role: `Co-Founder`
4. Click **Send Invite**

✅ Invitation shows up in the system

---

### A.9 — Login as Priya and Accept Invitation

1. Go to `/login`
   - Email: `priya.sharma@founderlink.com`
   - Password: `Priya@9999`

2. Click **Team** in the sidebar
3. The **"Your Invitations"** section shows the EduVerse invitation
4. Click **Accept & Join**

✅ Priya appears in the Team Members section  
✅ EduVerse detail page (`/startups/1`) now shows Priya as a team member

---

### A.10 — Send a Message (Rahul → Sumit)

1. Login as Rahul (`rahul.mehta@founderlink.com` / `Rahul@5678`)
2. Click **Messages** in the sidebar
3. In the **New Chat** box at the bottom of the left panel, type: `sumit.gupta@founderlink.com`
4. In the message input, type: `Hi Sumit! Excited about EduVerse. Can we schedule a call to discuss the term sheet?`
5. Fill Subject: `Investment Discussion`
6. Click **Send**

✅ Message bubble appears on the right side of the chat panel

**Reply as Sumit:**
1. Login as Sumit
2. Click **Messages**
3. Click on `rahul.mehta@founderlink.com` in the left contacts panel
4. Type: `Hi Rahul! Absolutely, let's connect this Friday at 3 PM IST.`
5. Click **Send**

✅ Both messages appear in the conversation view

---

### A.11 — Check Notifications

1. Login as Sumit
2. Click **Notifications** in the sidebar

**Expected notifications:**
| # | Title | Triggered By |
|---|-------|-------------|
| 1 | Startup Created | Creating EduVerse |
| 2 | New Investment Offer | Rahul's ₹15L offer |

3. Click **Mark read** on a notification
4. Click **Mark all as read** button (top right)

✅ Unread count in Navbar drops to 0

---

### A.12 — Negative Cases to Verify Role Restrictions

These are handled by the backend — the frontend simply won't show the button for the wrong role:

| Scenario | How to verify |
|----------|--------------|
| Investor can't see "+ New Startup" | Login as Rahul → Startups page → no button visible |
| Co-founder can't see Investments page | Login as Priya → Investments not in sidebar |
| Founder can't see "+ New Offer" | Login as Sumit → Investments page → no button visible |
| Founder can see "Approve"/"Reject" | Login as Sumit → Investments table has action buttons |
| Investor can't see "Approve"/"Reject" | Login as Rahul → Investments table has no action buttons |

---

### A.13 — Full End-to-End Flow Summary

```
1. Register Sumit (Founder)   → Dashboard (0 stats)
2. Create EduVerse startup    → Startups page shows card
3. Register Rahul (Investor)  → browse startups
4. Rahul submits ₹15L offer   → Investments → PENDING
5. Login as Sumit             → Investments → Approve → APPROVED
6. Sumit invites Priya        → Team → sends invitation
7. Login as Priya             → Team → Accept → joins EduVerse
8. Check /startups/1          → Priya visible as team member
9. Rahul messages Sumit       → Messages page → chat visible
10. Sumit checks Notifications → 2 notifications → mark as read
```

