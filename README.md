# SafePay Developer Handover Guide

SafePay is a web-based financial transaction screening and management application. It consists of a Spring Boot REST API backend and a Next.js (TypeScript) frontend.

The application utilizes user accounts, transaction auditing, a Weka-based Machine Learning classification model, behavioral rule engines, OTP-based secure multi-factor authentication, and concurrent transaction row-locking semantics for overdraft prevention.

---

## 1. System Requirements

- **Java Development Kit (JDK):** Version 25
- **Node.js & npm:** Node.js 18+ and npm
- **Database:** MySQL 8.0+ for persistent production operation (H2 is available for development/testing profiles)
- **SMTP Server:** SMTP relay configuration required for OTP email delivery

---

## 2. Directory Structure

- `/src`: Spring Boot Java application source code
- `/frontend`: Next.js web application (uses Next.js 16+, React 19)
- `/ml/models`: Directory housing the serialized Weka machine learning classifier (`fraud_random_forest_final.model`)

---

## 3. Environment & Local Configuration

### Backend Setup
Configure your Spring Boot application by setting environment variables. The following variables are supported:
- `SERVER_PORT`: Backend port (defaults to 8081).
- `DB_URL`, `DB_USER`, `DB_PASSWORD`: Database connection settings (defaults to H2 if `DB_PASSWORD` is unset).
- `JPA_DDL_AUTO`: Hibernate DDL strategy (defaults to `validate`).
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`: SMTP relay settings for OTP delivery.
- `ML_MODEL_PATH`: Path to the Weka ML model file.

### Frontend Setup
In the `frontend` directory, ensure the `NEXT_PUBLIC_API_URL` environment variable is correctly configured (e.g., `http://localhost:8081`) to point to your running backend instance.

---

## 4. Run Commands

### Launching Backend & Frontend
To start both the Spring Boot API backend and Next.js frontend, execute:
```powershell
.\launch-safepay.bat
```

To run individual components manually:

#### Run Backend (Spring Boot)
```powershell
.\mvnw.cmd spring-boot:run
```

#### Run Frontend (Next.js)
```powershell
cd frontend
npm ci
npm run dev
```

---

## 5. Testing

### MySQL Integration Tests
SafePay features a dedicated suite of MySQL integration tests. To run them, ensure MySQL is running locally on port `3306`, configure a dedicated test database (must be named `safepay_test_*`), and execute:
```powershell
$env:SAFEPAY_MYSQL_TEST_DATABASE="safepay_test_db"
.\mvnw.cmd test -Dtest=SafePayLiveMySqlIntegrationTest
```
*(Results: 8 passed, 0 failures, 0 errors).*

### Unit & Controller Tests
To run general Spring Boot unit and integration tests (using H2):
```powershell
.\mvnw.cmd test
```

### Frontend Tests & Checks
```powershell
cd frontend
npm run build
```
