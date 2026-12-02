import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/money/pkr.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../data/dispatch_models.dart';
import '../data/dispatches_repository.dart';
import 'bloc/dispatch_detail_bloc.dart';
import 'bloc/my_requests_bloc.dart';
import 'dispatch_detail_page.dart';

const _filters = <(String label, String? value)>[
  ('All', null),
  ('Pending admin', 'PENDING_ADMIN'),
  ('Awaiting route', 'AWAITING_ROUTE_SELECTION'),
  ('Approved', 'APPROVED_ASSIGNED'),
  ('In progress', 'IN_PROGRESS'),
  ('Rejected', 'REJECTED'),
  ('Cancelled', 'CANCELLED'),
];

class MyRequestsPage extends StatelessWidget {
  const MyRequestsPage({super.key, this.embedded = false});

  /// When true (bottom-nav tab), use Figma “My bookings” chrome without a stack push.
  final bool embedded;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(embedded ? 'My bookings' : 'My requests'),
            Text(
              'Track current and previous trips',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.muted,
                  ),
            ),
          ],
        ),
        automaticallyImplyLeading: !embedded,
      ),
      body: SafeArea(
        child: BlocBuilder<MyRequestsBloc, MyRequestsState>(
          builder: (context, state) {
            return Column(
              children: [
                SizedBox(
                  height: 48,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.md,
                    ),
                    children: [
                      for (final (label, value) in _filters)
                        Padding(
                          padding: const EdgeInsets.only(right: AppSpacing.xs),
                          child: FilterChip(
                            label: Text(label),
                            selected: state.statusFilter == value,
                            showCheckmark: false,
                            selectedColor: AppColors.orange,
                            labelStyle: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: state.statusFilter == value
                                  ? AppColors.white
                                  : AppColors.ink,
                            ),
                            backgroundColor: AppColors.white,
                            side: BorderSide(
                              color: state.statusFilter == value
                                  ? AppColors.orange
                                  : AppColors.line,
                            ),
                            onSelected: (_) => context
                                .read<MyRequestsBloc>()
                                .add(MyRequestsFilterChanged(value)),
                          ),
                        ),
                    ],
                  ),
                ),
                Expanded(child: _body(context, state)),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _body(BuildContext context, MyRequestsState state) {
    if (state.status == MyRequestsStatus.loading ||
        state.status == MyRequestsStatus.initial) {
      return const Center(child: CircularProgressIndicator());
    }
    if (state.status == MyRequestsStatus.failure && state.items.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(state.message ?? 'Failed to load bookings'),
              const SizedBox(height: AppSpacing.md),
              AppButton(
                label: 'Retry',
                onPressed: () => context
                    .read<MyRequestsBloc>()
                    .add(const MyRequestsStarted()),
              ),
            ],
          ),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () async {
        context.read<MyRequestsBloc>().add(const MyRequestsRefreshed());
        await context.read<MyRequestsBloc>().stream.firstWhere(
              (s) => s.status != MyRequestsStatus.loading,
            );
      },
      child: state.items.isEmpty
          ? ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: const [
                SizedBox(height: 120),
                Center(
                  child: Text('No bookings yet. Find a truck to start.'),
                ),
              ],
            )
          : NotificationListener<ScrollNotification>(
              onNotification: (n) {
                if (n.metrics.pixels >= n.metrics.maxScrollExtent - 120 &&
                    state.hasMore &&
                    !state.loadingMore) {
                  context
                      .read<MyRequestsBloc>()
                      .add(const MyRequestsLoadMore());
                }
                return false;
              },
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.md,
                  AppSpacing.xs,
                  AppSpacing.md,
                  AppSpacing.xl,
                ),
                itemCount: state.items.length + (state.loadingMore ? 1 : 0),
                separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
                itemBuilder: (context, index) {
                  if (index >= state.items.length) {
                    return const Padding(
                      padding: EdgeInsets.all(16),
                      child: Center(child: CircularProgressIndicator()),
                    );
                  }
                  final item = state.items[index];
                  return _BookingCard(
                    item: item,
                    onTap: () async {
                      await Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => BlocProvider(
                            create: (ctx) => DispatchDetailBloc(
                              repository:
                                  context.read<DispatchesRepository>(),
                              dispatchId: item.id,
                            )..add(const DispatchDetailStarted()),
                            child: const DispatchDetailPage(),
                          ),
                        ),
                      );
                      if (context.mounted) {
                        context
                            .read<MyRequestsBloc>()
                            .add(const MyRequestsRefreshed());
                      }
                    },
                  );
                },
              ),
            ),
    );
  }
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({required this.item, required this.onTap});

  final DispatchRequest item;
  final VoidCallback onTap;

  AppBadgeTone get _tone {
    switch (item.status) {
      case 'IN_PROGRESS':
      case 'APPROVED_ASSIGNED':
        return AppBadgeTone.blue;
      case 'PENDING_ADMIN':
      case 'AWAITING_ROUTE_SELECTION':
        return AppBadgeTone.amber;
      case 'REJECTED':
      case 'CANCELLED':
        return AppBadgeTone.muted;
      default:
        return AppBadgeTone.orange;
    }
  }

  String get _shortId {
    final id = item.id;
    return id.length > 8 ? id.substring(0, 8).toUpperCase() : id.toUpperCase();
  }

  String? get _amount {
    final bill = item.billBreakdown?.totalBillCents ?? item.payableAmountCents;
    if (bill == null || bill <= 0) return null;
    return formatPkrCents(bill);
  }

  String get _statusHint {
    if (item.isPendingAdmin) return 'Waiting for admin assignment';
    if (item.needsRouteSelection) return 'Choose a route to continue';
    if (item.canTrackLive) return 'Driver is on the trip — tap to track';
    return formatDispatchStatus(item.status);
  }

  @override
  Widget build(BuildContext context) {
    final created = item.createdAt;
    final when = created == null
        ? null
        : '${created.day} ${_month(created.month)}';

    return AppCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                _shortId,
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  color: AppColors.muted,
                ),
              ),
              const Spacer(),
              if (_amount != null)
                Text(
                  _amount!,
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                  ),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            '${item.pickupAddress} → ${item.dropoffAddress}',
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 4),
          Text(
            [
              ?when,
              item.truckTypeName ?? 'Truck ×${item.truckCount}',
            ].join(' · '),
            style: const TextStyle(color: AppColors.muted, fontSize: 13),
          ),
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              AppBadge(
                label: formatDispatchStatus(item.status),
                tone: _tone,
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Text(
                  _statusHint,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.muted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const Icon(
                Icons.chevron_right_rounded,
                color: AppColors.muted,
              ),
            ],
          ),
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
