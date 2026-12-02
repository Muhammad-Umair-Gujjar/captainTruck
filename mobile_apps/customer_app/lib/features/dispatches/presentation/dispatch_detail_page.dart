import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/money/pkr.dart';
import '../../../core/realtime/realtime_client.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../../auth/presentation/bloc/auth_bloc.dart';
import '../../chat/data/chat_repository.dart';
import '../../chat/presentation/bloc/chat_thread_bloc.dart';
import '../../chat/presentation/chat_thread_page.dart';
import '../../payments/data/payments_repository.dart';
import '../../payments/presentation/bloc/payment_bloc.dart';
import '../../payments/presentation/payment_page.dart';
import '../../trips/data/trips_repository.dart';
import '../../trips/presentation/bloc/live_track_bloc.dart';
import '../../trips/presentation/live_track_page.dart';
import '../data/dispatch_models.dart';
import '../data/dispatches_repository.dart';
import 'bloc/dispatch_detail_bloc.dart';
import 'bloc/select_routes_bloc.dart';
import 'select_routes_page.dart';

class DispatchDetailPage extends StatelessWidget {
  const DispatchDetailPage({super.key});

  AppBadgeTone _tone(String status) {
    switch (status) {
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(title: const Text('Booking detail')),
      body: SafeArea(
        child: BlocConsumer<DispatchDetailBloc, DispatchDetailState>(
          listener: (context, state) {
            if (state.message != null) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.message!)),
              );
            }
          },
          builder: (context, state) {
            if (state.status == DispatchDetailStatus.loading ||
                state.status == DispatchDetailStatus.initial) {
              return const Center(child: CircularProgressIndicator());
            }
            final d = state.dispatch;
            if (d == null) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(state.message ?? 'Not found'),
                      const SizedBox(height: AppSpacing.md),
                      AppButton(
                        label: 'Retry',
                        onPressed: () => context
                            .read<DispatchDetailBloc>()
                            .add(const DispatchDetailStarted()),
                      ),
                    ],
                  ),
                ),
              );
            }

            final bill = d.billBreakdown;
            final shortId = d.id.length > 8
                ? d.id.substring(0, 8).toUpperCase()
                : d.id.toUpperCase();

            return RefreshIndicator(
              onRefresh: () async {
                context
                    .read<DispatchDetailBloc>()
                    .add(const DispatchDetailRefreshed());
                await context.read<DispatchDetailBloc>().stream.firstWhere(
                      (s) => s.status != DispatchDetailStatus.loading,
                    );
              },
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(AppSpacing.lg),
                children: [
                  AppCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              shortId,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                color: AppColors.muted,
                              ),
                            ),
                            const Spacer(),
                            AppBadge(
                              label: formatDispatchStatus(d.status),
                              tone: _tone(d.status),
                            ),
                          ],
                        ),
                        const SizedBox(height: AppSpacing.md),
                        Text(
                          d.truckTypeName ?? 'Truck ×${d.truckCount}',
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        _RouteLine(
                          color: AppColors.orange,
                          label: 'Pickup',
                          value: d.pickupAddress,
                        ),
                        Padding(
                          padding: const EdgeInsets.only(left: 11),
                          child: Container(
                            width: 2,
                            height: 16,
                            color: AppColors.line,
                          ),
                        ),
                        _RouteLine(
                          color: AppColors.ink,
                          label: 'Drop-off',
                          value: d.dropoffAddress,
                        ),
                        const SizedBox(height: AppSpacing.md),
                        _MetaRow(
                          label: 'Trucks',
                          value: '${d.truckCount}',
                        ),
                        _MetaRow(
                          label: 'Payment',
                          value: d.paymentMethod,
                        ),
                        if (d.lockedBaseRateCents != null)
                          _MetaRow(
                            label: 'Locked base',
                            value: formatPkrCents(d.lockedBaseRateCents),
                          ),
                        if (bill != null) ...[
                          const Divider(height: 24),
                          Text(
                            formatPkrCents(bill.totalBillCents),
                            style: Theme.of(context)
                                .textTheme
                                .headlineSmall
                                ?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.orange,
                                ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'AI trip ${formatPkrCents(bill.aiTripCostCents)}',
                            style: const TextStyle(color: AppColors.muted),
                          ),
                        ],
                        if (d.rejectionReason != null &&
                            d.rejectionReason!.isNotEmpty) ...[
                          const SizedBox(height: AppSpacing.md),
                          Text(
                            'Rejection: ${d.rejectionReason}',
                            style: const TextStyle(
                              color: AppColors.red,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                        if (d.isPendingAdmin) ...[
                          const SizedBox(height: AppSpacing.md),
                          const Text(
                            'Admin will review and assign a driver. Pull to refresh.',
                            style: TextStyle(color: AppColors.muted),
                          ),
                        ],
                        if (d.trip != null) ...[
                          const SizedBox(height: AppSpacing.md),
                          AppBadge(
                            label:
                                'Trip ${d.trip!.status.replaceAll('_', ' ').toLowerCase()}',
                            tone: AppBadgeTone.blue,
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  if (d.canPay && d.payableAmountCents != null) ...[
                    AppButton(
                      label: 'Pay ${formatPkrCents(d.payableAmountCents)}',
                      icon: Icons.payments_outlined,
                      onPressed: () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => BlocProvider(
                              create: (ctx) => PaymentBloc(
                                repository:
                                    context.read<PaymentsRepository>(),
                                requestId: d.id,
                                expectedAmountCents: d.payableAmountCents!,
                              )..add(const PaymentStarted()),
                              child: const PaymentPage(),
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                  if (d.canTrackLive) ...[
                    AppButton(
                      label: 'Track live trip',
                      icon: Icons.my_location_rounded,
                      onPressed: () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => BlocProvider(
                              create: (ctx) => LiveTrackBloc(
                                repository: context.read<TripsRepository>(),
                                realtime: context.read<RealtimeClient>(),
                                tripId: d.trip!.id,
                              )..add(const LiveTrackStarted()),
                              child: const LiveTrackPage(),
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                  if (d.trip != null) ...[
                    AppButton(
                      label: 'Chat with driver',
                      variant: AppButtonVariant.secondary,
                      icon: Icons.chat_bubble_outline_rounded,
                      onPressed: () {
                        final me = context.read<AuthBloc>().state.user?.id;
                        if (me == null) return;
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => BlocProvider(
                              create: (ctx) => ChatThreadBloc(
                                repository: context.read<ChatRepository>(),
                                realtime: context.read<RealtimeClient>(),
                                myUserId: me,
                                tripId: d.trip!.id,
                              )..add(const ChatThreadStarted()),
                              child: const ChatThreadPage(),
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                  if (d.needsRouteSelection) ...[
                    AppButton(
                      label: 'Continue route selection',
                      icon: Icons.route_rounded,
                      onPressed: () async {
                        await Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => BlocProvider(
                              create: (ctx) => SelectRoutesBloc(
                                repository:
                                    context.read<DispatchesRepository>(),
                                dispatchId: d.id,
                              )..add(const SelectRoutesStarted()),
                              child: const SelectRoutesPage(),
                            ),
                          ),
                        );
                        if (context.mounted) {
                          context
                              .read<DispatchDetailBloc>()
                              .add(const DispatchDetailRefreshed());
                        }
                      },
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                  if (d.canCancel)
                    AppButton(
                      label: 'Cancel request',
                      variant: AppButtonVariant.secondary,
                      loading: state.busy,
                      onPressed: state.busy
                          ? null
                          : () async {
                              final ok = await showDialog<bool>(
                                context: context,
                                builder: (ctx) => AlertDialog(
                                  title: const Text('Cancel request?'),
                                  content: const Text(
                                    'This cannot be undone.',
                                  ),
                                  actions: [
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(ctx, false),
                                      child: const Text('Keep'),
                                    ),
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(ctx, true),
                                      child: const Text('Cancel request'),
                                    ),
                                  ],
                                ),
                              );
                              if (ok == true && context.mounted) {
                                context.read<DispatchDetailBloc>().add(
                                      const DispatchDetailCancelRequested(),
                                    );
                              }
                            },
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _RouteLine extends StatelessWidget {
  const _RouteLine({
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
                style: const TextStyle(
                  color: AppColors.muted,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                value,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: const TextStyle(color: AppColors.muted)),
          ),
          Text(value, style: const TextStyle(fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}
