@echo off
setlocal
if "%SERVER_PORT%"=="" set SERVER_PORT=8081
if "%DB_URL%"=="" set DB_URL=jdbc:mysql://localhost:3306/fraud_detection
if "%DB_USER%"=="" set DB_USER=root

echo Starting SafePay backend on port %SERVER_PORT%.
if "%DB_PASSWORD%"=="" (
    echo DB_PASSWORD is unset; starting with the H2 development profile.
    call mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=%SERVER_PORT%" "-Dspring-boot.run.profiles=h2"
) else (
    echo Starting with the configured MySQL connection.
    call mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=%SERVER_PORT%"
)
endlocal
