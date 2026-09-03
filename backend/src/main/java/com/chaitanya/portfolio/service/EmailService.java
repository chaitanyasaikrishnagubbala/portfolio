package com.chaitanya.portfolio.service;

import com.chaitanya.portfolio.dto.ContactRequestDTO;

/**
 * Service contract for dispatching email notifications.
 */
public interface EmailService {

    /**
     * Sends an email notification containing the submitted contact/direct message details.
     *
     * @param request The contact form submission details (name, email, subject, message)
     * @return true if email was sent successfully
     * @throws IllegalStateException if SMTP configuration is missing or sending fails
     */
    boolean sendContactEmail(ContactRequestDTO request);
}
