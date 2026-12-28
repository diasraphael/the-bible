/** What the account service says went wrong. */
type AuthError = { name?: string; code?: string; status?: number; message: string }

export const alreadyHasAccount = 'There is already an account with that email. Sign in instead.'

/** Whether an error only means there is no connection. */
export function isConnectionError(error: { name?: string; message: string }): boolean {
  return error.name === 'AuthRetryableFetchError' || error.message === 'Failed to fetch' || error.message.includes('NetworkError')
}

/** An error from signing in or making an account, in words for the person (the same as Roots). */
export function describeSignInError(error: AuthError): string {
  if (isConnectionError(error)) return 'Could not reach the sign-in service. Check your connection and try again.'
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') {
    return 'Too many sign-in emails were sent. Wait a little, then try again.'
  }
  if (error.code === 'email_address_invalid') return 'That email address does not look right.'
  if (error.code === 'invalid_credentials') return 'The email or password is not right.'
  if (error.code === 'email_not_confirmed') return 'Confirm your email first: open the link we sent you, then sign in.'
  if (error.code === 'user_already_exists') return alreadyHasAccount
  if (error.code === 'weak_password') return 'That password is too easy to guess. Try a longer one.'
  return error.message
}
