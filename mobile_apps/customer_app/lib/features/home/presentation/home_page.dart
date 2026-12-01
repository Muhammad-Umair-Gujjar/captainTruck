import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/money/pkr.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/coming_soon.dart';
import '../../auth/presentation/bloc/auth_bloc.dart';
import '../../dispatches/data/dispatch_models.dart';
import '../../dispatches/data/dispatches_repository.dart';
import '../../dispatches/presentation/bloc/create_dispatch_bloc.dart';
import '../../dispatches/presentation/bloc/dispatch_detail_bloc.dart';
import '../../dispatches/presentation/bloc/my_requests_bloc.dart';
import '../../dispatches/presentation/create_dispatch_page.dart';
import '../../dispatches/presentation/dispatch_detail_page.dart';
import '../../places/data/places_repository.dart';
import '../../truck_types/presentation/bloc/truck_types_bloc.dart';

class HomePage extends StatelessWidget {
  const HomePage({
    super.key,
    this.onOpenBookings,
    this.onOpenChat,
    this.onOpenProfile,
  });

  final VoidCallback? onOpenBookings;
  final VoidCallback? onOpenChat;
  final VoidCallback? onOpenProfile;

  String _firstName(String? fullName) {
    final name = (fullName ?? '').trim();
    if (name.isEmpty) return 'Customer';
    return name.split(RegExp(r'\s+')).first;
  }

