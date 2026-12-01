import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_button.dart';
import 'widgets/auth_chrome.dart';

/// Forgot-password screen (UI only). Reset API is not wired — actions toast
/// “coming soon” so Figma chrome stays complete without breaking AuthBloc.
class ForgotPasswordPage extends StatefulWidget {
  const ForgotPasswordPage({super.key, this.initialEmail});

  final String? initialEmail;

  @override
  State<ForgotPasswordPage> createState() => _ForgotPasswordPageState();
}

class _ForgotPasswordPageState extends State<ForgotPasswordPage> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _email;

  @override
  void initState() {
    super.initState();
    _email = TextEditingController(text: widget.initialEmail ?? '');
  }

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  void _onSendLink() {
    if (!_formKey.currentState!.validate()) return;
    showComingSoon(context, 'Password reset email');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: AuthFormShell(
        top: Row(
          children: [
            IconButton(
              onPressed: () => Navigator.of(context).maybePop(),
              icon: const Icon(Icons.arrow_back_rounded),
              color: AppColors.white,
            ),
            const Expanded(child: AuthBrandMark(compact: true)),
          ],
        ),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Forgot password',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: AppSpacing.xxs),
              Text(
                'Enter the email on your customer account and we’ll send a reset link.',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppColors.muted,
                    ),
              ),
              const SizedBox(height: AppSpacing.lg),
              TextFormField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                autofillHints: const [AutofillHints.email],
                textInputAction: TextInputAction.done,
                onFieldSubmitted: (_) => _onSendLink(),
                decoration: const InputDecoration(
                  labelText: 'Email address',
                  hintText: 'you@example.com',
                  prefixIcon: Icon(Icons.mail_outline_rounded),
                ),
                validator: (v) {
                  if (v == null || !v.contains('@')) {
                    return 'Enter a valid email';
                  }
                  return null;
                },
              ),
              const SizedBox(height: AppSpacing.lg),
              AppButton(
                label: 'Send reset link',
                icon: Icons.mark_email_unread_outlined,
                onPressed: _onSendLink,
              ),
              const SizedBox(height: AppSpacing.md),
              AuthGoogleButton(),
              const SizedBox(height: AppSpacing.md),
              TextButton(
                onPressed: () => Navigator.of(context).maybePop(),
                child: const Text('Back to sign in'),
              ),
              const SizedBox(height: AppSpacing.sm),
              AuthLegalLinks(
                onTerms: () => showComingSoon(context, 'Terms of Service'),
                onPrivacy: () => showComingSoon(context, 'Privacy Policy'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
