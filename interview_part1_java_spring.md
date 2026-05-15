# Interview Prep — Part 1: Java & Spring Boot

---

## 1. Java Streams — Sorting & Filtering

Streams let you process collections in a declarative pipeline. From your FounderLink code:

```java
// Filter PENDING investments then sort by amount descending
List<Investment> result = investments.stream()
    .filter(i -> i.getStatus() == InvestmentStatus.PENDING)
    .sorted(Comparator.comparingDouble(Investment::getAmountOffered).reversed())
    .collect(Collectors.toList());

// Map to emails only
List<String> emails = investments.stream()
    .map(Investment::getInvestorEmail)
    .distinct()
    .collect(Collectors.toList());

// Count approved investments
long approvedCount = investments.stream()
    .filter(i -> i.getStatus() == InvestmentStatus.APPROVED)
    .count();

// Group investments by status
Map<InvestmentStatus, List<Investment>> grouped = investments.stream()
    .collect(Collectors.groupingBy(Investment::getStatus));
```

**Key Stream operations:**

| Operation | Type | Description |
|---|---|---|
| `filter(Predicate)` | Intermediate | Keeps elements matching condition |
| `map(Function)` | Intermediate | Transforms each element |
| `sorted(Comparator)` | Intermediate | Sorts the stream |
| `distinct()` | Intermediate | Removes duplicates |
| `limit(n)` | Intermediate | Takes first n elements |
| `collect(Collector)` | Terminal | Produces result |
| `count()` | Terminal | Returns element count |
| `findFirst()` | Terminal | Returns first Optional |
| `anyMatch(Predicate)` | Terminal | Returns boolean |

---

## 2. Binary Search

Binary search works on **sorted arrays** in O(log n) time.

```java
// Using Java built-in
int[] arr = {2, 5, 8, 12, 16, 23, 38, 56};
int idx = Arrays.binarySearch(arr, 23); // returns 5

// Manual implementation
public static int binarySearch(int[] arr, int target) {
    int left = 0, right = arr.length - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2; // avoids overflow
        if (arr[mid] == target)  return mid;
        else if (arr[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1; // not found
}
```

---

## 3. Predicate (Functional Interface)

`Predicate<T>` takes one argument, returns `boolean`. Used heavily in stream `.filter()`.

```java
// Simple predicate
Predicate<Investment> isPending = i -> i.getStatus() == InvestmentStatus.PENDING;
Predicate<Investment> isHighValue = i -> i.getAmountOffered() > 1_000_000;

// Combining predicates
Predicate<Investment> pendingHighValue = isPending.and(isHighValue);
Predicate<Investment> pendingOrRejected = isPending.or(
    i -> i.getStatus() == InvestmentStatus.REJECTED
);
Predicate<Investment> notPending = isPending.negate();

// Usage in stream
List<Investment> filtered = investments.stream()
    .filter(pendingHighValue)
    .collect(Collectors.toList());
```

---

## 4. Functional Interfaces

A functional interface has **exactly one abstract method**. Can be used with lambdas.

```java
// 1. Predicate<T> — takes T, returns boolean
Predicate<String> isLong = s -> s.length() > 5;

// 2. Function<T, R> — takes T, returns R
Function<User, String> getName = user -> user.getFullName();
Function<String, Integer> strLen = String::length;
// Compose: apply getName then strLen
Function<User, Integer> nameLen = getName.andThen(strLen);

// 3. Consumer<T> — takes T, returns void
Consumer<Startup> print = s -> System.out.println(s.getStartupName());

// 4. Supplier<T> — takes nothing, returns T
Supplier<List<Investment>> emptyList = ArrayList::new;

// 5. BiFunction<T, U, R> — takes two args, returns R
BiFunction<String, Double, String> format =
    (name, amount) -> name + ": ₹" + amount;

// 6. UnaryOperator<T> — takes T, returns T
UnaryOperator<String> toUpper = String::toUpperCase;

// Custom functional interface
@FunctionalInterface
interface InvestmentValidator {
    boolean validate(Investment inv);
}
InvestmentValidator v = inv -> inv.getAmountOffered() > 0;
```

---

## 5. Default & Static Interface Methods