  Future<void> _openBookTruck(BuildContext context) async {
    final types = context.read<TruckTypesBloc>().state.items;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => BlocProvider(
          create: (ctx) => CreateDispatchBloc(
            dispatchesRepository: context.read<DispatchesRepository>(),
            placesRepository: context.read<PlacesRepository>(),
            truckTypes: types,
          ),
          child: const CreateDispatchPage(),
        ),
      ),
    );
    if (context.mounted) {
      context.read<MyRequestsBloc>().add(const MyRequestsRefreshed());
    }
  }

  Future<void> _openDispatch(BuildContext context, String id) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => BlocProvider(
          create: (ctx) => DispatchDetailBloc(
            repository: context.read<DispatchesRepository>(),
            dispatchId: id,
          )..add(const DispatchDetailStarted()),
          child: const DispatchDetailPage(),
        ),
      ),
    );
    if (context.mounted) {
      context.read<MyRequestsBloc>().add(const MyRequestsRefreshed());
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthBloc>().state.user;
    final first = _firstName(user?.fullName);

    return ColoredBox(
      color: AppColors.canvas,
      child: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () async {
            context.read<TruckTypesBloc>().add(const TruckTypesRefreshed());
            context.read<MyRequestsBloc>().add(const MyRequestsRefreshed());
            await Future.wait([
              context.read<TruckTypesBloc>().stream.firstWhere(
                    (s) => s.status != TruckTypesStatus.loading,
                  ),
              context.read<MyRequestsBloc>().stream.firstWhere(
                    (s) => s.status != MyRequestsStatus.loading,
                  ),
            ]);
          },
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.lg,
              AppSpacing.md,
              AppSpacing.lg,
              AppSpacing.xl,
            ),
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Hello, $first',
                          style: Theme.of(context)
                              .textTheme
                              .labelLarge
                              ?.copyWith(color: AppColors.muted),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Where are we moving today?',
                          style: Theme.of(context)
                              .textTheme
                              .headlineSmall
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                  TextButton(
                    onPressed: onOpenProfile,
                    child: const Text('Edit profile'),
                  ),
                  IconButton(
                    tooltip: 'Notifications',
                    onPressed: () =>
                        showComingSoon(context, 'Notifications'),
                    icon: const Icon(Icons.notifications_none_rounded),
                    color: AppColors.ink,
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.lg),
              const _PromoBanner(),
              const SizedBox(height: AppSpacing.md),
              AppCard(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _LocationRow(
                      color: AppColors.orange,
                      label: 'Pickup',
                      value: 'Tap Find a truck to set locations',
                    ),
                    Padding(
                      padding: const EdgeInsets.only(left: 11),
                      child: Container(
                        width: 2,
                        height: 18,
                        color: AppColors.line,
                      ),
                    ),
                    _LocationRow(
                      color: AppColors.ink,
                      label: 'Drop-off',
                      value: 'Choose drop-off on the next screen',
                    ),
                    const SizedBox(height: AppSpacing.md),
                    AppButton(
                      label: 'Find a truck',
                      icon: Icons.arrow_forward_rounded,
                      onPressed: () => _openBookTruck(context),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.xl),
              _SectionHeader(
                title: 'Active booking',
                actionLabel: 'View all',
                onAction: onOpenBookings,
              ),
              const SizedBox(height: AppSpacing.sm),
              BlocBuilder<MyRequestsBloc, MyRequestsState>(
                builder: (context, state) {
                  final active = state.items
                      .where(
                        (d) =>
                            d.status != 'CANCELLED' &&
                            d.status != 'REJECTED' &&
                            d.status != 'COMPLETED' &&
                            d.trip?.status != 'COMPLETED',
                      )
                      .toList();
                  if (state.status == MyRequestsStatus.loading &&
                      state.items.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Center(child: CircularProgressIndicator()),
                    );
                  }
                  if (active.isEmpty) {
                    return AppCard(
                      shadow: false,
                      child: Text(
                        'No active bookings yet. Find a truck to start.',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppColors.muted,
                            ),
                      ),
                    );
                  }
                  final item = active.first;
                  return _BookingCard(
                    item: item,
                    onTap: () => _openDispatch(context, item.id),
                    onChat: onOpenChat,
                  );
                },
              ),
              const SizedBox(height: AppSpacing.xl),
              _SectionHeader(
                title: 'Recent bookings',
                actionLabel: 'History',
                onAction: onOpenBookings,
              ),
              const SizedBox(height: AppSpacing.sm),
              BlocBuilder<MyRequestsBloc, MyRequestsState>(
                builder: (context, state) {
                  final recent = state.items.take(3).toList();
                  if (recent.isEmpty) {
                    return AppCard(
                      shadow: false,
                      child: Text(
                        'Your recent trips will show up here.',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppColors.muted,
                            ),
                      ),
                    );
                  }
                  return Column(
                    children: [
                      for (final item in recent) ...[
                        _RecentTile(
                          item: item,
                          onTap: () => _openDispatch(context, item.id),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                      ],
                    ],
                  );
                },
              ),
              const SizedBox(height: AppSpacing.lg),
              _SectionHeader(
                title: 'Truck types',
                actionLabel: 'Rates',
                onAction: () => showComingSoon(context, 'Fleet rate details'),
              ),
              const SizedBox(height: AppSpacing.sm),
              BlocBuilder<TruckTypesBloc, TruckTypesState>(
                builder: (context, state) {
                  if (state.status == TruckTypesStatus.loading ||
                      state.status == TruckTypesStatus.initial) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 16),
                      child: Center(child: CircularProgressIndicator()),
                    );
                  }
                  if (state.status == TruckTypesStatus.failure) {
                    return AppCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(state.message ?? 'Failed to load truck types'),
                          const SizedBox(height: AppSpacing.sm),
                          AppButton(
                            label: 'Retry',
                            onPressed: () => context
                                .read<TruckTypesBloc>()
                                .add(const TruckTypesRefreshed()),
                          ),
                        ],
                      ),
                    );
                  }
                  if (state.items.isEmpty) {
                    return const AppCard(
                      child: Text('No active truck types yet.'),
                    );
                  }
                  return Column(
                    children: [
                      for (final t in state.items.take(4)) ...[
                        AppCard(
                          padding: const EdgeInsets.all(AppSpacing.md),
                          shadow: false,
                          child: Row(
                            children: [
                              Container(
                                width: 40,
                                height: 40,
                                decoration: BoxDecoration(
                                  color: AppColors.orangeSoft,
                                  borderRadius: AppRadii.mdAll,
                                ),
                                child: const Icon(
                                  Icons.local_shipping_rounded,
                                  color: AppColors.orange,
                                ),
                              ),
                              const SizedBox(width: AppSpacing.sm),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      t.name,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    Text(
                                      [
                                        t.code,
                                        if (t.capacity != null &&
                                            t.capacity!.isNotEmpty)
                                          t.capacity!,
                                      ].join(' · '),
                                      style: const TextStyle(
                                        color: AppColors.muted,
                                        fontSize: 13,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                formatPkrCents(t.currentRateCents),
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.orange,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                      ],
                    ],
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PromoBanner extends StatelessWidget {
  const _PromoBanner();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.navy,
        borderRadius: AppRadii.xlAll,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const AppBadge(label: 'FAST & RELIABLE', tone: AppBadgeTone.orange),
          const SizedBox(height: AppSpacing.sm),
          Text(
            'Move anything, anywhere.',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.white,
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 4),
          Text(
            'Verified trucks. Clear pricing.',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.white.withValues(alpha: 0.72),
                ),
          ),
        ],
      ),
    );
  }
}

class _LocationRow extends StatelessWidget {
  const _LocationRow({
    required this.color,
    required this.label,
    required this.value,
  });

  final Color color;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 12,
          height: 12,
          margin: const EdgeInsets.only(top: 4),
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: AppColors.muted,
                    ),
              ),
              Text(
                value,
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.title,
    required this.actionLabel,
    this.onAction,
  });

  final String title;
  final String actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
          ),
        ),
        TextButton(
          onPressed: onAction,
          child: Text(actionLabel),
        ),
      ],
    );
  }
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({
    required this.item,
    required this.onTap,
    this.onChat,
  });

  final DispatchRequest item;
  final VoidCallback onTap;
  final VoidCallback? onChat;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                '#${item.id.length > 8 ? item.id.substring(0, 8) : item.id}',
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  color: AppColors.muted,
                ),
              ),
              const Spacer(),
              AppBadge(
                label: formatDispatchStatus(item.status),
                tone: item.isPendingAdmin
                    ? AppBadgeTone.amber
                    : AppBadgeTone.blue,
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            item.truckTypeName ?? 'Truck ×${item.truckCount}',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 4),
          Text(
            '${item.pickupAddress} → ${item.dropoffAddress}',
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: AppColors.muted),
          ),
          const SizedBox(height: AppSpacing.md),
          Row(
            children: [
              Expanded(
                child: AppButton(
                  label: 'View booking',
                  onPressed: onTap,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              IconButton.filledTonal(
                onPressed: onChat,
                icon: const Icon(Icons.chat_bubble_outline_rounded),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _RecentTile extends StatelessWidget {
  const _RecentTile({required this.item, required this.onTap});

  final DispatchRequest item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      shadow: false,
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.orangeSoft,
              borderRadius: AppRadii.mdAll,
            ),
            child: const Icon(
              Icons.route_rounded,
              color: AppColors.orangeDeep,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${item.pickupAddress} → ${item.dropoffAddress}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                Text(
                  [
                    if (item.createdAt != null)
                      '${item.createdAt!.day} ${_month(item.createdAt!.month)}',
                    item.truckTypeName ?? 'Truck',
                  ].join(' · '),
                  style: const TextStyle(color: AppColors.muted, fontSize: 13),
                ),
              ],
            ),
          ),
          const Icon(Icons.chevron_right_rounded, color: AppColors.muted),
        ],
      ),
    );
  }

  String _month(int m) {
    const names = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return names[m - 1];
  }
}
