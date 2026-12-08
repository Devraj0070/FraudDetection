# 💳 SafePay — AI-Powered Fraud Detection System

<p align="center">
  <img src="https://img.shields.io/badge/Java-25-orange?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 25" />
  <img src="https://img.shields.io/badge/Spring%20Boot-4.1.1-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot 4.1.1" />
  <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/Java%20Swing-Desktop%20App-4479A1?style=for-the-badge&logo=java&logoColor=white" alt="Java Swing" />
  <img src="https://img.shields.io/badge/Weka-3.8.6-8A2BE2?style=for-the-badge" alt="Weka 3.8.6" />
</p>

<p align="center">
  <b>🛡️ Secure digital banking with intelligent transaction monitoring.</b>
</p>

<p align="center">
  <img src="docs/screenshots/web_landing_page.png" alt="SafePay web landing page" width="100%" />
</p>

<p align="center">
  <a href="#-screenshots">Screenshots</a> •
  <a href="#-what-safepay-offers">Features</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-run-safepay">Run SafePay</a>
</p>

SafePay is an AI-powered digital banking and fraud detection system designed to make everyday financial transactions safer, clearer, and easier to manage. It brings account management, money transfers, transaction history, and fraud monitoring together in one platform.

SafePay combines a **Spring Boot backend**, a **Weka machine-learning fraud detection engine**, a **Next.js web application**, and a **native Java Swing desktop application**. Transaction screening runs within the backend workflow, helping identify suspicious activity while customers use familiar banking features.

---

## 📸 Screenshots

### 🌐 Web Application

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/web_landing_page_scrolled.png" alt="Payments section of the landing page" /><br />
      <sub><b>Payments walkthrough</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/web_landing_page_security.png" alt="Security and visibility section of the landing page" /><br />
      <sub><b>Security and visibility</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/web_login.png" alt="Web sign-in page" /><br />
      <sub><b>Sign in</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/web_register.png" alt="Web registration page" /><br />
      <sub><b>Create account</b></sub>
    </td>
  </tr>
</table>

#### 📱 Mobile View

<p align="center">
  <img src="docs/screenshots/web_landing_page_mobile.png" alt="Mobile landing page" width="260" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/web_landing_page_mobile_scrolled.png" alt="Mobile account section" width="260" />
</p>

### 🪟 Desktop Application: Customer

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_auth_login.png" alt="Desktop sign-in screen" /><br />
      <sub><b>Sign in</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_auth_register.png" alt="Desktop registration screen" /><br />
      <sub><b>Register</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_customer_dashboard.png" alt="Customer dashboard" /><br />
      <sub><b>Dashboard</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_customer_history.png" alt="Transaction history and audit ledger" /><br />
      <sub><b>Transaction history</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_customer_transfer.png" alt="New transaction form" /><br />
      <sub><b>Payments and transfers</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_customer_transfer_result.png" alt="Approved transaction receipt" /><br />
      <sub><b>Transaction result</b></sub>
    </td>
  </tr>
</table>

### 🛡️ Desktop Application: Administrator

<p align="center">
  <img src="docs/screenshots/swing_admin_dashboard.png" alt="Administrator dashboard" width="90%" /><br />
  <sub><b>Admin dashboard</b></sub>
</p>

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_admin_alerts_small.png" alt="Fraud surveillance alerts" /><br />
      <sub><b>Fraud alerts</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_admin_pending_reviews.png" alt="Pending fraud review queue" /><br />
      <sub><b>Pending reviews</b></sub>
    </td>
  </tr>
</table>

<details>
<summary><b>🔍 Compact window layouts (click to expand)</b></summary>
<br />
<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_auth_login_small.png" alt="Sign-in screen in a compact window" /><br />
      <sub><b>Sign in</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_customer_dashboard_small.png" alt="Customer dashboard in a compact window" /><br />
      <sub><b>Customer dashboard</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_customer_transfer_small.png" alt="Transfer screen in a compact window" /><br />
      <sub><b>Payments and transfers</b></sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/swing_admin_dashboard_small.png" alt="Admin dashboard in a compact window" /><br />
      <sub><b>Admin dashboard</b></sub>
    </td>
  </tr>
</table>
</details>

---

## ✨ What SafePay Offers

### 💳 Digital banking
- 👤 Customer registration and account access.
- 💰 Account overview and balance visibility.
- 💸 Money transfers and transaction processing.
- 📜 Transaction history and status tracking.
- 🧾 Transaction records and activity visibility.

### 🛡️ Intelligent fraud protection
- 🤖 Machine-learning-assisted transaction screening.
- 🌳 Random Forest model integration using Weka.
- 🔎 Additional transaction validation and rule-based checks.
- 🚨 Identification of suspicious transactions for review.
- ⚖️ Administrative workflows for monitoring and reviewing flagged activity.

Fraud screening is handled behind the scenes by the backend. Customer-facing workflows focus on understandable transaction statuses rather than exposing internal model details.

### 🖥️ Web and desktop access
- 🌐 **Web application:** A Next.js interface for accessing SafePay's banking features.
- 🪟 **Desktop application:** A native Java Swing interface for customer and administrator workflows.
- 🔌 **Shared backend:** Spring Boot REST services handle authentication, transactions, fraud screening, and data access.

