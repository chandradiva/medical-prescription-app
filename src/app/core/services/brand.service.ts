import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/auth.model';
import { Brand, BrandRequest } from '../models/brand.model';
import { PageQuery, PaginatedResponse } from '../models/pagination.model';

@Injectable({ providedIn: 'root' })
export class BrandService {

  private readonly url = environment.apiUrl + '/brands';

  constructor(private http: HttpClient) {}

  getList(query: PageQuery): Observable<PaginatedResponse<Brand>> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('size', String(query.size))
      .set('sortBy', query.sortBy || 'name')
      .set('sortOrder', query.sortOrder || 'ASC');
    if (query.keyword) {
      params = params.set('keyword', query.keyword);
    }
    return this.http.get<ApiResponse<PaginatedResponse<Brand>>>(this.url, { params: params })
      .pipe(map(res => res.data));
  }

  getAll(): Observable<Brand[]> {
    return this.http.get<ApiResponse<Brand[]>>(this.url + '/list').pipe(map(res => res.data || []));
  }

  getById(id: string): Observable<Brand> {
    return this.http.get<ApiResponse<Brand>>(this.url + '/' + id).pipe(map(res => res.data));
  }

  create(request: BrandRequest): Observable<Brand> {
    return this.http.post<ApiResponse<Brand>>(this.url, request).pipe(map(res => res.data));
  }

  update(id: string, request: BrandRequest): Observable<Brand> {
    return this.http.put<ApiResponse<Brand>>(this.url + '/' + id, request).pipe(map(res => res.data));
  }

  delete(id: string): Observable<void> {
    const params = new HttpParams().set('id', id);
    return this.http.delete<ApiResponse<null>>(this.url, { params: params }).pipe(map(() => undefined));
  }
}
