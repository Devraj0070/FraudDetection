package com.frauddetection.frauddetection.controller;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.frauddetection.frauddetection.dto.GenerateRegistrationOtpRequest;
import com.frauddetection.frauddetection.dto.VerifyRegistrationOtpRequest;
import com.frauddetection.frauddetection.dto.CsrfResponse;
import com.frauddetection.frauddetection.entity.OtpPurpose;
import com.frauddetection.frauddetection.entity.OtpRecord;
import com.frauddetection.frauddetection.repository.OtpRecordRepository;
import com.frauddetection.frauddetection.repository.UserRepository;
import com.frauddetection.frauddetection.service.EmailService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;

/**
 * Behavior under test: Registration OTP integrity (SEC-07).
 * Exercises: OtpAuthController, OtpService, UserService.
 * Existing tests: ApiAuthControllerIntegrationTest (general auth), but no specific OTP integrity tests found.
 *
 * User's instruction:
 * "Proceed with SEC-07 investigation and correction."
 * "Fix the @MockBean compilation issue using the project's existing compatible testing dependencies."
 * "Ensure registration details are validated before OTP consumption."
 */
@SpringBootTest
public class OtpAuthIntegrityTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private OtpRecordRepository otpRecordRepository;

    @Autowired
    private UserRepository userRepository;

    @MockitoBean
    private EmailService emailService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(springSecurity())
                .build();

        // Clean up any existing records for test consistency
        userRepository.findByUsername("integrity_user").ifPresent(userRepository::delete);
        otpRecordRepository.deleteAll();
    }

    @Test
    void registrationIntegrity_invalidDetailsShouldNotConsumeOtp() throws Exception {
        String email = "integrity@test.com";
        String username = "integrity_user";
        String password = "Password@123";

        // 0. Get CSRF token
        MvcResult csrfResult = mockMvc.perform(get("/api/auth/csrf")).andReturn();
        CsrfResponse csrf = objectMapper.readValue(csrfResult.getResponse().getContentAsString(), CsrfResponse.class);
        Cookie xsrfCookie = csrfResult.getResponse().getCookie("XSRF-TOKEN");

        // 1. Initiate registration
        GenerateRegistrationOtpRequest initRequest = new GenerateRegistrationOtpRequest(username, email, password);
        var reqBuilder = post("/api/auth/otp/register/initiate")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(initRequest));
        mockMvc.perform(reqBuilder).andExpect(status().isOk());

        // Capture the OTP sent to email
        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendRegistrationOtp(anyString(), otpCaptor.capture());
        String otp = otpCaptor.getValue();

        // 2. Submit verify request with VALID OTP but INVALID registration details (e.g., too short password)
        // verifyRegistration uses VerifyRegistrationOtpRequest which includes the original details
        VerifyRegistrationOtpRequest verifyRequest = new VerifyRegistrationOtpRequest(
                username, email, "123", otp // Short password
        );

        var verifyBuilder = post("/api/auth/otp/register/verify")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(verifyRequest));
        mockMvc.perform(verifyBuilder)
                .andExpect(status().isBadRequest());

        // 3. Verify if OTP is consumed
        Optional<OtpRecord> otpRecord = otpRecordRepository.findActiveOtpForEmail(email, OtpPurpose.REGISTRATION);

        // If the defect exists, the OTP will be consumed even though registration failed
        assertTrue(otpRecord.isPresent(), "Expected OTP to still be present (unconsumed) after failed registration details validation");
        assertFalse(otpRecord.get().isConsumed(), "Expected OTP to be unconsumed");
    }
}
