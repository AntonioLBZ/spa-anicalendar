import type { User } from '@/domain/anime';

type UserContextValue = {
    user?: User;
    setUser?: (user: User | undefined) => void;
};

export type { UserContextValue };
