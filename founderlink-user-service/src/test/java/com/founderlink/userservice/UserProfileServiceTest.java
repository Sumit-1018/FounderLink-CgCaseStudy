package com.founderlink.userservice;

import com.founderlink.userservice.dto.UserProfileRequest;
import com.founderlink.userservice.entity.UserProfile;
import com.founderlink.userservice.repository.UserProfileRepository;
import com.founderlink.userservice.service.UserProfileService;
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
class UserProfileServiceTest {

    @Mock private UserProfileRepository repository;

    @InjectMocks
    private UserProfileService service;

    private UserProfile mockProfile;
    private UserProfileRequest mockRequest;

    @BeforeEach
    void setUp() {
        mockProfile = new UserProfile();
        mockProfile.setId(1L);
        mockProfile.setFullName("Alice Sharma");
        mockProfile.setEmail("alice@founderlink.com");
        mockProfile.setRole("ROLE_FOUNDER");
        mockProfile.setCity("Bangalore");

        mockRequest = new UserProfileRequest();
        mockRequest.setFullName("Alice Sharma");
        mockRequest.setEmail("alice@founderlink.com");
        mockRequest.setRole("ROLE_FOUNDER");
        mockRequest.setCity("Bangalore");
    }

    @Test
    void createProfile_Success() {
        when(repository.save(any(UserProfile.class))).thenReturn(mockProfile);

        UserProfile result = service.createProfile(mockRequest);

        assertNotNull(result);
        assertEquals("Alice Sharma", result.getFullName());
        assertEquals("alice@founderlink.com", result.getEmail());
        verify(repository).save(any(UserProfile.class));
    }

    @Test
    void getAllProfiles_ReturnsList() {
        when(repository.findAll()).thenReturn(List.of(mockProfile));

        List<UserProfile> result = service.getAllProfiles();

        assertEquals(1, result.size());
        assertEquals("Alice Sharma", result.get(0).getFullName());
    }

    @Test
    void getProfileById_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockProfile));

        UserProfile result = service.getProfileById(1L);

        assertNotNull(result);
        assertEquals(1L, result.getId());
    }

    @Test
    void getProfileById_ThrowsException_WhenNotFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> service.getProfileById(99L));
        assertTrue(ex.getMessage().contains("99"));
    }

    @Test
    void getProfileByEmail_Success() {
        when(repository.findByEmail("alice@founderlink.com")).thenReturn(Optional.of(mockProfile));

        UserProfile result = service.getProfileByEmail("alice@founderlink.com");

        assertEquals("alice@founderlink.com", result.getEmail());
    }

    @Test
    void updateProfile_Success() {
        mockRequest.setCity("Hyderabad");
        when(repository.findById(1L)).thenReturn(Optional.of(mockProfile));
        when(repository.save(any(UserProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        UserProfile result = service.updateProfile(1L, mockRequest);

        assertEquals("Hyderabad", result.getCity());
        verify(repository).save(any(UserProfile.class));
    }

    @Test
    void deleteProfile_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockProfile));
        doNothing().when(repository).delete(mockProfile);

        String result = service.deleteProfile(1L);

        assertTrue(result.toLowerCase().contains("deleted") || result.toLowerCase().contains("success"));
        verify(repository).delete(mockProfile);
    }
}
