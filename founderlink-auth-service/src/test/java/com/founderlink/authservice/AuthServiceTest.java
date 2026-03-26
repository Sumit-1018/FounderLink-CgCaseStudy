package com.founderlink.authservice;

import com.founderlink.authservice.dto.AuthResponse;
import com.founderlink.authservice.dto.LoginRequest;
import com.founderlink.authservice.dto.RegisterRequest;
import com.founderlink.authservice.entity.RefreshToken;
import com.founderlink.authservice.entity.Role;
import com.founderlink.authservice.entity.User;
import com.founderlink.authservice.repository.UserRepository;
import com.founderlink.authservice.security.JwtService;
import com.founderlink.authservice.service.AuthService;
import com.founderlink.authservice.service.RefreshTokenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtService jwtService;
    @Mock private RefreshTokenService refreshTokenService;

    @InjectMocks
    private AuthService authService;

    private User mockUser;
    private RefreshToken mockRefreshToken;

    @BeforeEach
    void setUp() {
        mockUser = new User();
        mockUser.setFullName("Alice Sharma");
        mockUser.setEmail("alice@founderlink.com");
        mockUser.setPassword("encoded_password");
        mockUser.setRole(Role.ROLE_FOUNDER);

        mockRefreshToken = new RefreshToken();
        mockRefreshToken.setToken("refresh-token-abc");
        mockRefreshToken.setUser(mockUser);
    }

    // ── REGISTER ────────────────────────────────────────────────────────────

    @Test
    void register_Success() {
        RegisterRequest request = new RegisterRequest();
        request.setFullName("Alice Sharma");
        request.setEmail("alice@founderlink.com");
        request.setPassword("password123");
        request.setRole(Role.ROLE_FOUNDER);

        when(userRepository.existsByEmail("alice@founderlink.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("encoded_password");
        when(userRepository.save(any(User.class))).thenReturn(mockUser);
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token");
        when(refreshTokenService.createRefreshToken(any(User.class))).thenReturn(mockRefreshToken);

        AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());
        assertEquals("refresh-token-abc", response.getRefreshToken());
        assertEquals("User registered successfully", response.getMessage());
        assertEquals("alice@founderlink.com", response.getEmail());
        assertEquals("ROLE_FOUNDER", response.getRole());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_ThrowsException_WhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest();
        request.setEmail("alice@founderlink.com");

        when(userRepository.existsByEmail("alice@founderlink.com")).thenReturn(true);

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> authService.register(request));
        assertEquals("Email already registered", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    // ── LOGIN ────────────────────────────────────────────────────────────────

    @Test
    void login_Success() {
        LoginRequest request = new LoginRequest();
        request.setEmail("alice@founderlink.com");
        request.setPassword("password123");

        when(userRepository.findByEmail("alice@founderlink.com"))
                .thenReturn(Optional.of(mockUser));
        when(passwordEncoder.matches("password123", "encoded_password")).thenReturn(true);
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token");
        when(refreshTokenService.createRefreshToken(any(User.class))).thenReturn(mockRefreshToken);

        AuthResponse response = authService.login(request);

        assertNotNull(response);
        assertEquals("Login successful", response.getMessage());
        assertEquals("alice@founderlink.com", response.getEmail());
    }

    @Test
    void login_ThrowsException_WhenUserNotFound() {
        LoginRequest request = new LoginRequest();
        request.setEmail("unknown@founderlink.com");
        request.setPassword("password123");

        when(userRepository.findByEmail("unknown@founderlink.com"))
                .thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> authService.login(request));
        assertEquals("Invalid email or password", ex.getMessage());
    }

    @Test
    void login_ThrowsException_WhenPasswordDoesNotMatch() {
        LoginRequest request = new LoginRequest();
        request.setEmail("alice@founderlink.com");
        request.setPassword("wrong_password");

        when(userRepository.findByEmail("alice@founderlink.com"))
                .thenReturn(Optional.of(mockUser));
        when(passwordEncoder.matches("wrong_password", "encoded_password")).thenReturn(false);

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> authService.login(request));
        assertEquals("Invalid email or password", ex.getMessage());
    }

    // ── REFRESH ──────────────────────────────────────────────────────────────

    @Test
    void refresh_Success() {
        when(refreshTokenService.findByToken("refresh-token-abc")).thenReturn(mockRefreshToken);
        doNothing().when(refreshTokenService).verifyExpiration(mockRefreshToken);
        when(jwtService.generateToken(mockUser)).thenReturn("new-jwt-token");

        AuthResponse response = authService.refresh("refresh-token-abc");

        assertNotNull(response);
        assertEquals("new-jwt-token", response.getToken());
        assertEquals("Token refreshed", response.getMessage());
    }
}
