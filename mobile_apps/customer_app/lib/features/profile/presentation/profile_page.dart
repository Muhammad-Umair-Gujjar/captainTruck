import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/coming_soon.dart';
import '../../../core/widgets/glass_panel.dart';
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
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        title: Text(widget.embedded ? 'Profile' : 'My profile'),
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
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(state.message ?? 'Failed to load profile'),
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: () => context
                          .read<ProfileBloc>()
                          .add(const ProfileStarted()),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              );
            }

            final user = state.user;

            return ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppCard(
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 28,
                        backgroundColor: AppColors.navy,
                        child: Text(
                          (user?.fullName.isNotEmpty == true
                                  ? user!.fullName[0]
                                  : '?')
                              .toUpperCase(),
                          style: const TextStyle(
                            color: AppColors.white,
                            fontWeight: FontWeight.w800,
                            fontSize: 22,
                          ),
                        ),
                      ),
                      const SizedBox(width: AppSpacing.md),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              user?.fullName ?? 'Customer',
                              style: Theme.of(context)
                                  .textTheme
                                  .titleLarge
                                  ?.copyWith(fontWeight: FontWeight.w800),
                            ),
                            Text(
                              user?.email ?? '',
                              style: const TextStyle(color: AppColors.muted),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                GlassPanel(
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Update details',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        TextFormField(
                          controller: _fullName,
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
                Material(
                  color: AppColors.white,
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(20),
                    side: const BorderSide(color: AppColors.line),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    children: [
                      _SettingsTile(
                        icon: Icons.place_outlined,
                        title: 'Saved locations',
                        subtitle: 'Home, Office, Warehouse',
                        onTap: () =>
                            showComingSoon(context, 'Saved locations'),
                      ),
                      const Divider(height: 1),
                      _SettingsTile(
                        icon: Icons.tune_rounded,
                        title: 'Booking preferences',
                        subtitle: 'Default truck and notes',
                        onTap: () =>
                            showComingSoon(context, 'Booking preferences'),
                      ),
                      const Divider(height: 1),
                      _SettingsTile(
                        icon: Icons.notifications_none_rounded,
                        title: 'Notifications',
                        subtitle: 'Trip and offer alerts',
                        onTap: () => showComingSoon(
                            context, 'Notification settings'),
                      ),
                      const Divider(height: 1),
                      _SettingsTile(
                        icon: Icons.lock_outline_rounded,
                        title: 'Account & privacy',
                        subtitle: 'Password and personal data',
                        onTap: () =>
                            showComingSoon(context, 'Account & privacy'),
                      ),
                      const Divider(height: 1),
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
                const SizedBox(height: AppSpacing.md),
                const _PushStatusCard(),
                const SizedBox(height: AppSpacing.sm),
                AppButton(
                  label: 'API health check',
                  variant: AppButtonVariant.secondary,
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
                  onPressed: () => context
                      .read<AuthBloc>()
                      .add(const AuthLogoutRequested()),
                ),
                const SizedBox(height: AppSpacing.md),
                Text(
                  'Captain Truck · Customer',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppTheme.inkMuted,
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
    return ListTile(
      leading: Icon(icon, color: AppColors.orange),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
      subtitle: Text(subtitle),
      trailing: const Icon(Icons.chevron_right_rounded),
      onTap: onTap,
    );
  }
}

class _PushStatusCard extends StatelessWidget {
  const _PushStatusCard();

  @override
  Widget build(BuildContext context) {
    final push = context.read<PushSyncService>();
    return StreamBuilder<PushSyncStatus>(
      stream: push.statusStream,
      initialData: push.status,
      builder: (context, snapshot) {
        final status = snapshot.data ?? push.status;
        final label = switch (status) {
          PushSyncStatus.idle => 'Idle',
          PushSyncStatus.syncing => 'Syncing…',
          PushSyncStatus.registered => 'Token registered',
          PushSyncStatus.unavailable => 'Unavailable',
          PushSyncStatus.failed => 'Failed',
        };
        final server = push.serverConfigured == null
            ? 'unknown'
            : (push.serverConfigured! ? 'yes' : 'no');
        return AppCard(
          shadow: false,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Push notifications',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: AppSpacing.xs),
              Text('Status: $label'),
              Text('Server FCM configured: $server'),
              if (push.lastError != null) ...[
                const SizedBox(height: 4),
                Text(
                  push.lastError!,
                  style: const TextStyle(
                    color: AppTheme.inkMuted,
                    fontSize: 12,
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
