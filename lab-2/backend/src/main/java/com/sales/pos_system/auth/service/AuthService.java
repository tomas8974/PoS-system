package com.sales.pos_system.auth.service;

import com.sales.pos_system.auth.dto.LoginRequest;
import com.sales.pos_system.auth.dto.LoginResponse;

public interface AuthService {
    LoginResponse login(LoginRequest request);
}
