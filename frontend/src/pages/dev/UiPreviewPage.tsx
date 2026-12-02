import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';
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
import './style-lab.css';
import styles from './UiPreviewPage.module.css';

const STYLES = [
  { id: 'original', label: 'Original', note: 'Nunito · bordered' },
  { id: 'editorial', label: 'A · Editorial', note: 'Bricolage + Figtree · paper fields' },
  { id: 'sticker', label: 'B · Sticker', note: 'Outfit · ink outlines, hard shadows' },
  { id: 'pill', label: 'C · Pill', note: 'Plus Jakarta · their site, refined' },
] as const;
type StyleId = (typeof STYLES)[number]['id'];

/** DEV ONLY (route registered only in development): every design-system primitive on one page. */
export function UiPreviewPage() {
  const [password, setPassword] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(false);
  const [style, setStyle] = useState<StyleId>(
    () => (sessionStorage.getItem('style-lab') as StyleId | null) ?? 'original',
  );

  useEffect(() => {
    const root = document.documentElement;
    if (style === 'original') delete root.dataset.style;
    else root.dataset.style = style;
    sessionStorage.setItem('style-lab', style);
    return () => {
      delete root.dataset.style;
    };
  }, [style]);

  return (
    <AuthCanvas>
      <main id="main" tabIndex={-1} className={styles.page}>
        <header className={styles.header}>
          <BrandLogo to="/_ui" />
          <ThemeToggle />
        </header>

        <div className={styles.switcher} role="radiogroup" aria-label="Visual style">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={style === s.id}
              className={styles.option}
              onClick={() => setStyle(s.id)}
              title={s.note}
            >
              {s.label}
            </button>
          ))}
        </div>

        <h1 className={styles.title}>
          Create your <Swoosh>account</Swoosh>
        </h1>
        <p className={styles.lead}>Build engaging courses in minutes — no design skills needed.</p>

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
              icon: <Mail size={18} />,
            }}
          />
          <Field
            id="name"
            label="Full name"
            error={showErrors ? 'Name can only contain letters and single spaces between words' : undefined}
            inputProps={{
              placeholder: 'Jane Doe',
              autoComplete: 'name',
              autoCapitalize: 'words',
              autoCorrect: 'off',
              spellCheck: false,
              icon: <User size={18} />,
            }}
          />
          <Field id="password" label="Password" hint={<PasswordStrength password={password} />}>
            {(control) => (
              <PasswordInput
                {...control}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Create a password"
                icon={<Lock size={18} />}
              />
            )}
          </Field>

          <AnimatePresence>{showErrors && <Alert>Invalid email or password.</Alert>}</AnimatePresence>

          <Button
            fullWidth
            loading={loading}
            loadingText="Creating account…"
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1800);
            }}
          >
            Create account
            <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
          </Button>
          <div className={styles.row}>
            <Button onClick={() => setShowErrors((v) => !v)} variant="secondary">
              Toggle errors
            </Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </GlassCard>
      </main>
    </AuthCanvas>
  );
}
