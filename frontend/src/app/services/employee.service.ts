import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Employee, EmployeePayload } from '../models/employee.model';
import { extractCollection, extractItem, normalizeEmployee } from '../utils/api-normalizer.util';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/employees`;

  getAll(): Observable<Employee[]> {
    return this.http
      .get<unknown>(this.endpoint)
      .pipe(map((res) => extractCollection<unknown>(res).map(normalizeEmployee)));
  }

  getById(id: number): Observable<Employee> {
    return this.http
      .get<unknown>(`${this.endpoint}/${id}`)
      .pipe(map((res) => normalizeEmployee(extractItem<unknown>(res))));
  }

  create(payload: EmployeePayload): Observable<Employee> {
    return this.http
      .post<unknown>(this.endpoint, payload)
      .pipe(map((res) => normalizeEmployee(extractItem<unknown>(res))));
  }

  update(id: number, payload: EmployeePayload): Observable<Employee> {
    return this.http
      .put<unknown>(`${this.endpoint}/${id}`, payload)
      .pipe(map((res) => normalizeEmployee(extractItem<unknown>(res))));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
