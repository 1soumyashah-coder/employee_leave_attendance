import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LeaveRequest, LeaveRequestPayload } from '../models/leave-request.model';
import { extractCollection, extractItem, normalizeLeaveRequest } from '../utils/api-normalizer.util';

@Injectable({ providedIn: 'root' })
export class LeaveRequestService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/leave-requests`;

  readonly pendingRequests = signal<LeaveRequest[]>([]);

  getAll(): Observable<LeaveRequest[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((res) => extractCollection<unknown>(res).map(normalizeLeaveRequest)),
      tap((items) => this.pendingRequests.set(items.filter((r) => r.status === 'PENDING'))),
    );
  }

  getById(id: number): Observable<LeaveRequest> {
    return this.http
      .get<unknown>(`${this.endpoint}/${id}`)
      .pipe(map((res) => normalizeLeaveRequest(extractItem<unknown>(res))));
  }

  create(payload: LeaveRequestPayload): Observable<LeaveRequest> {
    return this.http
      .post<unknown>(this.endpoint, payload)
      .pipe(map((res) => normalizeLeaveRequest(extractItem<unknown>(res))));
  }

  update(id: number, payload: LeaveRequestPayload): Observable<LeaveRequest> {
    return this.http
      .put<unknown>(`${this.endpoint}/${id}`, payload)
      .pipe(map((res) => normalizeLeaveRequest(extractItem<unknown>(res))));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  refreshPendingIndicator(): void {
    this.getAll().subscribe({
      error: () => {
        // Silent failure for background header indicator; pages surface full API errors
      },
    });
  }
}