```java
public interface Auditable {

    // Abstract — must be implemented
    String getCreatedBy();

    // Default — has implementation, subclasses can override
    default String getAuditSummary() {
        return "Created by: " + getCreatedBy();
    }

    // Static — belongs to the interface, not instance
    static boolean isValidEmail(String email) {
        return email != null && email.contains("@");
    }
}

// Usage
public class Investment implements Auditable {
    private String founderEmail;

    @Override
    public String getCreatedBy() { return founderEmail; }

    // getAuditSummary() is inherited for free
}

// Static call — via interface name
boolean valid = Auditable.isValidEmail("founder@example.com");
```

**Why useful?**
- `default` — add new methods to interfaces without breaking all implementing classes
- `static` — utility/helper methods that logically belong to the interface

---

## 6. Reverse a String in Java

```java
// Method 1: StringBuilder (most common)
public static String reverse(String s) {
    return new StringBuilder(s).reverse().toString();
}

// Method 2: char array loop
public static String reverseManual(String s) {
    char[] chars = s.toCharArray();
    int left = 0, right = chars.length - 1;
    while (left < right) {
        char tmp = chars[left];
        chars[left++] = chars[right];
        chars[right--] = tmp;
    }
    return new String(chars);
}

// Method 3: Stream (reverse character order)
public static String reverseStream(String s) {
    return s.chars()
        .mapToObj(c -> String.valueOf((char) c))
        .reduce("", (a, b) -> b + a);
}

// Test
System.out.println(reverse("FounderLink")); // kniLredenuoF
```

---

## 7. SQL Self Join & Employee Query

### Display Employee ID and Designation
```sql
-- Simple query
SELECT employee_id, designation
FROM employees;

-- With department name joined
SELECT e.employee_id, e.full_name, e.designation, d.department_name
FROM employees e
JOIN departments d ON e.department_id = d.id;
```

### SQL Self Join (find employee and their manager)
```sql
-- employees table has: id, name, designation, manager_id (FK to same table)
SELECT
    e.employee_id     AS emp_id,
    e.full_name       AS employee_name,
    e.designation     AS designation,
    m.full_name       AS manager_name,
    m.designation     AS manager_designation
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.employee_id;
-- LEFT JOIN keeps employees who have no manager (CEO/top-level)
```

---

## 8. @Autowired & Spring Annotations

### @Autowired
Tells Spring to inject a dependency automatically.

```java
// Field injection (not recommended — hard to test)
@Autowired
private StartupRepository repository;

// Constructor injection (BEST PRACTICE — used in FounderLink)
@Service
public class StartupService {
    private final StartupRepository repository;
    private final StartupEventPublisher publisher;

    // Spring injects these automatically (no @Autowired needed in Spring Boot 4.3+)
    public StartupService(StartupRepository repository, StartupEventPublisher publisher) {
        this.repository = repository;
        this.publisher  = publisher;
    }
}

// Setter injection
@Autowired
public void setRepository(StartupRepository repo) { this.repository = repo; }
```

### Key Annotations Used in FounderLink

| Annotation | Used On | Purpose |
|---|---|---|
| `@SpringBootApplication` | Main class | Combines @Configuration + @EnableAutoConfiguration + @ComponentScan |
| `@RestController` | Class | @Controller + @ResponseBody — returns JSON |
| `@RequestMapping` | Class/Method | Base URL path |
| `@GetMapping` / `@PostMapping` / `@PutMapping` / `@DeleteMapping` | Method | HTTP method shortcuts |
| `@PathVariable` | Parameter | Extracts `{id}` from URL |
| `@RequestBody` | Parameter | Deserializes JSON body to object |
| `@RequestParam` | Parameter | Extracts query string `?email=...` |
| `@Service` | Class | Marks as business logic bean |
| `@Repository` | Interface | Marks as data access bean |
| `@Component` | Class | Generic Spring bean |
| `@Configuration` | Class | Contains `@Bean` definitions |
| `@Bean` | Method | Declares a Spring-managed bean |
| `@EnableCaching` | Config class | Activates Spring's cache abstraction |
| `@Cacheable` | Method | Returns cached result if present |
| `@CacheEvict` | Method | Removes cache entry after method runs |
| `@CachePut` | Method | Always runs, updates cache |
| `@Caching` | Method | Groups multiple cache annotations |
| `@Value("${...}")` | Field | Injects a config property |
| `@Entity` | Class | JPA-managed database table |
| `@Table` | Class | Specifies table name |
| `@Id` | Field | Primary key |
| `@GeneratedValue` | Field | Auto-increment strategy |
| `@Column` | Field | Column mapping options |
| `@Enumerated(EnumType.STRING)` | Field | Stores enum as String in DB |
| `@RabbitListener` | Method | Listens to a RabbitMQ queue |
| `@Transactional` | Method/Class | Wraps in DB transaction |
| `@ExtendWith(MockitoExtension.class)` | Test class | Activates Mockito |
| `@Mock` | Test field | Creates a mock object |
| `@InjectMocks` | Test field | Creates real object, injects mocks |
| `@Test` | Test method | Marks a JUnit 5 test |
| `@Disabled` | Test method/class | Skips the test |
| `@BeforeEach` | Test method | Runs before each test |

