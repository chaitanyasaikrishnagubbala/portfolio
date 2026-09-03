package com.chaitanya.portfolio.service.impl;

import com.chaitanya.portfolio.dto.ContactRequestDTO;
import com.chaitanya.portfolio.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Implementation of EmailService using JavaMailSender.
 * Dispatches email notifications to the portfolio owner when a visitor submits a message.
 */
@Service
public class EmailServiceImpl implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailServiceImpl.class);

    private final JavaMailSender mailSender;

    @Value("${portfolio.email.recipient:chaitanyasaikrishnagubbala@gmail.com}")
    private String recipientEmail;

    @Value("${spring.mail.username:chaitanyasaikrishnagubbala@gmail.com}")
    private String senderEmail;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${portfolio.email.enabled:true}")
    private boolean emailEnabled;

    public EmailServiceImpl(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Override
    public boolean sendContactEmail(ContactRequestDTO request) {
        if (!emailEnabled) {
            log.info("Email notifications are disabled by configuration.");
            return true;
        }

        // Validate that SMTP password is configured
        if (mailPassword == null || mailPassword.trim().isEmpty()) {
            String missingConfigMsg = "SMTP password (MAIL_PASSWORD) is not configured in production environment variables. Please set MAIL_PASSWORD on your backend host (e.g., Render Dashboard).";
            log.error("Email delivery failed: {}", missingConfigMsg);
            throw new IllegalStateException(missingConfigMsg);
        }

        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setFrom(senderEmail);
            mailMessage.setTo(recipientEmail);
            mailMessage.setReplyTo(request.email());

            String subjectText = request.subject() != null && !request.subject().isBlank()
                    ? "New Portfolio Message: " + request.subject() + " (from " + request.name() + ")"
                    : "New Portfolio Message from " + request.name();
            mailMessage.setSubject(subjectText);

            StringBuilder bodyBuilder = new StringBuilder();
            bodyBuilder.append("You received a new inquiry from your portfolio website!\n\n");
            bodyBuilder.append("Name: ").append(request.name()).append("\n");
            bodyBuilder.append("Email: ").append(request.email()).append("\n");
            if (request.subject() != null && !request.subject().isBlank()) {
                bodyBuilder.append("Subject: ").append(request.subject()).append("\n");
            }
            bodyBuilder.append("\nMessage Details:\n");
            bodyBuilder.append("--------------------------------------------------\n");
            bodyBuilder.append(request.message()).append("\n");
            bodyBuilder.append("--------------------------------------------------\n\n");
            bodyBuilder.append("Direct Reply: Reply directly to this email to contact ").append(request.email()).append(".");

            mailMessage.setText(bodyBuilder.toString());

            mailSender.send(mailMessage);
            log.info("Successfully sent email notification for contact submission by [{}] ({}) to {}",
                    request.name(), request.email(), recipientEmail);
            return true;

        } catch (Exception e) {
            log.error("Failed to deliver email notification via JavaMailSender for [{}] ({}): {}",
                    request.name(), request.email(), e.getMessage(), e);
            throw new IllegalStateException("Email delivery failed via SMTP: " + e.getMessage(), e);
        }
    }
}
