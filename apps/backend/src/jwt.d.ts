import type { User } from './domain.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; sessionId: string };
    user: { sub: string; sessionId: string };
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    currentUser: User | null;
  }
}