---

## 9. Bean Lifecycle

A Spring Bean goes through these phases:

```
1. Instantiation      — Spring calls constructor
2. Populate Properties — @Autowired / constructor injection
3. BeanNameAware      — setBeanName() called
4. BeanFactoryAware   — setBeanFactory() called
5. @PostConstruct     — initialization method runs
6. Ready to use       ← normal app execution
7. @PreDestroy        — cleanup method runs (on shutdown)
8. Destroy            — bean is garbage collected
```

```java
@Service
public class NotificationService {

    @PostConstruct
    public void init() {
        // Runs after all dependencies injected
        System.out.println("NotificationService initialized");
    }

    @PreDestroy
    public void cleanup() {
        // Runs before Spring removes this bean
        System.out.println("NotificationService shutting down");
    }
}
```

### Types of Beans (Scope)

| Scope | Annotation | Instances |
|---|---|---|
| **Singleton** (default) | `@Scope("singleton")` | One per Spring context |
| **Prototype** | `@Scope("prototype")` | New instance per injection |
| **Request** | `@Scope("request")` | One per HTTP request |
| **Session** | `@Scope("session")` | One per HTTP session |

In FounderLink, **all beans are Singleton** (the default) — one `StartupService`, one `InvestmentService`, etc.

---

## 10. JPA Repository

`JpaRepository<Entity, ID>` is a Spring Data interface that provides CRUD operations out of the box — no SQL needed.

### Built-in methods you get for free:
```java
repository.findAll()           // SELECT * FROM table
repository.findById(id)        // SELECT ... WHERE id = ?
repository.save(entity)        // INSERT or UPDATE
repository.delete(entity)      // DELETE
repository.count()             // SELECT COUNT(*)
repository.existsById(id)      // SELECT 1 WHERE id = ?
```

### Custom methods (Spring Data derives SQL from method name):
```java
public interface StartupRepository extends JpaRepository<Startup, Long> {

    // SELECT * FROM startups WHERE founder_email = ?
    List<Startup> findByFounderEmail(String founderEmail);

    // SELECT * FROM startups WHERE industry = ?
    List<Startup> findByIndustry(String industry);

    // SELECT * FROM startups WHERE funding_stage = ?
    List<Startup> findByFundingStage(FundingStage stage);

    // SELECT * FROM startups WHERE startup_name = ?
    Optional<Startup> findByStartupName(String startupName);

    // Custom JPQL query
    @Query("SELECT s FROM Startup s WHERE s.fundingGoal > :amount")
    List<Startup> findByFundingGoalGreaterThan(@Param("amount") Double amount);

    // Native SQL
    @Query(value = "SELECT * FROM startups WHERE location = ?1", nativeQuery = true)
    List<Startup> findByLocationNative(String location);
}
```

**From FounderLink:**
```java
// InvestmentRepository
List<Investment> findByInvestorEmail(String investorEmail);
List<Investment> findByFounderEmail(String founderEmail);
List<Investment> findByStartupName(String startupName);
List<Investment> findByStatus(InvestmentStatus status);

// MessageRepository
List<Message> findBySenderEmailAndReceiverEmail(String senderEmail, String receiverEmail);

// TeamInvitationRepository
List<TeamInvitation> findByMemberEmail(String memberEmail);
List<TeamInvitation> findByStatus(InvitationStatus status);

// UserProfileRepository
Optional<UserProfile> findByEmail(String email);
boolean existsByEmail(String email);
```

---

## 11. JWT — Authentication vs Authorization

