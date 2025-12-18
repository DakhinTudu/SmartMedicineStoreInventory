package com.medicalstore.security;

import java.util.UUID;

public class UserPrincipal {
    private final UUID userId;
    private final UUID storeId;
    private final String username;
    private final String role;

    public UserPrincipal(UUID userId, UUID storeId, String username, String role) {
        this.userId = userId;
        this.storeId = storeId;
        this.username = username;
        this.role = role;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getStoreId() {
        return storeId;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }
}

