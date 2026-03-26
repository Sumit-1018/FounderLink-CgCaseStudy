package com.founderlink.startupservice;

import com.founderlink.startupservice.dto.StartupRequest;
import com.founderlink.startupservice.entity.FundingStage;
import com.founderlink.startupservice.entity.Startup;
import com.founderlink.startupservice.repository.StartupRepository;
import com.founderlink.startupservice.service.StartupService;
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
class StartupServiceTest {

    @Mock private StartupRepository repository;

    @InjectMocks
    private StartupService service;

    private Startup mockStartup;
    private StartupRequest mockRequest;

    @BeforeEach
    void setUp() {
        mockStartup = new Startup();
        mockStartup.setId(1L);
        mockStartup.setStartupName("EduReach");
        mockStartup.setIndustry("EdTech");
        mockStartup.setFundingStage(FundingStage.MVP);
        mockStartup.setDescription("AI learning platform");
        mockStartup.setFounderEmail("alice@founderlink.com");
        mockStartup.setFundingGoal(500000.0);
        mockStartup.setLocation("Bangalore");

        mockRequest = new StartupRequest();
        mockRequest.setStartupName("EduReach");
        mockRequest.setIndustry("EdTech");
        mockRequest.setFundingStage(FundingStage.MVP);
        mockRequest.setDescription("AI learning platform");
        mockRequest.setFounderEmail("alice@founderlink.com");
        mockRequest.setFundingGoal(500000.0);
        mockRequest.setLocation("Bangalore");
    }

    @Test
    void createStartup_Success() {
        when(repository.save(any(Startup.class))).thenReturn(mockStartup);

        Startup result = service.createStartup(mockRequest);

        assertNotNull(result);
        assertEquals("EduReach", result.getStartupName());
        assertEquals(FundingStage.MVP, result.getFundingStage());
        verify(repository).save(any(Startup.class));
    }

    @Test
    void getAllStartups_ReturnsList() {
        when(repository.findAll()).thenReturn(List.of(mockStartup));

        List<Startup> result = service.getAllStartups();

        assertEquals(1, result.size());
        assertEquals("EduReach", result.get(0).getStartupName());
    }

    @Test
    void getStartupById_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockStartup));

        Startup result = service.getStartupById(1L);

        assertNotNull(result);
        assertEquals(1L, result.getId());
    }

    @Test
    void getStartupById_ThrowsException_WhenNotFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> service.getStartupById(99L));
    }

    @Test
    void getByFounderEmail_ReturnsList() {
        when(repository.findByFounderEmail("alice@founderlink.com"))
                .thenReturn(List.of(mockStartup));

        List<Startup> result = service.getByFounderEmail("alice@founderlink.com");

        assertEquals(1, result.size());
    }

    @Test
    void getByIndustry_ReturnsList() {
        when(repository.findByIndustry("EdTech"))
                .thenReturn(List.of(mockStartup));

        List<Startup> result = service.getByIndustry("EdTech");

        assertFalse(result.isEmpty());
    }

    @Test
    void getByFundingStage_ReturnsList() {
        when(repository.findByFundingStage(FundingStage.MVP)).thenReturn(List.of(mockStartup));

        List<Startup> result = service.getByFundingStage(FundingStage.MVP);

        assertEquals(1, result.size());
        assertEquals(FundingStage.MVP, result.get(0).getFundingStage());
    }

    @Test
    void updateStartup_Success() {
        mockRequest.setFundingStage(FundingStage.EARLY_TRACTION);
        when(repository.findById(1L)).thenReturn(Optional.of(mockStartup));
        when(repository.save(any(Startup.class))).thenAnswer(inv -> inv.getArgument(0));

        Startup result = service.updateStartup(1L, mockRequest);

        assertEquals(FundingStage.EARLY_TRACTION, result.getFundingStage());
    }

    @Test
    void deleteStartup_Success() {
        when(repository.findById(1L)).thenReturn(Optional.of(mockStartup));
        doNothing().when(repository).delete(mockStartup);

        assertDoesNotThrow(() -> service.deleteStartup(1L));
        verify(repository).delete(mockStartup);
    }
}
