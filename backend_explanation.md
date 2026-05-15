# FounderLink — Complete Backend Explanation

---

## 1. Architecture Overview

FounderLink uses a **microservices architecture** built entirely on **Spring Boot 3.2 + Spring Cloud 2023.0.1**, running on **Java 17**. Every service is an independent deployable unit with its own database.

```
Frontend (React) ──► API Gateway :6003 ──► [Service Discovery via Eureka]
                                          ├─► Auth Service       :6004
                                          ├─► User Service       :6005
                                          ├─► Startup Service    :6006
                                          ├─► Investment Service :6007
                                          ├─► Team Service       :6008
                                          ├─► Messaging Service  :6009
                                          └─► Notification Service :6010

Config Server :6001  ──► supplies config to all services
Eureka Server :6002  ──► service registry for all services
RabbitMQ :5672       ──► async event bus between services
MySQL :3306          ──► one database per service (7 DBs)
Zipkin :9411         ──► distributed tracing
Loki :3100 + Grafana :3000 ──► log aggregation & dashboards
SonarQube :9000      ──► code quality & coverage
```

---

## 2. Services at a Glance

| Service | Port | DB | RabbitMQ |
|---|---|---|---|
| Config Server | 6001 | None | No |
| Eureka Server | 6002 | None | No |
| API Gateway | 6003 | None | No |
| Auth Service | 6004 | founderlink_auth_db | No |
| User Service | 6005 | founderlink_user_db | No |
| Startup Service | 6006 | founderlink_startup_db | Publisher |
| Investment Service | 6007 | founderlink_investment_db | Publisher |
| Team Service | 6008 | founderlink_team_db | Publisher |
| Messaging Service | 6009 | founderlink_messaging_db | No |
| Notification Service | 6010 | founderlink_notification_db | Consumer |

---

## 3. Infrastructure Layer

### MySQL 8.0
One shared MySQL container hosts 7 separate databases — one per business service. Each service uses:
- `createDatabaseIfNotExist=true` — auto-creates its DB on first boot
- `spring.jpa.hibernate.ddl-auto: update` — Hibernate auto-updates schema on startup
- `show-sql: true` — all SQL is logged for debugging

### RabbitMQ 3.13 (with Management UI)
Used for **async, event-driven communication** between services. Three services publish events; the Notification Service consumes them all. Management UI is accessible at port `15672` (guest/guest).

### Zipkin
Distributed tracing. Every service uses **Micrometer Tracing + Brave bridge** to send trace spans to Zipkin. Sampling probability is set to `1.0` (100%) so every request is traced. This lets you see the full request path across services on the Zipkin UI at port `9411`.

### Loki + Grafana
Structured log aggregation. Every service uses the **`loki-logback-appender`** library to push its Logback logs directly to Loki at port `3100`. Grafana (port `3000`) reads from Loki and shows log dashboards. The Grafana datasource is auto-provisioned via `grafana/provisioning/datasources/loki-datasource.yml`.

### SonarQube 10.4
Code quality analysis. Each service's `pom.xml` has:
- `sonar-maven-plugin` — runs analysis with `mvn sonar:sonar`
- `jacoco-maven-plugin` — generates `jacoco.xml` code coverage report
- `sonar.coverage.jacoco.xmlReportPaths` — tells SonarQube where to find coverage
- `sonar.exclusions` — excludes `config/`, `filter/`, and `*Application.java` from analysis
- Specific SonarQube rule suppressions (e.g., S6437 for hardcoded secrets in config, S4502 for CSRF)

The `run-sonar.bat` script automates running analysis for all services.

---

## 4. Build & Containerization

### Maven (`pom.xml` per service)
- **Parent**: `spring-boot-starter-parent 3.2.5` — manages all Spring Boot dependency versions
- **Spring Cloud BOM**: `2023.0.1` — manages all Spring Cloud dependency versions
- **`spring-boot-maven-plugin`** — packages each service as a fat JAR
- **`jacoco-maven-plugin`** — `prepare-agent` goal instruments bytecode; `report` goal runs at `verify` phase

### Dockerfile (identical in every service)
```dockerfile
FROM eclipse-temurin:17-jre-alpine
COPY target/*.jar app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
```
Uses a minimal Alpine JRE 17 image. The JAR is built first by Maven, then copied into the image.

