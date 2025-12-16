package com.sales.pos_system.config;

import com.sales.pos_system.common.enums.UserRole;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtTokenProvider {

    private final SecretKey secretKey;
    private final long accessTokenValidityMs;
    private final long refreshTokenValidityMs;

    public JwtTokenProvider(
            @Value("${jwt.secret:defaultSecretKeyForDevelopmentThatShouldBeChangedInProduction123456}") String secret,
            @Value("${jwt.access-token-validity-ms:3600000}") long accessTokenValidityMs,
            @Value("${jwt.refresh-token-validity-ms:86400000}") long refreshTokenValidityMs) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenValidityMs = accessTokenValidityMs;
        this.refreshTokenValidityMs = refreshTokenValidityMs;
    }

    /**
     * Generate access token with isSuperAdmin claim.
     */
    public String generateAccessToken(UUID userId, String email, UserRole role, UUID merchantId, boolean isSuperAdmin) {
        var now = new Date();
        var expiry = new Date(now.getTime() + accessTokenValidityMs);

        var builder = Jwts.builder()
                .subject(userId.toString())
                .claim("email", email)
                .claim("role", role.name())
                .claim("isSuperAdmin", isSuperAdmin)
                .issuedAt(now)
                .expiration(expiry);

        // merchantId may be null for admins
        if (merchantId != null) {
            builder.claim("merchantId", merchantId.toString());
        }

        return builder.signWith(secretKey).compact();
    }

    /**
     * @deprecated Use generateAccessToken with isSuperAdmin parameter.
     * Kept for backwards compatibility.
     */
    @Deprecated
    public String generateAccessToken(UUID userId, String email, UserRole role, UUID merchantId) {
        return generateAccessToken(userId, email, role, merchantId, false);
    }

    public String generateRefreshToken(UUID userId) {
        var now = new Date();
        var expiry = new Date(now.getTime() + refreshTokenValidityMs);

        return Jwts.builder()
                .subject(userId.toString())
                .claim("type", "refresh")
                .issuedAt(now)
                .expiration(expiry)
                .signWith(secretKey)
                .compact();
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public Claims getClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public UUID getUserId(String token) {
        return UUID.fromString(getClaims(token).getSubject());
    }

    public String getEmail(String token) {
        return getClaims(token).get("email", String.class);
    }

    public UserRole getRole(String token) {
        return UserRole.valueOf(getClaims(token).get("role", String.class));
    }

    public UUID getMerchantId(String token) {
        var merchantId = getClaims(token).get("merchantId", String.class);
        return merchantId != null ? UUID.fromString(merchantId) : null;
    }

    public boolean isRefreshToken(String token) {
        var type = getClaims(token).get("type", String.class);
        return "refresh".equals(type);
    }

    /**
     * Get isSuperAdmin claim from token.
     */
    public boolean isSuperAdmin(String token) {
        Boolean isSuperAdmin = getClaims(token).get("isSuperAdmin", Boolean.class);
        return isSuperAdmin != null && isSuperAdmin;
    }
}
