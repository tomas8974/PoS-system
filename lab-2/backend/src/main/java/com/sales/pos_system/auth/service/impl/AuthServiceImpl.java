package com.sales.pos_system.auth.service.impl;

import com.sales.pos_system.auth.dto.LoginRequest;
import com.sales.pos_system.auth.dto.LoginResponse;
import com.sales.pos_system.auth.dto.RefreshTokenRequest;
import com.sales.pos_system.auth.dto.RegisterRequest;
import com.sales.pos_system.auth.service.AuthService;
import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.config.JwtTokenProvider;
import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final MerchantService merchantService;
    private final MerchantRepository merchantRepository;

    @Override
    public LoginResponse login(LoginRequest request) {
        // Support login by email OR username
        User user = userRepository.findByEmailOrUsername(request.getEmail())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "No account found with this username"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid password");
        }

        // Use effective status (from role-specific entity if available)
        if (user.getEffectiveStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User account is not active");
        }

        // Get merchant ID (may be null for admins)
        UUID merchantId = user.getEffectiveMerchant() != null
                ? user.getEffectiveMerchant().getId()
                : (user.getMerchant() != null ? user.getMerchant().getId() : null);

        var accessToken = jwtTokenProvider.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                merchantId,
                user.isSuperAdmin()  // Pass isSuperAdmin to token
        );
        var refreshToken = jwtTokenProvider.generateRefreshToken(user.getId());

        // Get employee type from role-specific entity or legacy field
        EmployeeType employeeType = getEmployeeType(user);

        return LoginResponse.builder()
                .id(user.getId())
                .merchantId(merchantId)
                .email(user.getEmail())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(user.getRole())
                .employeeType(employeeType)
                .isSuperAdmin(user.isSuperAdmin())
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .message("Login successful")
                .build();
    }

    /**
     * Get employee type from role-specific entity or legacy field.
     */
    private EmployeeType getEmployeeType(User user) {
        if (user.getRole() == UserRole.ADMIN || user.isSuperAdmin()) {
            return null;
        }
        // Try to get from Employee entity first
        if (user.getEmployee() != null) {
            return user.getEmployee().getServiceRole();
        }
        // Fall back to legacy field
        return user.getEmployeeType();
    }

    @Override
    public LoginResponse refreshToken(RefreshTokenRequest request) {
        var token = request.getRefreshToken();

        if (!jwtTokenProvider.validateToken(token)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
        }

        if (!jwtTokenProvider.isRefreshToken(token)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token type");
        }

        UUID userId = jwtTokenProvider.getUserId(token);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User not found"));

        // Use effective status (from role-specific entity if available)
        if (user.getEffectiveStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User account is not active");
        }

        // Get merchant ID (may be null for admins)
        UUID merchantId = user.getEffectiveMerchant() != null
                ? user.getEffectiveMerchant().getId()
                : (user.getMerchant() != null ? user.getMerchant().getId() : null);

        var newAccessToken = jwtTokenProvider.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                merchantId,
                user.isSuperAdmin()
        );
        var newRefreshToken = jwtTokenProvider.generateRefreshToken(user.getId());

        // Get employee type from role-specific entity or legacy field
        EmployeeType employeeType = getEmployeeType(user);

        return LoginResponse.builder()
                .id(user.getId())
                .merchantId(merchantId)
                .email(user.getEmail())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(user.getRole())
                .employeeType(employeeType)
                .isSuperAdmin(user.isSuperAdmin())
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .message("Token refreshed successfully")
                .build();
    }

    @Override
    public LoginResponse register(RegisterRequest request) {

        // Check email uniqueness
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email is already registered");
        }

        // Check username uniqueness
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Username is already taken");
        }

        // Create first merchant for user
        Merchant merchant = merchantService.createMerchant(MerchantCreateRequest.builder()
                .name(request.getUsername() + "'s Business")
                .email(request.getEmail())
                .build());

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(UserRole.ADMIN)
                .status(UserStatus.ACTIVE)
                .fullName(request.getUsername())
                .merchant(merchant)
                .build();

        User savedUser = userRepository.save(user);
        merchant.setOwnerUserId(savedUser.getId());
        merchantRepository.save(merchant);

        var accessToken = jwtTokenProvider.generateAccessToken(
                savedUser.getId(),
                savedUser.getEmail(),
                savedUser.getRole(),
                savedUser.getMerchant().getId(),
                savedUser.isSuperAdmin()
        );

        var refreshToken = jwtTokenProvider.generateRefreshToken(savedUser.getId());

        return LoginResponse.builder()
                .id(savedUser.getId())
                .merchantId(savedUser.getMerchant().getId())
                .email(savedUser.getEmail())
                .username(savedUser.getUsername())
                .fullName(savedUser.getFullName())
                .role(savedUser.getRole())
                .employeeType(null)
                .isSuperAdmin(false)
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .message("Business owner registered successfully")
                .build();
    }
}
