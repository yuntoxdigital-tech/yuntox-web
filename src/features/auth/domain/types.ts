export interface Credentials {
  phone: string;
  password: string;
}

/** A one-time code sent to a phone and waiting to be verified. */
export interface CodeChallenge {
  id: string;
  phone: string;
}

/** Short-lived permission to choose a new password. */
export interface RecoveryGrant {
  token: string;
}

export interface AuthGateway {
  signIn(credentials: Credentials): Promise<void>;
  startRegistration(credentials: Credentials): Promise<CodeChallenge>;
  resendRegistration(challenge: CodeChallenge): Promise<CodeChallenge>;
  /** Signs the new account in when the code is correct. */
  verifyRegistration(challenge: CodeChallenge, code: string): Promise<void>;
  /** For a phone already confirmed on an invitation: the account is created without another code. */
  registerConfirmed(credentials: Credentials, proof: string): Promise<void>;
  /** Answers the same way whether or not the account exists. */
  startRecovery(phone: string): Promise<CodeChallenge>;
  verifyRecovery(challenge: CodeChallenge, code: string): Promise<RecoveryGrant>;
  resetPassword(grant: RecoveryGrant, password: string): Promise<void>;
  signOut(): Promise<void>;
}
