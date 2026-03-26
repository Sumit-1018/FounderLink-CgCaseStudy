package com.founderlink.notificationservice;

import com.founderlink.notificationservice.dto.NotificationRequest;
import com.founderlink.notificationservice.entity.Notification;
import com.founderlink.notificationservice.repository.NotificationRepository;
import com.founderlink.notificationservice.service.NotificationService;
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
class NotificationServiceTest {

    @Mock private NotificationRepository repository;

    @InjectMocks
    private NotificationService service;

    private Notification mockNotification;
    private NotificationRequest mockRequest;

    @BeforeEach
    void setUp() {
        mockNotification = new Notification();
        mockNotification.setId(1L);
        mockNotification.setUserEmail("alice@founderlink.com");
        mockNotification.setTitle("New Investment Offer");
        mockNotification.setMessage("Bob VC offered $150,000 for EduReach");
        mockNotification.setType("INVESTMENT");
        mockNotification.setRead(false);

        mockRequest = new NotificationRequest();
        mockRequest.setUserEmail("alice@founderlink.com");
        mockRequest.setTitle("New Investment Offer");
        mockRequest.setMessage("Bob VC offered $150,000 for EduReach");
        mockRequest.setType("INVESTMENT");
    }

    @Test
    void createNotification_Success() {
        when(repository.save(any(Notification.class))).thenReturn(mockNotification);

        Notification result = service.createNotification(mockRequest);

        assertNotNull(result);
        assertEquals("alice@founderlink.com", result.getUserEmail());
        assertFalse(result.isRead());
        verify(repository).save(any(Notification.class));
    }

    @Test
    void getAllNotifications_ReturnsList() {
        when(repository.findAll()).thenReturn(List.of(mockNotification));

        List<Notification> result = service.getAllNotifications();

        assertEquals(1, result.size());
    }

    @Test
    void getById_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockNotification));

        Notification result = service.getById(1L);

        assertNotNull(result);
        assertEquals("New Investment Offer", result.getTitle());
    }

    @Test
    void getById_ThrowsWhenNotFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> service.getById(99L));
    }

    @Test
    void getByUserEmail_ReturnsList() {
        when(repository.findByUserEmail("alice@founderlink.com")).thenReturn(List.of(mockNotification));

        List<Notification> result = service.getByUserEmail("alice@founderlink.com");

        assertEquals(1, result.size());
    }

    @Test
    void getUnreadByUserEmail_ReturnsOnlyUnread() {
        when(repository.findByUserEmailAndIsRead("alice@founderlink.com", false))
                .thenReturn(List.of(mockNotification));

        List<Notification> result = service.getUnreadByUserEmail("alice@founderlink.com");

        assertTrue(result.stream().noneMatch(Notification::isRead));
    }

    @Test
    void markAsRead_SetsReadTrue() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockNotification));
        when(repository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        Notification result = service.markAsRead(1L);

        assertTrue(result.isRead());
        verify(repository).save(any(Notification.class));
    }

    @Test
    void deleteNotification_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockNotification));
        doNothing().when(repository).delete(mockNotification);

        assertDoesNotThrow(() -> service.deleteNotification(1L));
        verify(repository).delete(mockNotification);
    }
}
