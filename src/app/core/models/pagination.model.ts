export interface PaginationInfo {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/** PaginatedResponseDto from the API. */
export interface PaginatedResponse<T> {
  entries: T[];
  paginationInfo: PaginationInfo;
}

export interface PageQuery {
  /** 0-based. */
  page: number;
  size: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  keyword?: string;
}
