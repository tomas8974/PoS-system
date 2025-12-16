package com.sales.pos_system.auth.service.impl;

import com.sales.pos_system.auth.dto.LoginRequest;
import com.sales.pos_system.auth.dto.LoginResponse;
import com.sales.pos_system.auth.dto.RefreshTokenRequest;
import com.sales.pos_system.auth.service.AuthService;
import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.config.JwtTokenProvider;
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

    @Override
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "No account found with this username"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid password");
        }

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User account is not active");
        }

        var accessToken = jwtTokenProvider.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getMerchant().getId()
        );
        var refreshToken = jwtTokenProvider.generateRefreshToken(user.getId());

        // Admins don't have employee_type
        EmployeeType employeeType = (user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.SUPER_ADMIN)
                ? null
                : user.getEmployeeType();

        return LoginResponse.builder()
                .id(user.getId())
                .merchantId(user.getMerchant().getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .employeeType(employeeType)
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .message("Login successful")
                .build();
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

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User account is not active");
        }

        var newAccessToken = jwtTokenProvider.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getMerchant().getId()
        );
        var newRefreshToken = jwtTokenProvider.generateRefreshToken(user.getId());

        // Admins don't have employee_type
        EmployeeType employeeTypeRefresh = (user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.SUPER_ADMIN)
                ? null
                : user.getEmployeeType();

        return LoginResponse.builder()
                .id(user.getId())
                .merchantId(user.getMerchant().getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .employeeType(employeeTypeRefresh)
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .message("Token refreshed successfully")
                .build();
    }
}