### `docker-compose.yml`
Orchestrates all 14 containers. Key patterns:
- **`healthcheck`** — MySQL, RabbitMQ, Loki, Config Server, and Eureka all have health checks
- **`depends_on: condition: service_healthy`** — services wait for their dependencies to be healthy before starting (e.g., all business services wait for MySQL + Eureka)
- **`networks: founderlink-net`** — all containers share one bridge network, allowing inter-container DNS by service name (e.g., `mysql`, `rabbitmq`, `eureka-server`)
- **`volumes`** — named volumes for MySQL data, Loki data, Grafana data, and SonarQube data persist across container restarts

---

## 5. Config Server (`founderlink-config-server`, port 6001)

Uses **Spring Cloud Config Server** in `native` profile — it serves config files from the classpath (`src/main/resources/config/`).

Each service has its own config file named `founderlink-{service-name}.yml`. Services bootstrap by pointing to the Config Server via `spring.config.import: configserver:http://localhost:6001`.

**What the Config Server distributes to each service:**
- Server port
- DataSource URL, username, password
- RabbitMQ host/port/credentials
- Eureka defaultZone URL
- Actuator endpoint exposure (`include: "*"`)
- Micrometer tracing sampling probability (`1.0`)
- JWT secret and expiration (shared across auth & gateway)
- SpringDoc Swagger UI path

The Config Server itself has Eureka disabled (`eureka.client.enabled: false`) — it's a pure config source, not a registered service.

---

## 6. Eureka Server (`founderlink-eureka-server`, port 6002)

Uses **Spring Cloud Netflix Eureka Server**. Configuration:
- `register-with-eureka: false` / `fetch-registry: false` — Eureka doesn't register itself
- `enable-self-preservation: false` — removes the self-preservation warning in dev environments
- All business services register here with `prefer-ip-address: true`

The API Gateway uses `lb://founderlink-{service-name}` URIs — the `lb://` prefix tells Spring Cloud Gateway to resolve the service name via Eureka and load-balance across instances.

---

## 7. API Gateway (`founderlink-api-gateway`, port 6003)

The single entry point for all frontend traffic. Built on **Spring Cloud Gateway** (reactive, WebFlux-based — not Servlet).

### Route Configuration (in Config Server)
```yaml
spring.cloud.gateway.routes:
  - id: auth-service        → lb://founderlink-auth-service       → /api/auth/**
  - id: user-service        → lb://founderlink-user-service       → /api/users/**
  - id: startup-service     → lb://founderlink-startup-service    → /api/startups/**
  - id: investment-service  → lb://founderlink-investment-service → /api/investments/**
  - id: team-service        → lb://founderlink-team-service       → /api/teams/**
  - id: messaging-service   → lb://founderlink-messaging-service  → /api/messages/**
  - id: notification-service→ lb://founderlink-notification-service → /api/notifications/**
```

### `JwtAuthenticationFilter` (GlobalFilter)
The most important class in the gateway. Runs on every request with `getOrder() = -1` (highest priority).

**Flow:**
1. If the path starts with `/api/auth/` or `/actuator` → skip (public routes)
2. If no `Authorization` header → return `401 Unauthorized`
3. If header doesn't start with `Bearer ` → return `401`
4. Call `JwtUtil.isTokenValid(token)` — if invalid → return `401`
5. Extract `username` (email) and `role` from the token
6. **Mutate the request** — add headers `X-Authenticated-User` and `X-User-Role` before forwarding to the downstream service

