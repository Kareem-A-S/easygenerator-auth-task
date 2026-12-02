import { LogOut } from 'lucide-react';
import type { User } from '@/shared/auth/types';
import { useSignOut } from '@/shared/auth/useAuthActions';
import { useSessionContext } from '@/shared/auth/session-context';
import { BrandLogo, Button, ThemeToggle } from '@/shared/ui';
import styles from './TopBar.module.css';

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export function TopBar({ user }: { user: User }) {
  const signOut = useSignOut();
  const { leaving } = useSessionContext();

  return (
    <header className={styles.bar}>
      <BrandLogo to="/app" />
      <div className={styles.actions}>
        <span className={styles.user} title={user.email}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(user.name)}
          </span>
          <span className={styles.name}>{user.name}</span>
        </span>
        <ThemeToggle />
        <Button
          variant="secondary"
          className={styles.logout}
          onClick={() => signOut.mutate()}
          loading={leaving}
          aria-label="Sign out"
        >
          <LogOut size={16} strokeWidth={2.5} aria-hidden="true" />
          <span className={styles.logoutText}>Sign out</span>
        </Button>
      </div>
    </header>
  );
}
