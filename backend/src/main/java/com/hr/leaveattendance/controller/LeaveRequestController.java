package com.hr.leaveattendance.controller;

import com.hr.leaveattendance.dto.LeaveRequestRequest;
import com.hr.leaveattendance.dto.LeaveRequestResponse;
import com.hr.leaveattendance.service.LeaveRequestService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leave-requests")
public class LeaveRequestController {

    private final LeaveRequestService service;

    public LeaveRequestController(LeaveRequestService service) {
        this.service = service;
    }

    @GetMapping
    public List<LeaveRequestResponse> getAll(@RequestParam(required = false) Long employeeId) {
        return service.findAll(employeeId);
    }

    @GetMapping("/{id}")
    public LeaveRequestResponse getById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveRequestResponse create(@Valid @RequestBody LeaveRequestRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public LeaveRequestResponse update(@PathVariable Long id, @Valid @RequestBody LeaveRequestRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