### `JwtUtil`
Uses **JJWT 0.11.5** (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`) to:
- Parse and verify the JWT signature using the shared HMAC-SHA256 secret
- Extract the `sub` claim (email) and `role` custom claim
- Return `false` on any exception (expired, tampered, malformed)

### SpringDoc OpenAPI (`springdoc-openapi-starter-webflux-ui`)
Exposes Swagger UI at `/swagger-ui.html` on the gateway for API documentation.

---

## 8. Auth Service (`founderlink-auth-service`, port 6004)

The only service that handles user registration and login. Has its own Spring Security configuration and JWT generation logic.

### Entities
- **`User`** — `id`, `fullName`, `email`, `password` (BCrypt encoded), `role` (enum)
- **`Role`** (enum) — `ROLE_FOUNDER`, `ROLE_INVESTOR`, `ROLE_COFUNDER`, `ROLE_ADMIN`
- **`RefreshToken`** — `id`, `token` (UUID), `user` (FK), `expiryDate` (Instant) — stored in DB

### Repositories
- **`UserRepository`** — `JpaRepository<User, Long>` with `findByEmail`, `existsByEmail`
- **`RefreshTokenRepository`** — `findByToken`, `deleteByUser`

### Security Setup
- `SecurityConfig` — disables CSRF, permits `/api/auth/**` publicly, requires authentication for everything else
- **`BCryptPasswordEncoder`** — used to hash passwords on registration, and `matches()` on login
- **`UserDetailsServiceImpl`** — loads `User` by email for Spring Security's authentication manager

### `JwtService`
Generates and validates JWTs using JJWT:
- `generateToken(User)` — creates a JWT with `sub = email`, `role` claim, issued-at, and expiry (default 24h = 86400000ms)
- `extractUsername` / `extractRole` / `isTokenValid` — same pattern as the gateway's `JwtUtil`
- Secret and expiration injected from config via `@Value("${jwt.secret}")` and `@Value("${jwt.expiration}")`

### `AuthService`
- **`register(RegisterRequest)`** — checks email uniqueness → encodes password → saves User → generates JWT + RefreshToken → returns `AuthResponse`
- **`login(LoginRequest)`** — finds user by email → `passwordEncoder.matches()` → generates JWT + RefreshToken → returns `AuthResponse`
- **`refresh(String token)`** — finds RefreshToken in DB → verifies not expired → generates new JWT → returns `AuthResponse`

### `RefreshTokenService`
- Deletes any existing refresh token for the user before creating a new one (single active token per user)
- Token is a random UUID string stored in DB with an expiry timestamp (7 days default)
- `verifyExpiration` deletes the token and throws if expired

### DTOs
- `RegisterRequest` — `fullName`, `email`, `password`, `role`
- `LoginRequest` — `email`, `password`
- `AuthResponse` — `token`, `refreshToken`, `message`, `email`, `fullName`, `role`

### `GlobalExceptionHandler`
`@RestControllerAdvice` that catches `RuntimeException` and returns a structured `400 Bad Request` JSON with an `error` field.

---

## 9. User Service (`founderlink-user-service`, port 6005)

Manages extended user profile data (separate from the auth `User` entity).

### Entity: `UserProfile`
Fields: `id`, `fullName`, `email`, `role`, `phone`, `city`, `bio`, `skills`, `linkedinUrl`
`@Entity`, `@Table(name = "user_profiles")`, uses `@GeneratedValue(strategy = IDENTITY)`

### Repository: `UserProfileRepository`
`JpaRepository<UserProfile, Long>` with `findByEmail(String)` and `existsByEmail(String)`

### Service: `UserProfileService`
Full CRUD with Spring Cache annotations:
- `createProfile` — `@CacheEvict(value="users", allEntries=true)` — invalidates the "all" list
- `getAllProfiles` — `@Cacheable(value="users", key="'all'")`
- `getProfileById(id)` — `@Cacheable(value="userById", key="#id")`
- `getProfileByEmail(email)` — `@Cacheable(value="userByEmail", key="#email")`
- `updateProfile(id, request)` — `@CachePut` on `userById` + `@CacheEvict` on `userByEmail` and `users`
- `deleteProfile(id)` — `@Caching` evicting from all three caches

### Controller: `UserProfileController`
REST endpoints: `POST /api/users`, `GET /api/users`, `GET /api/users/{id}`, `GET /api/users/email/{email}`, `PUT /api/users/{id}`, `DELETE /api/users/{id}`

### Security / Auth Pattern
`SecurityConfig` — permits all requests (auth enforcement already done at gateway level).
`HeaderAuthFilter` — reads `X-Authenticated-User` and `X-User-Role` headers injected by the gateway, builds a `UsernamePasswordAuthenticationToken` and puts it in `SecurityContextHolder`. Falls back to manually decoding the JWT payload (Base64 + JSON parsing without JJWT) if the headers are missing.

### `CacheConfig`
`@EnableCaching` + `@Bean ConcurrentMapCacheManager` — in-memory cache using Java's `ConcurrentHashMap`. No Redis needed.

### `OpenApiConfig`
`@OpenAPIDefinition` with title, version, and description for Swagger documentation.

---

## 10. Startup Service (`founderlink-startup-service`, port 6006)

### Entity: `Startup`
Fields: `id`, `startupName`, `industry`, `fundingStage` (enum), `description`, `founderEmail`, `fundingGoal` (Double), `location`

### `FundingStage` (enum)
`IDEA`, `MVP`, `EARLY_TRACTION`, `SCALING`

### Repository: `StartupRepository`
Custom queries: `findByFounderEmail`, `findByIndustry`, `findByFundingStage`, `findByStartupName`

### Service: `StartupService`
- Full CRUD with extensive `@Cacheable`/`@CacheEvict`/`@CachePut` across 6 cache regions: `startups`, `startupById`, `startupByName`, `startupsByFounder`, `startupsByIndustry`, `startupsByStage`
- On `createStartup` → saves to DB → publishes a `StartupCreatedEvent` to RabbitMQ

### RabbitMQ Event: `StartupCreatedEvent`
Fields: `startupId`, `founderEmail`, `industry`, `fundingGoal`
Published to `startup.created.queue` via `StartupEventPublisher` using `RabbitTemplate.convertAndSend`.

### `RabbitMQConfig`
Declares the queue `startup.created.queue` with `durable = true`. Also configures `Jackson2JsonMessageConverter` so events are serialized as JSON.

---

## 11. Investment Service (`founderlink-investment-service`, port 6007)

### Entity: `Investment`
Fields: `id`, `startupName`, `founderEmail`, `investorEmail`, `investorName`, `amountOffered` (Double), `notes`, `status` (enum)

### `InvestmentStatus` (enum)
`PENDING`, `APPROVED`, `REJECTED`, `COMPLETED`

### Repository: `InvestmentRepository`
Custom queries: `findByInvestorEmail`, `findByFounderEmail`, `findByStartupName`, `findByStatus`

### Service: `InvestmentService`
- `createInvestment` — saves with status `PENDING` → publishes `InvestmentCreatedEvent` to RabbitMQ
- `approveInvestment(id)` — sets status to `APPROVED` → publishes `InvestmentApprovedEvent`
- `rejectInvestment(id)` — sets status to `REJECTED`
- Full cache strategy same pattern as other services

### RabbitMQ Events
- `InvestmentCreatedEvent` → `investment.created.queue`
- `InvestmentApprovedEvent` → `investment.approved.queue`
Both consumed by the Notification Service.

---

## 12. Team Service (`founderlink-team-service`, port 6008)

Two entities, two repositories, two flows.

### Entities
- **`TeamMember`** — `id`, `startupName`, `memberName`, `memberEmail`, `role`, `skills`, `experience`
- **`TeamInvitation`** — `id`, `startupName`, `memberEmail`, `role`, `status` (`InvitationStatus` enum)
- **`InvitationStatus`** (enum) — `PENDING`, `ACCEPTED`, `REJECTED`

### Service: `TeamMemberService`
- `inviteMember(InviteRequest)` — creates a `TeamInvitation` with status `PENDING`, evicts invitation cache
- `joinStartup(JoinRequest)` — validates invitation exists + email matches + still PENDING → marks invitation ACCEPTED → checks not already a member → creates `TeamMember` → publishes `TeamMemberAddedEvent` to RabbitMQ
- `deleteMember(id)` — deletes and evicts all related caches

### DTOs
- `InviteRequest` — `startupName`, `memberEmail`, `role`
- `JoinRequest` — `invitationId`, `memberEmail`, `memberName`, `skills`, `experience`
- `TeamMemberRequest` — generic update DTO

### RabbitMQ Event: `TeamMemberAddedEvent`
Fields: `startupName`, `memberName`, `memberEmail`, `role`
Published to `team.member.added.queue`. Consumed by the Notification Service.

---

## 13. Messaging Service (`founderlink-messaging-service`, port 6009)

Simple direct messaging — no RabbitMQ (messages are persisted to DB immediately).

### Entity: `Message`
Fields: `id`, `senderEmail`, `receiverEmail`, `subject`, `content`, `sentAt` (LocalDateTime, auto-set)

### Repository: `MessageRepository`
Custom queries:
- `findBySenderEmail(String)`
- `findByReceiverEmail(String)`
- `findBySenderEmailAndReceiverEmail(String, String)` — used for one-directional conversation fetch

### Service: `MessageService`
- `sendMessage(MessageRequest)` — saves message, sets `sentAt = LocalDateTime.now()`
- `getConversation(senderEmail, receiverEmail)` — returns messages in one direction (the frontend calls this twice for both directions and merges them)
- `getMessagesBySender` / `getMessagesByReceiver` — for building the contacts list

### Controller: `MessageController`
Endpoints:
- `POST /api/messages`
- `GET /api/messages/sender/{email}`
- `GET /api/messages/receiver/{email}`
- `GET /api/messages/conversation?senderEmail=&receiverEmail=`

---

## 14. Notification Service (`founderlink-notification-service`, port 6010)

The **sole RabbitMQ consumer**. Listens to events from Startup, Investment, and Team services and creates notifications in its own DB.

### Entity: `Notification`
Fields: `id`, `userEmail`, `title`, `message`, `type` (String), `read` (boolean, default false), `createdAt`

### Repository: `NotificationRepository`
Custom queries: `findByUserEmail`, `findByUserEmailAndReadFalse`

### Service: `NotificationService`
- `createNotification(NotificationRequest)` — saves a notification
- `getByEmail(email)` — fetch all notifications for a user
- `getUnreadByEmail(email)` — fetch only unread
- `markAsRead(id)` — sets `read = true`
- `deleteNotification(id)` — removes from DB

### RabbitMQ Listeners (`NotificationListener`)
Uses `@RabbitListener(queues = "...")` to consume messages:

| Queue | Event | Action |
|---|---|---|
| `startup.created.queue` | `StartupCreatedEvent` | Creates notification for the founder: "Your startup was listed!" |
| `investment.created.queue` | `InvestmentCreatedEvent` | Notifies the founder: "You received an investment offer" |
| `investment.approved.queue` | `InvestmentApprovedEvent` | Notifies the investor: "Your investment was approved" |
| `team.member.added.queue` | `TeamMemberAddedEvent` | Notifies the new member: "You joined a startup team" |

### `RabbitMQConfig` (in Notification Service)
Declares all four queues as durable, configures `Jackson2JsonMessageConverter` and `SimpleRabbitListenerContainerFactory` to deserialize JSON messages into Java event objects.

---

## 15. Common Patterns Across All Services

### `HeaderAuthFilter` (in every business service)
Each service has its own `OncePerRequestFilter` that:
1. Skips `/actuator` requests
2. First looks for `X-Authenticated-User` and `X-User-Role` headers (set by gateway) → builds `UsernamePasswordAuthenticationToken` with `SimpleGrantedAuthority`
3. Falls back to manually Base64-decoding the JWT payload and extracting `sub` and `role` fields using string parsing (no JJWT dependency in business services)
4. Puts the auth object into `SecurityContextHolder` so `@PreAuthorize` or `SecurityContextHolder.getContext().getAuthentication()` works

### `SecurityConfig` (in every business service)
- Disables CSRF (stateless REST API)
- Disables session creation (`STATELESS`)
- Permits all paths — auth is already enforced at the gateway
- Excludes `UserDetailsServiceAutoConfiguration` from `@SpringBootApplication` so Spring Security doesn't complain about missing `UserDetailsService`

### `GlobalExceptionHandler` (in every business service)
`@RestControllerAdvice` catching `RuntimeException` → returns `400 Bad Request` with `{ "error": "message" }`

### `CacheConfig` (in every business service)
`@EnableCaching` + `ConcurrentMapCacheManager` — purely in-memory, process-local cache. Cache names are declared per service.

### `OpenApiConfig` (in every business service)
`@OpenAPIDefinition` with service-specific title and description for Swagger docs.

### Logging
Every service uses SLF4J + Logback. The `loki-logback-appender` sends logs to Loki. Log statements use `log.info(...)` for key business events (created, updated, deleted) and `log.debug(...)` for lookups.

---

## 16. Auth Flow End-to-End

```
1. User POSTs /api/auth/login  →  Gateway (no JWT check, public path)
2. Gateway routes to Auth Service :6004
3. AuthService validates credentials, generates JWT (HS256, 24h) + RefreshToken (UUID, 7d)
4. Returns { token, refreshToken, email, fullName, role }

5. Subsequent requests include "Authorization: Bearer <token>"
6. Gateway's JwtAuthenticationFilter validates JWT signature
7. Extracts email + role, adds X-Authenticated-User and X-User-Role headers
8. Routes to the target service (e.g., Startup Service :6006)
9. Target service's HeaderAuthFilter reads those headers, populates SecurityContext
```

---

## 17. Event Flow (RabbitMQ)

```
Startup Service ──publishes──► startup.created.queue ──► Notification Service
                                                         creates Notification for founder

Investment Service ──publishes──► investment.created.queue ──► Notification Service
                                                               notifies founder of offer

Investment Service ──publishes──► investment.approved.queue ──► Notification Service
                                                                notifies investor of approval

Team Service ──publishes──► team.member.added.queue ──► Notification Service
                                                         notifies new member
```

All messages are JSON-serialized POJOs using `Jackson2JsonMessageConverter`. All queues are `durable=true` so messages survive a RabbitMQ restart.

---

## 18. Port Reference

| Container | Port | Purpose |
|---|---|---|
| MySQL | 3306 | Relational database |
| RabbitMQ | 5672 / 15672 | Message broker / Management UI |
| Zipkin | 9411 | Distributed tracing UI |
| SonarQube | 9000 | Code quality |
| Loki | 3100 | Log ingestion |
| Grafana | 3000 | Log dashboards |
| Config Server | 6001 | Centralized config |
| Eureka | 6002 | Service registry |
| API Gateway | 6003 | Frontend entry point |
| Auth Service | 6004 | Login / Register / JWT |
| User Service | 6005 | User profiles |
| Startup Service | 6006 | Startup CRUD |
| Investment Service | 6007 | Investment offers |
| Team Service | 6008 | Team members & invitations |
| Messaging Service | 6009 | Direct messages |
| Notification Service | 6010 | Notifications (RabbitMQ consumer) |

---

## 19. Complete File Map (non-test, non-target)

```
backend/
├── docker-compose.yml               # Orchestrates all 14 containers
├── run-sonar.bat                    # Runs SonarQube analysis for all services
├── loki/loki-config.yml             # Loki storage & server config
├── grafana/provisioning/            # Auto-provisions Loki as Grafana datasource
│
├── founderlink-config-server/       # Spring Cloud Config Server
│   └── src/main/resources/config/  # One .yml per service
│
├── founderlink-eureka-server/       # Spring Cloud Eureka Server
│
├── founderlink-api-gateway/
│   ├── filter/JwtAuthenticationFilter.java  # JWT validation, header injection
│   └── util/JwtUtil.java                    # JJWT wrapper
│
├── founderlink-auth-service/
│   ├── entity/User.java, Role.java, RefreshToken.java
│   ├── repository/UserRepository.java, RefreshTokenRepository.java
│   ├── security/JwtService.java, SecurityConfig.java, UserDetailsServiceImpl.java
│   ├── service/AuthService.java, RefreshTokenService.java
│   ├── controller/AuthController.java
│   └── dto/RegisterRequest, LoginRequest, AuthResponse
│
├── founderlink-user-service/
│   ├── entity/UserProfile.java
│   ├── repository/UserProfileRepository.java
│   ├── service/UserProfileService.java     # Full cache annotations
│   ├── controller/UserProfileController.java
│   ├── filter/HeaderAuthFilter.java
│   └── config/CacheConfig, SecurityConfig, OpenApiConfig
│
├── founderlink-startup-service/
│   ├── entity/Startup.java, FundingStage.java (enum)
│   ├── repository/StartupRepository.java
│   ├── service/StartupService.java          # Cache + RabbitMQ publish
│   ├── publisher/StartupEventPublisher.java
│   ├── event/StartupCreatedEvent.java
│   ├── controller/StartupController.java
│   └── config/CacheConfig, RabbitMQConfig, SecurityConfig, OpenApiConfig
│
├── founderlink-investment-service/
│   ├── entity/Investment.java, InvestmentStatus.java (enum)
│   ├── repository/InvestmentRepository.java
│   ├── service/InvestmentService.java
│   ├── publisher/InvestmentEventPublisher.java
│   ├── event/InvestmentCreatedEvent, InvestmentApprovedEvent
│   ├── controller/InvestmentController.java
│   └── config/...
│
├── founderlink-team-service/
│   ├── entity/TeamMember.java, TeamInvitation.java, InvitationStatus.java (enum)
│   ├── repository/TeamMemberRepository.java, TeamInvitationRepository.java
│   ├── service/TeamMemberService.java       # Invite + Join + Cache + Publish
│   ├── publisher/TeamEventPublisher.java
│   ├── event/TeamMemberAddedEvent.java
│   ├── dto/InviteRequest, JoinRequest, TeamMemberRequest
│   ├── controller/TeamMemberController.java
│   └── config/...
│
├── founderlink-messaging-service/
│   ├── entity/Message.java
│   ├── repository/MessageRepository.java
│   ├── service/MessageService.java
│   ├── controller/MessageController.java
│   └── config/...
│
└── founderlink-notification-service/
    ├── entity/Notification.java
    ├── repository/NotificationRepository.java
    ├── service/NotificationService.java
    ├── listener/NotificationListener.java    # @RabbitListener for all 4 queues
    ├── controller/NotificationController.java
    └── config/RabbitMQConfig (declares all 4 queues), SecurityConfig, OpenApiConfig
```
