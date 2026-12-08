import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/auth.model';
import { Medication, MedicationRequest } from '../models/medication.model';
import { PageQuery, PaginatedResponse } from '../models/pagination.model';

@Injectable({ providedIn: 'root' })
export class MedicationService {

  private readonly url = environment.apiUrl + '/medications';

  constructor(private http: HttpClient) {}

  getList(query: PageQuery): Observable<PaginatedResponse<Medication>> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('size', String(query.size))
      .set('sortBy', query.sortBy || 'name')
      .set('sortOrder', query.sortOrder || 'ASC');
    if (query.keyword) {
      params = params.set('keyword', query.keyword);
    }
    return this.http.get<ApiResponse<PaginatedResponse<Medication>>>(this.url, { params: params })
      .pipe(map(res => res.data));
  }

  getById(id: string): Observable<Medication> {
    return this.http.get<ApiResponse<Medication>>(this.url + '/' + id).pipe(map(res => res.data));
  }

  create(request: MedicationRequest): Observable<Medication> {
    return this.http.post<ApiResponse<Medication>>(this.url, request).pipe(map(res => res.data));
  }

  update(id: string, request: MedicationRequest): Observable<Medication> {
    return this.http.put<ApiResponse<Medication>>(this.url + '/' + id, request).pipe(map(res => res.data));
  }

  delete(id: string): Observable<void> {
    const params = new HttpParams().set('id', id);
    return this.http.delete<ApiResponse<null>>(this.url, { params: params }).pipe(map(() => undefined));
  }
}