---

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| ☕ Java 25 | Backend and desktop application |
| 🍃 Spring Boot 4.1.1 | REST API and application services |
| 🔐 Spring Security | Authentication and authorization |
| 🪟 Java Swing / Java2D | Native desktop interface |
| 🤖 Weka 3.8.6 | Machine-learning integration |
| 🗄️ MySQL | Relational database |
| 🧪 H2 | Local/test database profile, when configured |
| ▲ Next.js 14 | Web application |
| 📦 Maven Wrapper | Java build and dependency management |
| 📦 npm | Frontend package management |

---

## 🏗️ System Architecture

```text
                     Customers and Administrators
                                |
                  +-------------+-------------+
                  |                           |
            Next.js Web App            Java Swing App
                  |                           |
                  +-------------+-------------+
                                |
                       Spring Boot REST API
                                |
          +---------------------+---------------------+
          |                     |                     |
   Authentication         Transaction             Admin and
   & Authorization         Services             Review Workflows
                                |
                      Fraud Detection Engine
                         /             \
                  Weka Model       Rule-Based Checks
                                |
                             Database
                           MySQL / H2
```

The web and desktop applications use the shared backend. The backend manages access control, transaction processing, fraud screening, and persistence.

---

## 📁 Project Structure

```text
FraudDetection/
├── frontend/                  # Next.js web application
├── ml/
│   ├── dataset/               # Training, test, and sample datasets
│   └── models/                # Trained model artifacts, when present
├── src/
│   ├── main/
│   │   ├── java/              # Spring Boot backend and Swing application
│   │   └── resources/         # Application configuration and resources
│   └── test/
│       └── java/              # Automated tests
├── mvnw
├── mvnw.cmd
├── pom.xml
└── README.md
```

---

## ⚙️ Requirements

- ☕ JDK 25
- 🟢 Node.js and npm
- 🗄️ MySQL 8, when using the MySQL configuration
- 🌿 Git, to clone the repository

---

## 🚀 Run SafePay

### 1. Clone the repository

```bash
git clone https://github.com/Devraj0070/FraudDetection.git
cd FraudDetection
```

### 2. Start the backend

For local development with the H2 profile, run this from the repository root in PowerShell:

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"
```

Check the startup log and active application configuration for the server port. The backend has previously been configured to use port `8081`.

For MySQL, configure the database connection and credentials using the properties and environment variables supported by the active application profile. Keep credentials and secrets out of source control.

### 3. Start the web application

Open a second terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Next.js, normally:

```text
http://localhost:3000
```

If the frontend requires a backend API URL, configure the environment variable expected by the current frontend source code.

### 4. Build and test the backend

```powershell
.\mvnw.cmd package
```

Run the automated tests:

```powershell
.\mvnw.cmd test
```

To package without running tests:

```powershell
.\mvnw.cmd package -DskipTests
```

🧪 Maven test reports are normally available under `target/surefire-reports/`.

---

## 🪟 Java Swing Desktop Application

SafePay also includes a native Java Swing desktop client for customer and administrator workflows.

Start the backend before launching the desktop application.

The previously documented entry-point class is:

```text
com.frauddetection.frauddetection.gui.FraudDetectionGuiApp
```

If this is still the entry point in your checkout and the Maven Exec Plugin is configured, launch it from the repository root with:

```powershell
.\mvnw.cmd exec:java "-Dexec.mainClass=com.frauddetection.frauddetection.gui.FraudDetectionGuiApp" "-Dexec.args=http://localhost:8081"
```

If the command does not match the current source tree, check the actual main class and Maven configuration.

---

## 🤖 Fraud Detection

SafePay integrates a Weka Random Forest model into its transaction-screening workflow. Transaction information is processed by the backend, where model-based screening works alongside application validation and transaction rules.

The machine-learning pipeline and application services are kept separate from the presentation layer. This allows the web and desktop clients to use the same transaction-processing and fraud-screening services.

---

## 🔐 Security and Access Control

- 🔑 Authentication and authorization are handled by the backend.
- 👥 Customer and administrator functionality is separated by role.
- 🛡️ Transaction ownership and permissions should be enforced server-side.
- ✅ Transaction inputs and business rules are validated by backend services.
- 🔒 Database credentials and application secrets should be supplied through local configuration or environment variables, not committed to the repository.

---

## 🧪 Testing

Run the backend test suite from the project root:

```powershell
.\mvnw.cmd test
```

When changing transaction processing, authentication, fraud screening, or API behavior, run the relevant tests and verify that both application clients continue to work with the backend.

---

## 🤝 Contributing

1. 🌿 Create a branch for your change.
2. 🔧 Make a focused change.
3. 🧪 Add or update relevant tests.
4. ✅ Run the applicable build and test commands.
5. 📝 Update documentation when behavior or configuration changes.
6. 🔍 Submit a pull request for review.

---

## 📜 License

Add the project's chosen license in a `LICENSE` file and update this section once the license has been selected.

---

<p align="center">
  <b>💳 SafePay — Banking made clearer. Transactions monitored intelligently. 🛡️</b>
</p>