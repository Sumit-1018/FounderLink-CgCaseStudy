package com.founderlink.messagingservice;

import com.founderlink.messagingservice.dto.MessageRequest;
import com.founderlink.messagingservice.entity.Message;
import com.founderlink.messagingservice.repository.MessageRepository;
import com.founderlink.messagingservice.service.MessageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MessageServiceTest {

    @Mock private MessageRepository repository;

    @InjectMocks
    private MessageService service;

    private Message mockMessage;
    private MessageRequest mockRequest;

    @BeforeEach
    void setUp() {
        mockMessage = new Message();
        mockMessage.setId(1L);
        mockMessage.setSenderEmail("alice@founderlink.com");
        mockMessage.setReceiverEmail("bob@investors.com");
        mockMessage.setSubject("Investment Follow-up");
        mockMessage.setContent("Hi Bob, let's schedule a call.");

        mockRequest = new MessageRequest();
        mockRequest.setSenderEmail("alice@founderlink.com");
        mockRequest.setReceiverEmail("bob@investors.com");
        mockRequest.setSubject("Investment Follow-up");
        mockRequest.setContent("Hi Bob, let's schedule a call.");
    }

    @Test
    void sendMessage_Success() {
        when(repository.save(any(Message.class))).thenReturn(mockMessage);

        Message result = service.sendMessage(mockRequest);

        assertNotNull(result);
        assertEquals("alice@founderlink.com", result.getSenderEmail());
        assertEquals("bob@investors.com", result.getReceiverEmail());
        verify(repository).save(any(Message.class));
    }

    @Test
    void getAllMessages_ReturnsList() {
        when(repository.findAll()).thenReturn(List.of(mockMessage));

        List<Message> result = service.getAllMessages();

        assertEquals(1, result.size());
    }

    @Test
    void getById_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockMessage));

        Message result = service.getById(1L);

        assertNotNull(result);
        assertEquals(1L, result.getId());
    }

    @Test
    void getById_ThrowsWhenNotFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> service.getById(99L));
    }

    @Test
    void getBySender_ReturnsList() {
        when(repository.findBySenderEmail("alice@founderlink.com")).thenReturn(List.of(mockMessage));

        List<Message> result = service.getBySender("alice@founderlink.com");

        assertFalse(result.isEmpty());
        assertEquals("alice@founderlink.com", result.get(0).getSenderEmail());
    }

    @Test
    void getByReceiver_ReturnsList() {
        when(repository.findByReceiverEmail("bob@investors.com")).thenReturn(List.of(mockMessage));

        List<Message> result = service.getByReceiver("bob@investors.com");

        assertEquals(1, result.size());
    }

    @Test
    void getConversation_ReturnsBothDirections() {
        when(repository.findBySenderEmailAndReceiverEmail("alice@founderlink.com", "bob@investors.com"))
                .thenReturn(List.of(mockMessage));

        List<Message> result = service.getConversation("alice@founderlink.com", "bob@investors.com");

        assertFalse(result.isEmpty());
    }

    @Test
    void deleteMessage_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockMessage));
        doNothing().when(repository).delete(mockMessage);

        assertDoesNotThrow(() -> service.deleteMessage(1L));
        verify(repository).delete(mockMessage);
    }
}
