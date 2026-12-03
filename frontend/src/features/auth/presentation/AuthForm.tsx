import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { mapAuthError, type FormAlert } from '@/features/auth/domain/auth-errors';
import {
  signInSchema,
  signUpSchema,
  type AuthFormValues,
} from '@/features/auth/domain/auth.schemas';
import { useSignIn, useSignUp } from '@/shared/auth/useAuthActions';
import { reveal } from '@/shared/motion/presets';
import { Alert, Button, Field, PasswordInput, PasswordStrength } from '@/shared/ui';
import type { AuthMode } from './auth-mode';
import styles from './AuthForm.module.css';

/**
 * One form, two modes. Switching mode keeps the email, clears the password,
 * grows/shrinks the Name field, and swaps the validation schema.
 * On success the session is seeded and the PublicOnlyRoute guard redirects.
 */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === 'signup';
  const location = useLocation();
  const signIn = useSignIn();
  const signUp = useSignUp();
  const pending = signIn.isPending || signUp.isPending;

  // Both schemas validate a subset of AuthFormValues; one typed boundary for the form.
  const resolver = useMemo(
    () =>
      (isSignUp ? zodResolver(signUpSchema) : zodResolver(signInSchema)) as Resolver<AuthFormValues>,
    [isSignUp],
  );

  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    resetField,
    formState: { errors, isSubmitted },
  } = useForm<AuthFormValues>({
    resolver,
    mode: 'onTouched', // first validation when leaving a field…
    reValidateMode: 'onChange', // …then live while the user fixes it
    shouldUnregister: true, // Name is dropped entirely in sign-in mode
    // RHF focuses by *registration* order; Name registers last (it appears on mode switch),
    // so we focus the first invalid field in *DOM* order ourselves (see focusFirstInvalid).
    shouldFocusError: false,
    defaultValues: { email: '', name: '', password: '' },
  });

  const password = useWatch({ control, name: 'password' }) ?? '';

  /**
   * Move focus to the first invalid field as it appears on screen, once React has committed
   * the errors. The request is React state, set in the same tick as setError, so this form
   * re-renders in the very commit that shows the errors and the effect runs right after it.
   * (A timer/animation frame can fire before that commit; a ref alone wouldn't re-render the
   * form, because RHF re-renders only the fields whose errors changed.)
   */
  const [focusRequest, setFocusRequest] = useState<{ form: HTMLFormElement } | null>(null);
  const focusFirstInvalid = (form: HTMLFormElement) => setFocusRequest({ form });
  useEffect(() => {
    if (!focusRequest) return;
    focusRequest.form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  // Mode switch: keep email, clear password (never carry a secret across), reset feedback.
  useEffect(() => {
    resetField('password');
    clearErrors();
    signIn.reset();
    signUp.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run on mode change only
  }, [mode]);

  const submit = async (values: AuthFormValues, form: HTMLFormElement) => {
    clearErrors('root');
    try {
      if (isSignUp) {
        await signUp.mutateAsync({ email: values.email, name: values.name ?? '', password: values.password });
      } else {
        await signIn.mutateAsync({ email: values.email, password: values.password });
      }
      // Success: the session is seeded and the PublicOnlyRoute guard redirects.
    } catch (error) {
      const { fieldErrors, alert } = mapAuthError(error);
      for (const [field, fieldError] of Object.entries(fieldErrors)) {
        setError(field as keyof AuthFormValues, fieldError);
      }
      if (alert) setError('root.server', { type: alert.tone, message: alert.message });
      focusFirstInvalid(form);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    return handleSubmit(
      (values) => submit(values, form),
      () => focusFirstInvalid(form),
    )(event);
  };

  const alert: FormAlert | undefined = errors.root?.server?.message
    ? { tone: errors.root.server.type === 'info' ? 'info' : 'error', message: errors.root.server.message }
    : undefined;

  const emailError =
    errors.email?.type === 'taken' ? (
      <>
        {errors.email.message}.{' '}
        <Link to="/signin" replace state={location.state} className={styles.inlineLink}>
          Sign in instead
        </Link>
      </>
    ) : (
      errors.email?.message
    );

  return (
    <form
      className={styles.form}
      onSubmit={onSubmit}
      noValidate // we render accessible errors ourselves
      aria-busy={pending || undefined}
      aria-label={isSignUp ? 'Create account' : 'Sign in'}
    >
      <Field
        id="email"
        label="Email"
        error={emailError}
        inputProps={{
          ...register('email', { onChange: () => clearErrors('root') }),
          type: 'email',
          inputMode: 'email',
          placeholder: 'you@company.com',
          autoComplete: 'email',
          autoCapitalize: 'none',
          autoCorrect: 'off',
          spellCheck: false,
          required: true,
          icon: <Mail size={18} />,
        }}
      />

      <AnimatePresence initial={false}>
        {isSignUp && (
          <motion.div key="name" className={styles.collapsible} {...reveal}>
            <Field
              id="name"
              label="Full name"
              error={errors.name?.message}
              inputProps={{
                ...register('name', { onChange: () => clearErrors('root') }),
                placeholder: 'Jane Doe',
                autoComplete: 'name',
                autoCapitalize: 'words',
                autoCorrect: 'off',
                spellCheck: false,
                required: true,
                icon: <User size={18} />,
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <Field
        id="password"
        label="Password"
        error={errors.password?.message}
        hint={
          <AnimatePresence initial={false}>
            {isSignUp && (
              <motion.div key="strength" className={styles.collapsible} {...reveal}>
                <PasswordStrength password={password} />
              </motion.div>
            )}
          </AnimatePresence>
        }
      >
        {(fieldControl) => (
          <PasswordInput
            {...fieldControl}
            {...register('password', { onChange: () => clearErrors('root') })}
            placeholder={isSignUp ? 'Create a password' : 'Your password'}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required
            icon={<Lock size={18} />}
          />
        )}
      </Field>

      <AnimatePresence initial={false}>
        {alert && (
          <Alert key={alert.message} tone={alert.tone}>
            {alert.message}
          </Alert>
        )}
      </AnimatePresence>

      <Button
        type="submit"
        fullWidth
        loading={pending}
        loadingText={isSignUp ? 'Creating account…' : 'Signing in…'}
      >
        {isSignUp ? 'Create account' : 'Sign in'}
        <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
      </Button>

      {/* Polite summary for screen-reader users after a failed submit. */}
      <p className="visually-hidden" aria-live="polite">
        {isSubmitted && Object.keys(errors).filter((k) => k !== 'root').length > 0
          ? 'Please fix the highlighted fields.'
          : ''}
      </p>
    </form>
  );
}
