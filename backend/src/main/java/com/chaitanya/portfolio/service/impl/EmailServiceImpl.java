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
    public void sendContactEmail(ContactRequestDTO request) {
        if (!emailEnabled) {
            log.info("Email notifications are disabled by configuration. Skipping email send.");
            return;
        }

        // Graceful handling if SMTP credentials/password are not set locally
        if (mailPassword == null || mailPassword.trim().isEmpty()) {
            log.warn("MAIL_PASSWORD environment variable is not configured. Email notification for visitor [{}] ({}) logged below instead of sending via SMTP:",
                    request.name(), request.email());
            log.info("--- PENDING EMAIL NOTIFICATION ---\nTo: {}\nFrom: {}\nReply-To: {}\nSubject: New Portfolio Message from {}\nBody:\nName: {}\nEmail: {}\nSubject: {}\nMessage:\n{}\n-----------------------------------",
                    recipientEmail, senderEmail, request.email(), request.name(), request.name(), request.email(),
                    request.subject() != null ? request.subject() : "N/A", request.message());
            return;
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
            bodyBuilder.append("Direct Reply: You can reply directly to this email to respond to ").append(request.email()).append(".");

            mailMessage.setText(bodyBuilder.toString());

            mailSender.send(mailMessage);
            log.info("Successfully sent email notification for contact submission by [{}] ({}) to {}",
                    request.name(), request.email(), recipientEmail);

        } catch (Exception e) {
            log.error("Error occurred while sending email notification via JavaMailSender for [{}] ({}): {}",
                    request.name(), request.email(), e.getMessage(), e);
        }
    }
}
