import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { LeaveType, LeaveTypePayload } from '../models/leave-type.model';
import { extractCollection, extractItem, normalizeLeaveType } from '../utils/api-normalizer.util';

@Injectable({ providedIn: 'root' })
export class LeaveTypeService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/leave-types`;

  getAll(): Observable<LeaveType[]> {
    return this.http
      .get<unknown>(this.endpoint)
      .pipe(map((res) => extractCollection<unknown>(res).map(normalizeLeaveType)));
  }

  getById(id: number): Observable<LeaveType> {
    return this.http
      .get<unknown>(`${this.endpoint}/${id}`)
      .pipe(map((res) => normalizeLeaveType(extractItem<unknown>(res))));
  }

  create(payload: LeaveTypePayload): Observable<LeaveType> {
    return this.http
      .post<unknown>(this.endpoint, payload)
      .pipe(map((res) => normalizeLeaveType(extractItem<unknown>(res))));
  }

  update(id: number, payload: LeaveTypePayload): Observable<LeaveType> {
    return this.http
      .put<unknown>(`${this.endpoint}/${id}`, payload)
      .pipe(map((res) => normalizeLeaveType(extractItem<unknown>(res))));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
