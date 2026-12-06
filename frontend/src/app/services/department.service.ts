import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Department, DepartmentPayload } from '../models/department.model';
import { extractCollection, extractItem, normalizeDepartment } from '../utils/api-normalizer.util';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/departments`;

  getAll(): Observable<Department[]> {
    return this.http
      .get<unknown>(this.endpoint)
      .pipe(map((res) => extractCollection<unknown>(res).map(normalizeDepartment)));
  }

  getById(id: number): Observable<Department> {
    return this.http
      .get<unknown>(`${this.endpoint}/${id}`)
      .pipe(map((res) => normalizeDepartment(extractItem<unknown>(res))));
  }

  create(payload: DepartmentPayload): Observable<Department> {
    return this.http
      .post<unknown>(this.endpoint, payload)
      .pipe(map((res) => normalizeDepartment(extractItem<unknown>(res))));
  }

  update(id: number, payload: DepartmentPayload): Observable<Department> {
    return this.http
      .put<unknown>(`${this.endpoint}/${id}`, payload)
      .pipe(map((res) => normalizeDepartment(extractItem<unknown>(res))));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
