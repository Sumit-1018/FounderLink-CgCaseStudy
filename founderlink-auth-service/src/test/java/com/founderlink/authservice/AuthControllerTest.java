package com.founderlink.authservice;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.founderlink.authservice.controller.AuthController;
import com.founderlink.authservice.dto.AuthResponse;
import com.founderlink.authservice.dto.LoginRequest;
import com.founderlink.authservice.dto.RegisterRequest;
import com.founderlink.authservice.entity.Role;
import com.founderlink.authservice.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
class AuthControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @MockBean  private AuthService authService;

    private AuthResponse buildResponse(String msg) {
        AuthResponse response = new AuthResponse();
        response.setToken("jwt-token");
        response.setRefreshToken("refresh-token");
        response.setEmail("alice@founderlink.com");
        response.setRole("ROLE_FOUNDER");
        response.setMessage(msg);
        return response;
    }

    // ── Register ──────────────────────────────────────────────────────────

    @Test
    void register_ValidRequest_Returns200() throws Exception {
        RegisterRequest req = new RegisterRequest();
        req.setFullName("Alice Sharma");
        req.setEmail("alice@founderlink.com");
        req.setPassword("password123");
        req.setRole(Role.ROLE_FOUNDER);

        when(authService.register(any())).thenReturn(buildResponse("User registered successfully"));

        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.email").value("alice@founderlink.com"))
                .andExpect(jsonPath("$.role").value("ROLE_FOUNDER"));
    }

    @Test
    void register_MissingFullName_Returns400() throws Exception {
        RegisterRequest req = new RegisterRequest();
        // fullName intentionally omitted
        req.setEmail("alice@founderlink.com");
        req.setPassword("password123");
        req.setRole(Role.ROLE_FOUNDER);

        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void register_InvalidEmail_Returns400() throws Exception {
        RegisterRequest req = new RegisterRequest();
        req.setFullName("Alice");
        req.setEmail("not-an-email");
        req.setPassword("password123");
        req.setRole(Role.ROLE_FOUNDER);

        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    // ── Login ─────────────────────────────────────────────────────────────

    @Test
    void login_ValidCredentials_Returns200() throws Exception {
        LoginRequest req = new LoginRequest();
        req.setEmail("alice@founderlink.com");
        req.setPassword("password123");

        when(authService.login(any())).thenReturn(buildResponse("Login successful"));

        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Login successful"));
    }

    // ── Refresh ───────────────────────────────────────────────────────────

    @Test
    void refresh_ValidToken_Returns200() throws Exception {
        when(authService.refresh(anyString())).thenReturn(buildResponse("Token refreshed"));

        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"some-refresh-token\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Token refreshed"));
    }
}
