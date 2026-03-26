package com.founderlink.apigateway;

import com.founderlink.apigateway.util.JwtUtil;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.security.Key;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for the API Gateway JwtUtil class.
 * Uses the actual public methods: extractUsername, extractRole, isTokenValid.
 */
class JwtUtilTest {

    private JwtUtil jwtUtil;

    private static final String SECRET =
            "founderlink-super-secret-key-that-is-at-least-256-bits-long-yes!";

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", SECRET);
    }

    private String buildToken(String email, String role, long expiryMs) {
        Key key = Keys.hmacShaKeyFor(SECRET.getBytes());
        return Jwts.builder()
                .setSubject(email)
                .claim("role", role)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + expiryMs))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    @Test
    void extractUsername_ReturnsCorrectSubject() {
        String token = buildToken("alice@founderlink.com", "ROLE_FOUNDER", 60_000);
        assertEquals("alice@founderlink.com", jwtUtil.extractUsername(token));
    }

    @Test
    void extractRole_ReturnsFounderRole() {
        String token = buildToken("alice@founderlink.com", "ROLE_FOUNDER", 60_000);
        assertEquals("ROLE_FOUNDER", jwtUtil.extractRole(token));
    }

    @Test
    void extractRole_ReturnsInvestorRole() {
        String token = buildToken("bob@investors.com", "ROLE_INVESTOR", 60_000);
        assertEquals("ROLE_INVESTOR", jwtUtil.extractRole(token));
    }

    @Test
    void extractRole_ReturnsAdminRole() {
        String token = buildToken("admin@founderlink.com", "ROLE_ADMIN", 60_000);
        assertEquals("ROLE_ADMIN", jwtUtil.extractRole(token));
    }

    @Test
    void isTokenValid_ReturnsTrueForValidToken() {
        String token = buildToken("alice@founderlink.com", "ROLE_FOUNDER", 60_000);
        assertTrue(jwtUtil.isTokenValid(token));
    }

    @Test
    void isTokenValid_ReturnsFalseForExpiredToken() {
        String token = buildToken("alice@founderlink.com", "ROLE_FOUNDER", -1);
        assertFalse(jwtUtil.isTokenValid(token));
    }

    @Test
    void isTokenValid_ReturnsFalseForTamperedToken() {
        String token = buildToken("alice@founderlink.com", "ROLE_FOUNDER", 60_000);
        String tampered = token.substring(0, token.lastIndexOf('.') + 1) + "tampered";
        assertFalse(jwtUtil.isTokenValid(tampered));
    }
}
