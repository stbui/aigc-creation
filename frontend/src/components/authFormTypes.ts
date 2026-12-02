export interface AuthForm {
  email: string;
  password: string;
  emailCode?: string;
  name?: string;
  phone?: string;
  smsCode?: string;
  agreed?: boolean;
}
