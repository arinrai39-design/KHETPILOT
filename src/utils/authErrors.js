/**
 * Maps Supabase Auth errors to clear, localized messages.
 * Never swallows or fakes success for server-side errors (like email rate limits).
 */
export function getAuthErrorMessage(err, t) {
  if (!err) return t('errors.loginFailed');
  const code = String(err.code || '').toLowerCase();
  const msg = String(err.message || err).toLowerCase();

  if (err.message === 'SUPABASE_NOT_CONFIGURED' || msg.includes('supabase_not_configured')) {
    return t('errors.supabaseMissing');
  }
  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    msg.includes('rate limit') ||
    msg.includes('email rate') ||
    msg.includes('too many requests')
  ) {
    return t('errors.emailRateLimit');
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return t('errors.emailNotConfirmed');
  }
  if (code === 'user_already_exists' || msg.includes('already registered') || msg.includes('already exists')) {
    return t('errors.emailAlreadyExists');
  }
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return t('errors.loginFailed');
  }

  return err.message || t('errors.loginFailed');
}
