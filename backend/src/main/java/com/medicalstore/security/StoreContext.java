package com.medicalstore.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class StoreContext {
    
    public UUID getCurrentStoreId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException("User not authenticated");
        }
        
        if (authentication.getPrincipal() instanceof UserPrincipal principal) {
            return principal.getStoreId();
        }
        
        throw new IllegalStateException("Unable to determine store ID");
    }

    public UUID getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException("User not authenticated");
        }
        
        if (authentication.getPrincipal() instanceof UserPrincipal principal) {
            return principal.getUserId();
        }
        
        throw new IllegalStateException("Unable to determine user ID");
    }
}

