package com.medicalstore.service;

import com.medicalstore.dto.AuthResponse;
import com.medicalstore.dto.LoginRequest;
import com.medicalstore.dto.RegisterStoreRequest;
import com.medicalstore.entity.Store;
import com.medicalstore.entity.User;
import com.medicalstore.enums.Role;
import com.medicalstore.exception.BadRequestException;
import com.medicalstore.exception.UnauthorizedException;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.repository.UserRepository;
import com.medicalstore.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final StoreRepository storeRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Transactional
    public AuthResponse registerStore(RegisterStoreRequest request) {
        // Check if store name already exists
        if (storeRepository.existsByName(request.getStoreName())) {
            throw new BadRequestException("Store name already exists");
        }

        // Create store
        Store store = Store.builder()
                .name(request.getStoreName())
                .address(request.getAddress())
                .gstNumber(request.getGstNumber())
                .build();
        store = storeRepository.save(store);

        // Create admin user
        if (userRepository.existsByStoreIdAndUsername(store.getId(), request.getAdminUsername())) {
            throw new BadRequestException("Username already exists for this store");
        }

        User adminUser = User.builder()
                .store(store)
                .username(request.getAdminUsername())
                .passwordHash(passwordEncoder.encode(request.getAdminPassword()))
                .role(Role.ADMIN)
                .active(true)
                .build();
        adminUser = userRepository.save(adminUser);

        // Generate tokens
        String token = tokenProvider.generateToken(
                adminUser.getId(),
                store.getId(),
                adminUser.getUsername(),
                adminUser.getRole().name()
        );
        String refreshToken = tokenProvider.generateRefreshToken(adminUser.getId(), store.getId());

        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken)
                .userId(adminUser.getId())
                .storeId(store.getId())
                .username(adminUser.getUsername())
                .role(adminUser.getRole().name())
                .storeName(store.getName())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials"));

        if (!user.getActive()) {
            throw new UnauthorizedException("User account is inactive");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid credentials");
        }

        String token = tokenProvider.generateToken(
                user.getId(),
                user.getStore().getId(),
                user.getUsername(),
                user.getRole().name()
        );
        String refreshToken = tokenProvider.generateRefreshToken(user.getId(), user.getStore().getId());

        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken)
                .userId(user.getId())
                .storeId(user.getStore().getId())
                .username(user.getUsername())
                .role(user.getRole().name())
                .storeName(user.getStore().getName())
                .build();
    }
}

