package com.chaitanya.portfolio.service.impl;

import com.chaitanya.portfolio.dto.ContactRequestDTO;
import com.chaitanya.portfolio.dto.ContactResponseDTO;
import com.chaitanya.portfolio.model.ContactMessage;
import com.chaitanya.portfolio.repository.ContactMessageRepository;
import com.chaitanya.portfolio.service.ContactService;
import com.chaitanya.portfolio.service.EmailService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Implementation of ContactService.
 * Handles business logic for contact form submissions.
 * Maps the DTO to the ContactMessage entity, persists it, and sends email notifications.
 */
@Service
public class ContactServiceImpl implements ContactService {

    private final ContactMessageRepository contactMessageRepository;
    private final EmailService emailService;

    public ContactServiceImpl(ContactMessageRepository contactMessageRepository, EmailService emailService) {
        this.contactMessageRepository = contactMessageRepository;
        this.emailService = emailService;
    }

    @Override
    @Transactional
    public ContactResponseDTO submitMessage(ContactRequestDTO request) {
        ContactMessage message = new ContactMessage();
        message.setName(request.name());
        message.setEmail(request.email());
        message.setSubject(request.subject());
        message.setMessage(request.message());
        // submittedAt is set automatically by @PrePersist

        ContactMessage saved = contactMessageRepository.save(message);

        // Dispatch email notification asynchronously/gracefully to recipient inbox
        emailService.sendContactEmail(request);

        return new ContactResponseDTO(
                saved.getId(),
                saved.getName(),
                "Thank you, " + saved.getName() + "! Your message has been sent successfully.",
                saved.getSubmittedAt()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContactMessage> getAllMessages() {
        return contactMessageRepository.findAllByOrderBySubmittedAtDesc();
    }
}
