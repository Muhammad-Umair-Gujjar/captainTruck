import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/coming_soon.dart';
import '../../auth/presentation/bloc/auth_bloc.dart';
import '../../bootstrap/presentation/bootstrap_page.dart';
import '../../health/presentation/bloc/health_bloc.dart';
import '../../notifications/data/push_sync_service.dart';
import 'bloc/profile_bloc.dart';

class ProfilePage extends StatefulWidget {
  const ProfilePage({super.key, this.embedded = false});

  final bool embedded;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  final _formKey = GlobalKey<FormState>();
  final _fullName = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  var _seeded = false;

  @override
  void dispose() {
    _fullName.dispose();
    _email.dispose();
    _phone.dispose();
    super.dispose();
  }

  void _seedFrom(ProfileState state) {
    if (_seeded || state.user == null) return;
    _fullName.text = state.user!.fullName;
    _email.text = state.user!.email;
    _phone.text = state.user!.phone ?? '';
    _seeded = true;
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.embedded ? 'Profile' : 'My profile'),
            Text(
              'Account and preferences',
              style: textTheme.bodySmall?.copyWith(color: AppColors.muted),
            ),
          ],
        ),
        automaticallyImplyLeading: !widget.embedded,
      ),
      body: SafeArea(
        child: BlocConsumer<ProfileBloc, ProfileState>(
          listener: (context, state) {
            if (state.status == ProfileStatus.saved && state.user != null) {
              context.read<AuthBloc>().add(AuthUserSynced(state.user!));
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.message ?? 'Saved')),
              );
            } else if (state.status == ProfileStatus.failure &&
                state.message != null) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.message!)),
              );
            }
          },
          builder: (context, state) {
            _seedFrom(state);
            if (state.status == ProfileStatus.loading ||
                state.status == ProfileStatus.initial) {
              return const Center(child: CircularProgressIndicator());
            }
            if (state.status == ProfileStatus.failure && state.user == null) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        state.message ?? 'Failed to load profile',
                        textAlign: TextAlign.center,
                        style: textTheme.bodyMedium?.copyWith(
                          color: AppColors.muted,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.md),
                      SizedBox(
                        width: 160,
                        child: AppButton(
                          label: 'Retry',
                          expanded: false,
                          onPressed: () => context
                              .read<ProfileBloc>()
                              .add(const ProfileStarted()),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }

            final user = state.user;
            final initial = (user?.fullName.isNotEmpty == true
                    ? user!.fullName[0]
                    : '?')
                .toUpperCase();

            return ListView(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.md,
                AppSpacing.xs,
                AppSpacing.md,
                AppSpacing.xl,
              ),
              children: [
                _ProfileHero(
                  initial: initial,
                  fullName: user?.fullName ?? 'Customer',
                  email: user?.email ?? '',
                  phone: user?.phone,
                ),
                const SizedBox(height: AppSpacing.md),
                AppCard(
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Update details',
                          style: textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          'Keep your contact info current for drivers and support.',
                          style: textTheme.bodySmall?.copyWith(
                            color: AppColors.muted,
                          ),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        TextFormField(
                          controller: _fullName,
                          textCapitalization: TextCapitalization.words,
                          decoration: const InputDecoration(
                            labelText: 'Full name',
                          ),
                          validator: (v) {
                            if (v == null || v.trim().length < 2) {
                              return 'Enter your name';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        TextFormField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          decoration: const InputDecoration(
                            labelText: 'Email',
                          ),
                          validator: (v) {
                            if (v == null || !v.contains('@')) {
                              return 'Enter a valid email';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        TextFormField(
                          controller: _phone,
                          keyboardType: TextInputType.phone,
                          decoration: const InputDecoration(
                            labelText: 'Phone (optional)',
                          ),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        AppButton(
                          label: 'Save profile',
                          loading: state.busy,
                          onPressed: state.busy
                              ? null
                              : () {
                                  if (!_formKey.currentState!.validate()) {
                                    return;
                                  }
                                  context.read<ProfileBloc>().add(
                                        ProfileSaveSubmitted(
                                          fullName: _fullName.text,
                                          email: _email.text,
                                          phone: _phone.text,
                                        ),
                                      );
                                },
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                AppCard(
                  padding: EdgeInsets.zero,
                  child: Material(
                    color: Colors.transparent,
                    child: Column(
                      children: [
                      _SettingsTile(
                        icon: Icons.place_outlined,
                        title: 'Saved locations',
                        subtitle: 'Home, Office, Warehouse',
                        onTap: () =>
                            showComingSoon(context, 'Saved locations'),
                      ),
                      const Divider(height: 1, indent: 56),
                      _SettingsTile(
                        icon: Icons.tune_rounded,
                        title: 'Booking preferences',
                        subtitle: 'Default truck and notes',
                        onTap: () =>
                            showComingSoon(context, 'Booking preferences'),
                      ),
                      const Divider(height: 1, indent: 56),
                      _SettingsTile(
                        icon: Icons.notifications_none_rounded,
                        title: 'Notifications',
                        subtitle: 'Trip and offer alerts',
                        onTap: () => showComingSoon(
                          context,
                          'Notification settings',
                        ),
                      ),
                      const Divider(height: 1, indent: 56),
                      _SettingsTile(
                        icon: Icons.lock_outline_rounded,
                        title: 'Account & privacy',
                        subtitle: 'Password and personal data',
                        onTap: () =>
                            showComingSoon(context, 'Account & privacy'),
                      ),
                      const Divider(height: 1, indent: 56),
                      _SettingsTile(
                        icon: Icons.help_outline_rounded,
                        title: 'Help & support',
                        subtitle: 'FAQs and operations assistance',
                        onTap: () =>
                            showComingSoon(context, 'Help & support'),
                      ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                const _PushStatusCard(),
                const SizedBox(height: AppSpacing.sm),
                AppButton(
                  label: 'API health check',
                  variant: AppButtonVariant.secondary,
                  icon: Icons.monitor_heart_outlined,
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => BlocProvider.value(
                          value: context.read<HealthBloc>(),
                          child: const BootstrapPage(),
                        ),
                      ),
                    );
                  },
                ),
                const SizedBox(height: AppSpacing.sm),
                AppButton(
                  label: 'Sign out',
                  variant: AppButtonVariant.secondary,
                  icon: Icons.logout_rounded,
                  onPressed: () => context
                      .read<AuthBloc>()
                      .add(const AuthLogoutRequested()),
                ),
                const SizedBox(height: AppSpacing.lg),
                Text(
                  'Captain Truck · Customer',
                  textAlign: TextAlign.center,
                  style: textTheme.bodySmall?.copyWith(
                    color: AppColors.muted,
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _ProfileHero extends StatelessWidget {
  const _ProfileHero({
    required this.initial,
    required this.fullName,
    required this.email,
    this.phone,
  });

  final String initial;
  final String fullName;
  final String email;
  final String? phone;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final phoneLabel = (phone ?? '').trim();

    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        borderRadius: AppRadii.xlAll,
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            AppColors.navy,
            AppColors.navy2,
            AppColors.navyMid,
          ],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 32,
                backgroundColor: AppColors.orange,
                child: Text(
                  initial,
                  style: textTheme.headlineSmall?.copyWith(
                    color: AppColors.white,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      fullName,
                      style: textTheme.titleLarge?.copyWith(
                        color: AppColors.white,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      email,
                      style: textTheme.bodyMedium?.copyWith(
                        color: AppColors.white.withValues(alpha: 0.75),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          Wrap(
            spacing: AppSpacing.xs,
            runSpacing: AppSpacing.xs,
            children: [
              const AppBadge(
                label: 'Customer',
                tone: AppBadgeTone.orange,
              ),
              if (phoneLabel.isNotEmpty)
                AppBadge(
                  label: phoneLabel,
                  tone: AppBadgeTone.navy,
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SettingsTile extends StatelessWidget {
  const _SettingsTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return ListTile(
      contentPadding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.xxs,
      ),
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: AppColors.orangeSoft,
          borderRadius: AppRadii.smAll,
        ),
        child: Icon(icon, color: AppColors.orangeDeep, size: 22),
      ),
      title: Text(
        title,
        style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
      ),
      subtitle: Text(
        subtitle,
        style: textTheme.bodySmall?.copyWith(color: AppColors.muted),
      ),
      trailing: const Icon(
        Icons.chevron_right_rounded,
        color: AppColors.muted,
      ),
      onTap: onTap,
    );
  }
}

class _PushStatusCard extends StatelessWidget {
  const _PushStatusCard();

  @override
  Widget build(BuildContext context) {
    final push = context.read<PushSyncService>();
    final textTheme = Theme.of(context).textTheme;

    return StreamBuilder<PushSyncStatus>(
      stream: push.statusStream,
      initialData: push.status,
      builder: (context, snapshot) {
        final status = snapshot.data ?? push.status;
        final (label, tone) = switch (status) {
          PushSyncStatus.idle => ('Idle', AppBadgeTone.muted),
          PushSyncStatus.syncing => ('Syncing…', AppBadgeTone.amber),
          PushSyncStatus.registered => ('Token registered', AppBadgeTone.green),
          PushSyncStatus.unavailable => ('Unavailable', AppBadgeTone.muted),
          PushSyncStatus.failed => ('Failed', AppBadgeTone.orange),
        };
        final server = push.serverConfigured == null
            ? 'unknown'
            : (push.serverConfigured! ? 'yes' : 'no');

        return AppCard(
          shadow: false,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Push notifications',
                      style: textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  AppBadge(label: label, tone: tone),
                ],
              ),
              const SizedBox(height: AppSpacing.xs),
              Text(
                'Server FCM configured: $server',
                style: textTheme.bodySmall?.copyWith(color: AppColors.muted),
              ),
              if (push.lastError != null) ...[
                const SizedBox(height: AppSpacing.xxs),
                Text(
                  push.lastError!,
                  style: textTheme.bodySmall?.copyWith(
                    color: AppColors.red,
                  ),
                ),
              ],
              const SizedBox(height: AppSpacing.sm),
              AppButton(
                label: 'Retry push sync',
                variant: AppButtonVariant.secondary,
                onPressed: () => context.read<PushSyncService>().start(),
              ),
            ],
          ),
        );
      },
    );
  }
}
