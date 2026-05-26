export interface ApiError {
  status: number;
  details?: unknown;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  error: ApiError | null;
}

export interface Pagination {
  page: number;
  per_page?: number;
  total: number;
  pages: number;
}
