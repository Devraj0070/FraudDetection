package com.frauddetection.frauddetection.controller;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.frauddetection.frauddetection.dto.GenerateLoginOtpRequest;
import com.frauddetection.frauddetection.entity.User;
import com.frauddetection.frauddetection.repository.UserRepository;
import com.frauddetection.frauddetection.service.EmailService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Behavior under test: Login OTP resend integrity (SEC-02).
 */
@SpringBootTest
public class LoginOtpIntegrityTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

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

        userRepository.findByUsername("login_user").ifPresent(userRepository::delete);

        User user = new User();
        user.setUsername("login_user");
        user.setEmail("login@test.com");
        user.setPassword(passwordEncoder.encode("TestPassword@123"));
        user.setRole("USER");
        userRepository.save(user);
    }

    @Test
    void resendLoginOtp_requiresValidPassword() throws Exception {
        // Test with incorrect password
        GenerateLoginOtpRequest badRequest = new GenerateLoginOtpRequest("login_user", "WrongPassword");

        mockMvc.perform(post("/api/auth/otp/login/resend")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(badRequest)))
                .andExpect(status().isUnauthorized());

        // Test with correct password
        GenerateLoginOtpRequest goodRequest = new GenerateLoginOtpRequest("login_user", "TestPassword@123");

        mockMvc.perform(post("/api/auth/otp/login/resend")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(goodRequest)))
                .andExpect(status().isOk());
    }
}
