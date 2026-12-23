import { api } from '@/lib/api';
export type BlogPost = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  authorName?: string;
  revision: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
};
export type BlogPage = { items: BlogPost[]; page: number; totalPages: number; total: number };
export type BlogPayload = Pick<
  BlogPost,
  | 'title'
  | 'authorName'
  | 'excerpt'
  | 'content'
  | 'category'
  | 'tags'
  | 'coverImageUrl'
  | 'coverImageAlt'
  | 'seoTitle'
  | 'seoDescription'
  | 'status'
>;
export const blogAdminService = {
  list: (page = 1, limit = 12) => api<BlogPage>(`/v1/admin/blog?page=${page}&limit=${limit}`),
  get: (id: string) => api<BlogPost>(`/v1/admin/blog/${id}`),
  create: (payload: BlogPayload) =>
    api<BlogPost>('/v1/admin/blog', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: string, payload: BlogPayload) =>
    api<BlogPost>(`/v1/admin/blog/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  uploadImage: (file: File) => {
    const body = new FormData();
    body.append('image', file);
    return api<{ imageUrl: string }>('/v1/admin/blog/image', { method: 'POST', body });
  },
};
