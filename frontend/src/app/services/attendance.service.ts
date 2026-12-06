import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Attendance, AttendancePayload } from '../models/attendance.model';
import { extractCollection, extractItem, normalizeAttendance } from '../utils/api-normalizer.util';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/attendance`;

  getAll(): Observable<Attendance[]> {
    return this.http
      .get<unknown>(this.endpoint)
      .pipe(map((res) => extractCollection<unknown>(res).map(normalizeAttendance)));
  }

  getById(id: number): Observable<Attendance> {
    return this.http
      .get<unknown>(`${this.endpoint}/${id}`)
      .pipe(map((res) => normalizeAttendance(extractItem<unknown>(res))));
  }

  create(payload: AttendancePayload): Observable<Attendance> {
    return this.http
      .post<unknown>(this.endpoint, payload)
      .pipe(map((res) => normalizeAttendance(extractItem<unknown>(res))));
  }

  update(id: number, payload: AttendancePayload): Observable<Attendance> {
    return this.http
      .put<unknown>(`${this.endpoint}/${id}`, payload)
      .pipe(map((res) => normalizeAttendance(extractItem<unknown>(res))));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