### Authentication = "Who are you?"
Happens at login. AuthService verifies credentials and issues a JWT.

```java
// JwtService.java (Auth Service)
public String generateToken(User user) {
    return Jwts.builder()
        .setSubject(user.getEmail())           // WHO: email in "sub"
        .claim("role", user.getRole().name())  // WHAT ROLE
        .setIssuedAt(new Date())
        .setExpiration(new Date(System.currentTimeMillis() + expiration))
        .signWith(getSignKey(), SignatureAlgorithm.HS256) // SIGNED with secret
        .compact();
}
```

### Authorization = "What are you allowed to do?"
Happens on every subsequent request at the API Gateway.

```java
// JwtAuthenticationFilter.java (API Gateway)
// 1. Validate token
if (!jwtUtil.isTokenValid(token)) {
    exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
    return exchange.getResponse().setComplete();
}
// 2. Extract identity
String username = jwtUtil.extractUsername(token); // email
String role     = jwtUtil.extractRole(token);     // e.g. ROLE_FOUNDER

// 3. Forward to service with identity headers
ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
    .header("X-Authenticated-User", username)
    .header("X-User-Role", role)
    .build();
```

### JWT Structure
A JWT has 3 Base64-encoded parts separated by `.`:
```
Header.Payload.Signature
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzdW1pdEBleGFtcGxlLmNvbSIsInJvbGUiOiJST0xFX0ZPVU5ERVIifQ.xyz
```
- **Header**: `{"alg":"HS256","typ":"JWT"}`
- **Payload**: `{"sub":"sumit@example.com","role":"ROLE_FOUNDER","iat":...,"exp":...}`
- **Signature**: HMAC-SHA256(header + "." + payload, secret)

---

## 12. Spring Boot Services Used in FounderLink

| Technology | Spring Starter | Purpose |
|---|---|---|
| Web MVC | `spring-boot-starter-web` | REST controllers |
| Spring Data JPA | `spring-boot-starter-data-jpa` | ORM & repositories |
| Spring Security | `spring-boot-starter-security` | Auth filter, SecurityContext |
| Spring Cloud Gateway | `spring-cloud-starter-gateway` | API Gateway (reactive) |
| Eureka Client | `spring-cloud-starter-netflix-eureka-client` | Service discovery |
| Eureka Server | `spring-cloud-starter-netflix-eureka-server` | Service registry |
| Config Client | `spring-cloud-starter-config` | Centralized config |
| Config Server | `spring-cloud-config-server` | Serves config files |
| Spring AMQP | `spring-boot-starter-amqp` | RabbitMQ messaging |
| Spring Cache | `spring-boot-starter-cache` | `@Cacheable` etc. |
| Actuator | `spring-boot-starter-actuator` | Health, metrics endpoints |
| SpringDoc OpenAPI | `springdoc-openapi-starter-*` | Swagger UI |
| Micrometer Tracing | `micrometer-tracing-bridge-brave` | Distributed tracing |
| Zipkin Reporter | `zipkin-reporter-brave` | Sends traces to Zipkin |
| Loki Logback | `loki-logback-appender` | Push logs to Loki |
| JJWT | `jjwt-api/impl/jackson` | JWT generation & parsing |
| MySQL Driver | `mysql-connector-j` | DB connectivity |
| JUnit 5 | `spring-boot-starter-test` | Unit testing |
| Mockito | (included in test starter) | Mocking |
| JaCoCo | `jacoco-maven-plugin` | Code coverage |
| SonarQube | `sonar-maven-plugin` | Code quality |

---

## 13. JUnit Testing & @Disabled

### From FounderLink's `AuthServiceTest.java`:

