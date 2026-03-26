package com.founderlink.investmentservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class InvestmentRequest {

    @NotBlank(message = "Investor name is required")
    private String investorName;

    @Email @NotBlank(message = "Investor email is required")
    private String investorEmail;

    @NotBlank(message = "Startup name is required")
    private String startupName;

    @Email @NotBlank(message = "Founder email is required")
    private String founderEmail;

    @NotNull(message = "Amount offered is required")
    private Double amountOffered;

    private String notes;

    public InvestmentRequest() {}

    public String getInvestorName() { return investorName; }
    public void setInvestorName(String investorName) { this.investorName = investorName; }
    public String getInvestorEmail() { return investorEmail; }
    public void setInvestorEmail(String investorEmail) { this.investorEmail = investorEmail; }
    public String getStartupName() { return startupName; }
    public void setStartupName(String startupName) { this.startupName = startupName; }
    public String getFounderEmail() { return founderEmail; }
    public void setFounderEmail(String founderEmail) { this.founderEmail = founderEmail; }
    public Double getAmountOffered() { return amountOffered; }
    public void setAmountOffered(Double amountOffered) { this.amountOffered = amountOffered; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}