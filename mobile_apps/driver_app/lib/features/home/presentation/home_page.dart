import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/glass_panel.dart';
import '../../auth/presentation/bloc/auth_bloc.dart';
import '../../bootstrap/presentation/bootstrap_page.dart';
import '../../chat/presentation/my_chats_page.dart';
import '../../commissions/data/commissions_repository.dart';
import '../../commissions/presentation/bloc/commissions_bloc.dart';
import '../../commissions/presentation/commissions_page.dart';
import '../../health/presentation/bloc/health_bloc.dart';
import '../../notifications/data/push_sync_service.dart';
import '../../profile/data/profile_repository.dart';
import '../../profile/presentation/bloc/profile_bloc.dart';
import '../../profile/presentation/profile_page.dart';
import '../../trips/data/trips_repository.dart';
import '../../trips/presentation/bloc/my_trips_bloc.dart';
import '../../trips/presentation/my_trips_page.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthBloc>().state.user;
    final profile = user?.driverProfile;

    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Color(0xFFF0FDFA),
                  Color(0xFFE0E7FF),
                  Color(0xFFFEF3C7),
                ],
              ),
            ),
          ),
          SafeArea(
            child: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Hi, ${user?.fullName ?? 'Driver'}',
                            style: Theme.of(context)
                                .textTheme
                                .headlineSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                          Text(
                            user?.email ?? '',
                            style: Theme.of(context)
                                .textTheme
                                .bodySmall
                                ?.copyWith(color: AppTheme.inkMuted),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () => context
                          .read<AuthBloc>()
                          .add(const AuthLogoutRequested()),
                      child: const Text('Sign out'),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                GlassPanel(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Profile',
                        style: Theme.of(context)
                            .textTheme
                            .titleMedium
                            ?.copyWith(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 8),
                      Text('Role: ${user?.role ?? '—'}'),
                      Text('Status: ${user?.status ?? '—'}'),
                      Text(
                        'Phone: ${user?.phone?.isNotEmpty == true ? user!.phone : '—'}',
                      ),
                      Text(
                        'Plate: ${profile?.vehiclePlate?.isNotEmpty == true ? profile!.vehiclePlate : '—'}',
                      ),
                      Text(
                        'Available: ${profile == null ? '—' : (profile.isAvailable ? 'yes' : 'no')}',
                      ),
                      const SizedBox(height: 12),
                      FilledButton.tonal(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) => BlocProvider(
                                create: (ctx) => ProfileBloc(
                                  context.read<ProfileRepository>(),
                                )..add(const ProfileStarted()),
                                child: const ProfilePage(),
                              ),
                            ),
                          );
                        },
                        child: const Text('Edit profile'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => BlocProvider(
                          create: (ctx) => MyTripsBloc(
                            context.read<TripsRepository>(),
                          )..add(const MyTripsStarted()),
                          child: const MyTripsPage(),
                        ),
                      ),
                    );
                  },
                  child: const Text('My assignments'),
                ),
                const SizedBox(height: 8),
                FilledButton.tonal(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const MyChatsPage(),
                      ),
                    );
                  },
                  child: const Text('Chats'),
                ),
                const SizedBox(height: 8),
                FilledButton.tonal(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => BlocProvider(
                          create: (ctx) => CommissionsBloc(
                            repository:
                                context.read<CommissionsRepository>(),
                          )..add(const CommissionsStarted()),
                          child: const CommissionsPage(),
                        ),
                      ),
                    );
                  },
                  child: const Text('My commissions'),
                ),
                const SizedBox(height: 8),
                FilledButton.tonal(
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
                  child: const Text('API health check'),
                ),
                const SizedBox(height: 16),
                const _PushStatusCard(),
              ],
            ),
          ),
        ],
      ),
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
        return GlassPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Push notifications',
                style: Theme.of(context)
                    .textTheme
                    .titleMedium
                    ?.copyWith(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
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
              const SizedBox(height: 12),
              FilledButton.tonal(
                onPressed: () => context.read<PushSyncService>().start(),
                child: const Text('Retry push sync'),
              ),
            ],
          ),
        );
      },
    );
  }
}
