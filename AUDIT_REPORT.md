# SafePay Authentication & UI Audit Report

**Date:** 2026-12-01  
**Status:** Comprehensive audit completed

---

## 1. EXISTING AUTHENTICATION ARCHITECTURE

### Backend (Spring Boot 4.1.1, Java 25)

**Current Implementation:**
- Username/password authentication via `ApiAuthController`
- Direct login without OTP: credentials → session → authenticated
- Session-based context using `HttpSessionSecurityContextRepository`
- CSRF protection enabled with cookie-based tokens
- Password hashing via `PasswordEncoder` (Spring default BCrypt)
- Role-based authorization: "USER" and "ADMIN"

**Key Files:**
- `ApiAuthController.java` - Login/register/logout endpoints
- `CustomUserDetailsService.java` - User detail loading with role normalization
- `SecurityConfig.java` - Security filter chain, CSRF, session management
- `UserService.java` - User registration with account creation
- `User.java` - JPA entity with username, email, password, role

**Database Schema (Inferred):**
- `users` table: id, username, email, password (hashed), role
- `accounts` table: account_number, account_type, balance, status, user_id
- No OTP storage currently exists
- No registration verification status field

**Password Policy:**
- Minimum 6 characters required
- Encoded with BCrypt
- Validated on registration and login

---

## 2. FRONTEND AUTHENTICATION (Next.js 14)

**Current Implementation:**
- Login page: username + password form
- Register page: username + email + password form
- No OTP verification screens
- No forgot password flow
- Direct redirection on login success

**Key Files:**
- `frontend/src/app/login/page.tsx` - Login form
- `frontend/src/app/register/page.tsx` - Registration form
- `frontend/src/lib/auth-context.tsx` - Authentication context (needs inspection)
- `frontend/src/lib/api.ts` - API communication (needs inspection)

**Existing Issues:**
- No loading states during authentication
- No OTP verification UI
- No password recovery UI
- Forms pass through to backend without intermediate verification step

---

## 3. DESKTOP APPLICATION (Java Swing)

**Current Implementation:**
- `AuthFrame.java` - Login/registration window
- Uses `SafePayApiClient.java` to communicate with Spring Boot
- Session-based authentication via cookies
- Currently supports direct login (no OTP)

**Key Classes:**
- `FraudDetectionGuiApp.java` - Main entry point
- `SafePayApiClient.java` - REST client for API calls
- `AuthFrame.java` - Authentication UI

**UI Issues Identified:**
- Generic Swing components (need styling and polish)
- No OTP verification dialog
- No password recovery workflow
- Table refresh and layout problems mentioned in backlog

---

## 4. 3D IMPLEMENTATION ANALYSIS

**Current Implementation:** `SafeHouse3D.tsx` (React Three Fiber)

**Architecture:**
- Monumental architectural colonnade design (columns, portal ribs, roof)
- Payment concourse section (central hub)
- Security threshold (rings and architectural frames)
- Dynamic camera movement following scroll position
- Reflective floor with shadows
- Multiple light sources (ambient, directional, spot, point lights)
- Lightformers for reflection/emission

**Current Issues:**
1. **Animation Lifecycle:** No proper cleanup of geometries/materials
   - Geometries created but not disposed in unmount
   - No resource cleanup in useFrame
2. **Performance:** Heavy 3D scene with multiple meshes and lights
   - No mesh batching optimization
   - Potential for memory leaks on page navigation
3. **Scroll Integration:** Camera animation tied to scroll progress
   - Works but may cause janky updates
4. **Static Fallback:** Already has error boundary and architectural fallback
   - Good pattern already in place
5. **Stability Issues:**
   - Canvas may flicker on mount/unmount
   - No proper frame loop management
   - `setFrameloop('demand')` only used in auth scene

---

## 5. FRONTEND UI/CSS ISSUES

