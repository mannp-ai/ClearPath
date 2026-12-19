// Shown on the home page, and on /faqs until administrators publish their own.
export const QUESTIONS = [
  ['Who is ClearPath for?', 'People repaying student loans, mainly in the United States, who want to see what their choices could cost before making them.'],
  ['What does ClearPath not do?', 'It does not lend money, arrange refinancing, take or move payments, or connect to your bank or loan servicer.'],
  ['Does it cost anything?', 'The basics are free. Saved plans, reminders and PDF reports are part of Pro: ₹100 for 30 days or ₹799 for a year. The Pricing page shows what is free right now.'],
  ['What do I need to start?', 'The balance, interest rate and minimum monthly payment for each loan. No account numbers or Social Security number.'],
  ['Does it cover federal repayment plans?', 'Partly. It estimates the Standard plans and the Repayment Assistance Plan from published rules, and says how well each rule could be verified. It does not model forgiveness programs such as PSLF, and your servicer decides your actual plan and payment.'],
  ['Are the results guaranteed?', 'No. They are estimates from the figures you enter. Your loan servicer decides your actual terms.'],
];

// Only on /faqs, so the home page stays short. Grouped as [heading, [question, answer][]].
export const MORE_QUESTIONS: [string, [string, string][]][] = [
  ['Signing in', [
    ['I signed up. Why can I not sign in yet?', 'Open the link in the verification email and enter the password you chose. The link works for 24 hours.'],
    ['Why does verifying my email ask for my password?', 'It shows that the person opening the link is the person who signed up. If you did not create the account, use "Forgot password" to take it over.'],
    ['I forgot my password. What do I do?', 'Choose "Forgot password?" on the sign-in page. The reset link works for 60 minutes and signs out your other sessions.'],
    ['Why am I told to wait before trying again?', 'After 10 wrong passwords for one email address, sign-in pauses for 15 minutes. Emails for sign-up and password reset are limited too, so nobody can flood your inbox.'],
    ['Can I add two-step sign-in?', 'If you use "Continue with Google", turn on 2-Step Verification in your Google account. ClearPath\'s own authenticator codes are currently for staff accounts.'],
  ]],
  ['Your data', [
    ['What does ClearPath store about me?', 'Your email address, your name if you give one, your preferences, and the loans, plans and reminders you save. It never asks for a Social Security number or bank login.'],
    ['How is my account protected?', 'Passwords are stored only as a one-way hash, and your sign-in is kept in cookies that page scripts cannot read. No online service can promise complete security, so use a password you do not use elsewhere.'],
    ['Can I download my data?', 'Yes. Sign in, open Settings and choose "Download my data". You get one file with your account details and everything saved in it.'],
    ['Can I delete my account?', 'Yes. In Settings, choose "Delete my account" and confirm with your password, or your email address if you only use Google. Your account, loans, plans and reminders are removed and cannot be recovered.'],
    ['Does deleting my account remove messages I sent you?', 'No. Contact-form messages and job applications are kept separately from accounts. Use the Customer support page to ask for them to be removed.'],
  ]],
  ['Saving your work', [
    ['How many loans and plans can I save?', 'Up to 50 loans and 50 saved repayment plans. Delete an old plan to make room for a new one.'],
  ]],
];