```java
@ExtendWith(MockitoExtension.class)  // Activates Mockito
class AuthServiceTest {

    @Mock private UserRepository userRepository;        // Fake repo
    @Mock private PasswordEncoder passwordEncoder;       // Fake encoder
    @Mock private JwtService jwtService;                // Fake JWT
    @Mock private RefreshTokenService refreshTokenService;

    @InjectMocks
    private AuthService authService;  // Real class, with mocks injected

    private User mockUser;

    @BeforeEach  // Runs before each test
    void setUp() {
        mockUser = new User();
        mockUser.setEmail("sumit.gupta@founderlink.com");
        mockUser.setPassword("encoded_password");
        mockUser.setRole(Role.ROLE_FOUNDER);
    }

    @Test
    void register_Success() {
        // Arrange
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("encoded_password");
        when(userRepository.save(any(User.class))).thenReturn(mockUser);
        when(jwtService.generateToken(any())).thenReturn("jwt-token");

        RegisterRequest req = new RegisterRequest();
        req.setEmail("sumit.gupta@founderlink.com");
        req.setPassword("Sumit@1234");
        req.setRole(Role.ROLE_FOUNDER);

        // Act
        AuthResponse response = authService.register(req);

        // Assert
        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());
        verify(userRepository).save(any(User.class)); // was save() called?
    }

    @Test
    void register_ThrowsException_WhenEmailAlreadyExists() {
        when(userRepository.existsByEmail(anyString())).thenReturn(true);

        RegisterRequest req = new RegisterRequest();
        req.setEmail("sumit.gupta@founderlink.com");

        RuntimeException ex = assertThrows(RuntimeException.class,
            () -> authService.register(req));
        assertEquals("Email already registered", ex.getMessage());
        verify(userRepository, never()).save(any()); // save() must NOT be called
    }

    @Test
    @Disabled("Skipping until refresh token flow is finalized")
    void refresh_EdgeCase() {
        // This test is skipped — @Disabled on method
    }
}

@Disabled("Entire class skipped — integration tests need DB")
class InvestmentIntegrationTest {
    // All tests in this class are skipped
}
```

---

## 14. Pagination in Spring Boot

```java
// 1. Repository — extend PagingAndSortingRepository or JpaRepository (includes it)
public interface StartupRepository extends JpaRepository<Startup, Long> {
    Page<Startup> findByIndustry(String industry, Pageable pageable);
}

// 2. Service
public Page<Startup> getStartupsPaged(int page, int size, String sortBy) {
    Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy).ascending());
    return repository.findAll(pageable);
}

// 3. Controller
@GetMapping
public ResponseEntity<Page<Startup>> getAll(
    @RequestParam(defaultValue = "0")  int page,
    @RequestParam(defaultValue = "10") int size,
    @RequestParam(defaultValue = "id") String sortBy
) {
    return ResponseEntity.ok(startupService.getStartupsPaged(page, size, sortBy));
}
```

**Response structure:**
```json
{
  "content": [ {...}, {...} ],
  "totalElements": 50,
  "totalPages": 5,
  "size": 10,
  "number": 0,
  "first": true,
  "last": false
}
```

---

## 15. Validation in Spring Boot

**Where used in FounderLink:** The DTOs (request objects) are the right place. Currently FounderLink does manual validation (`if (!form.startupName || ...)`) but the Spring way is:

```java
// 1. Add to pom.xml
// <dependency>spring-boot-starter-validation</dependency>

// 2. Annotate DTO fields
public class StartupRequest {

    @NotBlank(message = "Startup name is required")
    @Size(min = 2, max = 100, message = "Name must be 2-100 chars")
    private String startupName;

    @NotBlank(message = "Industry is required")
    private String industry;

    @NotNull(message = "Funding stage is required")
    private FundingStage fundingStage;

    @NotBlank(message = "Description is required")
    private String description;

    @Email(message = "Invalid founder email")
    @NotBlank
    private String founderEmail;

    @Positive(message = "Funding goal must be positive")
    @NotNull
    private Double fundingGoal;
}

// 3. Use @Valid in controller
@PostMapping
public ResponseEntity<Startup> create(@Valid @RequestBody StartupRequest req) {
    return ResponseEntity.ok(startupService.createStartup(req));
}

// 4. Handle validation errors globally
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(
            MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors()
            .forEach(e -> errors.put(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.badRequest().body(errors);
    }
}
```

**Common validation annotations:**

| Annotation | Validates |
|---|---|
| `@NotNull` | Not null |
| `@NotBlank` | Not null, not empty, not whitespace |
| `@NotEmpty` | Not null, not empty |
| `@Size(min,max)` | String/collection length |
| `@Min(value)` | Numeric minimum |
| `@Max(value)` | Numeric maximum |
| `@Positive` | > 0 |
| `@Email` | Valid email format |
| `@Pattern(regexp)` | Regex match |
| `@Future` | Date in the future |
| `@Past` | Date in the past |
