package com.sales.pos_system.auth.service;

import com.sales.pos_system.auth.dto.LoginRequest;
import com.sales.pos_system.auth.dto.LoginResponse;
import com.sales.pos_system.auth.dto.RefreshTokenRequest;
import com.sales.pos_system.auth.dto.RegisterRequest;

public interface AuthService {
    LoginResponse login(LoginRequest request);

    LoginResponse refreshToken(RefreshTokenRequest request);

    LoginResponse register(RegisterRequest request);
}
