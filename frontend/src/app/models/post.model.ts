import { Pagination } from './api.model';

export interface Reply {
  id: number;
  post_id: number;
  user_id: number;
  parent_id?: number | null;
  content: string;
  author: string;
  is_anonymous: boolean;
  like_count: number;
  created_at?: string | null;
  children: Reply[];
}

export interface Post {
  id: number;
  user_id: number;
  title: string;
  content: string;
  category: string;
  tags?: string | null;
  author: string;
  is_anonymous: boolean;
  view_count: number;
  like_count: number;
  reply_count: number;
  is_pinned: boolean;
  is_featured: boolean;
  liked: boolean;
  created_at?: string | null;
  replies?: Reply[];
}

export interface PostListPayload {
  posts: Post[];
  pagination: Pagination;
}

export interface PostPayload {
  post: Post;
}
