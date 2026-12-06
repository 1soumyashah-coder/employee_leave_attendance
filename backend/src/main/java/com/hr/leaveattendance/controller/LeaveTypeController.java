package com.hr.leaveattendance.controller;

import com.hr.leaveattendance.dto.LeaveTypeRequest;
import com.hr.leaveattendance.dto.LeaveTypeResponse;
import com.hr.leaveattendance.service.LeaveTypeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leave-types")
public class LeaveTypeController {

    private final LeaveTypeService service;

    public LeaveTypeController(LeaveTypeService service) {
        this.service = service;
    }

    @GetMapping
    public List<LeaveTypeResponse> getAll() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public LeaveTypeResponse getById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveTypeResponse create(@Valid @RequestBody LeaveTypeRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public LeaveTypeResponse update(@PathVariable Long id, @Valid @RequestBody LeaveTypeRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
