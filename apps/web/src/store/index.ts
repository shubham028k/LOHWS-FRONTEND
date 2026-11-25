export interface AuthState {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: 'DONOR' | 'NGO' | 'REQUIREMENT_TAKER' | 'SUPER_ADMIN';
    isKycVerified: boolean;
  } | null;
  accessToken: string | null;
  isAuthenticated: boolean;
}

const STORAGE_KEY = 'lohws_auth_state';

class StoreManager {
  private state: AuthState = {
    user: null,
    accessToken: null,
    isAuthenticated: false,
  };

  private listeners: Array<() => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          this.state = { ...this.state, ...parsed };
        }
      } catch (err) {
        console.error('Failed to load auth state from storage', err);
      }
    }
  }

  public getState(): AuthState {
    return this.state;
  }

  public setAuth(user: AuthState['user'], accessToken: string): void {
    this.state = {
      user,
      accessToken,
      isAuthenticated: !!user && !!accessToken,
    };
    this.persist();
    this.notify();
  }

  public clearAuth(): void {
    this.state = {
      user: null,
      accessToken: null,
      isAuthenticated: false,
    };
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private persist(): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (err) {
        console.error('Failed to persist auth state', err);
      }
    }
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const authStore = new StoreManager();