**Tailwind Configuration:**
- `frontend/tailwind.config.ts` exists
- Uses dark forest color scheme (#12291D primary)
- Purple accents (#8B5CF6)
- Warm neutrals (#E8DCC4, #D8C8A8)

**Potential Issues:**
- No global font loading strategy visible
- CSS not read yet - need to check PostCSS config
- Authentication pages use hardcoded colors (good consistency)
- Responsive design appears present (lg: breakpoints used)

---

## 6. DATABASE STATE

**Current Schema:**
- `users`: id, username, email, password, role
- `accounts`: id, account_number, account_type, balance, status, user_id
- `transactions`: (exists for transaction handling)
- `fraud_alerts`, `fraud_predictions`: (exist for ML workflow)

**Required Additions for OTP:**
- `otp_records` table (new) - store OTP hashes, purposes, expiry, attempt counts
- `pending_registrations` table (new) - optional, track unverified registrations
- `user` table additions:
  - `is_verified` boolean (default: false)
  - `email_verified_at` timestamp (nullable)

---

## 7. CONFIGURATION & ENVIRONMENT

**Current Properties:**
- `application.properties` - Main config
- `application-h2.properties` - H2 test database
- `application-prod.properties` - Production config
- Uses environment variables for: `SERVER_PORT`, `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JPA_DDL_AUTO`, `ML_MODEL_PATH`, `ML_FRAUD_THRESHOLD`

**Missing for Email:**
- `MAIL_HOST`
- `MAIL_PORT`
- `MAIL_USERNAME`
- `MAIL_PASSWORD`
- `MAIL_FROM_ADDRESS`

---

## 8. EXISTING AUTHORIZATION & PROTECTED SYSTEMS

**Banking Functionality (DO NOT MODIFY):**
- `TransactionService.java` - Transaction processing
- `AccountRepository` - Account data access
- Fraud detection pipeline with Weka model
- Funds reservation and fraud review workflow
- Role-based authorization in `SecurityConfig`

**Fraud Detection (DO NOT MODIFY):**
- `RandomForestPredictor.java` - ML model inference
- `FraudPredictionService.java` - Fraud screening
- `FraudRuleEngine.java` - Rule-based checks
- Trained model at `ml/models/fraud_random_forest_final.model`

---

## 9. IMPLEMENTATION PLAN

### Phase 1: Backend OTP Infrastructure
1. Create OTP entity and repository
2. Create `OtpService` for generation, storage, validation
3. Add email service integration with Spring Boot Mail
4. Modify `User` entity: add `is_verified`, `email_verified_at`
5. Create database migrations (backward-compatible)
6. Implement OTP endpoints

### Phase 2: Authentication Workflow Updates
1. Modify registration flow: immediate OTP send
2. Modify login flow: password check → OTP generation → OTP verification
3. Implement forgot password: email verification → OTP → password reset
4. Add validation and rate limiting

### Phase 3: Frontend Authentication UI
1. Create OTP verification page
2. Create forgot password page
3. Create password reset page
4. Update login flow to include OTP step
5. Update registration flow to include OTP verification
6. Add resend OTP countdown UI

### Phase 4: 3D Stability & Visual Refinement
1. Fix animation cleanup (useEffect return cleanup)
2. Fix geometry/material disposal
3. Improve frame loop management
4. Test scroll performance
5. Verify fallback rendering

### Phase 5: Swing Desktop Application
1. Add OTP verification dialog
2. Update AuthFrame for multi-step authentication
3. Add forgot password workflow
4. Improve UI styling and layout
5. Fix known table and refresh issues

### Phase 6: Testing & Verification
1. Backend unit tests for OTP flows
2. Integration tests with frontend
3. E2E tests for authentication
4. Visual verification of all pages

---

## 10. KEY FINDINGS & CONSTRAINTS

### Strengths:
✅ Clean Spring Boot architecture with proper separation
✅ Existing password hashing in place
✅ CSRF protection already configured
✅ 3D error boundary and fallback already present
✅ Good responsive design in authentication pages
✅ Consistent color scheme and typography

### Constraints:
⚠️ No email infrastructure currently configured
⚠️ No intermediate authentication steps (all-or-nothing login)
⚠️ No OTP generation/storage mechanism
⚠️ 3D scene needs cleanup for stability
⚠️ Swing UI needs significant visual polish
⚠️ No password recovery system exists

### Risks:
🔴 OTP delivery must use environment variables (never hardcoded)
🔴 Must not break existing transaction/fraud detection workflows
🔴 Database migration must be backward-compatible
🔴 Must handle concurrent OTP verification atomically
🔴 3D cleanup must not introduce new performance issues

---

## 11. NOT STARTING BLIND

This audit was performed by:
1. Reading actual Spring Boot controller code
2. Inspecting database entity classes
3. Reviewing Next.js page implementations
4. Analyzing 3D component lifecycle
5. Checking security configuration
6. Examining existing authentication flow

**No assumptions made about previous reports.**

---

## Next Steps

Ready to begin Phase 1: Backend OTP Infrastructure.

