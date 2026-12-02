import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import {
  Alert,
  AuthCanvas,
  BrandLogo,
  Button,
  Field,
  GlassCard,
  PasswordInput,
  PasswordStrength,
  Swoosh,
  ThemeToggle,
} from '@/shared/ui';
import styles from './UiPreviewPage.module.css';

/** DEV ONLY (route registered only in development): every design-system primitive on one page. */
export function UiPreviewPage() {
  const [password, setPassword] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <AuthCanvas>
      <main id="main" tabIndex={-1} className={styles.page}>
        <header className={styles.header}>
          <BrandLogo to="/_ui" />
          <ThemeToggle />
        </header>

        <h1 className={styles.title}>
          Design <Swoosh>system</Swoosh> preview
        </h1>

        <GlassCard className={styles.card}>
          <Field
            id="email"
            label="Email"
            error={showErrors ? 'Email must be a valid email address' : undefined}
            inputProps={{
              type: 'email',
              placeholder: 'you@company.com',
              autoComplete: 'email',
              autoCapitalize: 'none',
              autoCorrect: 'off',
              spellCheck: false,
            }}
          />
          <Field
            id="name"
            label="Full name"
            error={showErrors ? 'Name can only contain letters and single spaces between words' : undefined}
            inputProps={{ placeholder: 'Jane Doe', autoComplete: 'name', autoCapitalize: 'words', autoCorrect: 'off', spellCheck: false }}
          />
          <Field id="password" label="Password" hint={<PasswordStrength password={password} />}>
            {(control) => (
              <PasswordInput
                {...control}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Create a password"
              />
            )}
          </Field>

          <AnimatePresence>
            {showErrors && <Alert>Invalid email or password.</Alert>}
          </AnimatePresence>

          <div className={styles.row}>
            <Button onClick={() => setShowErrors((v) => !v)} variant="secondary">
              Toggle errors
            </Button>
            <Button
              loading={loading}
              loadingText="Creating account…"
              onClick={() => {
                setLoading(true);
                setTimeout(() => setLoading(false), 1800);
              }}
            >
              Create account
            </Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          <AnimatePresence>
            <Alert tone="success" key="s">
              Account created — welcome aboard.
            </Alert>
            <Alert tone="info" key="i">
              You’ve been signed out to keep your account safe.
            </Alert>
          </AnimatePresence>
        </GlassCard>
      </main>
    </AuthCanvas>
  );
}
