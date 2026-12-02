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
import '../data/payment_models.dart';
import 'bloc/payment_bloc.dart';

enum _PayMethod { stripe, cash }

class PaymentPage extends StatefulWidget {
  const PaymentPage({super.key});

  @override
  State<PaymentPage> createState() => _PaymentPageState();
}

class _PaymentPageState extends State<PaymentPage> {
  _PayMethod _method = _PayMethod.stripe;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        title: const Text('Payment'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () => context
                .read<PaymentBloc>()
                .add(const PaymentRefreshRequested()),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: BlocConsumer<PaymentBloc, PaymentState>(
          listener: (context, state) {
            if (state.message != null) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.message!)),
              );
            }
          },
          builder: (context, state) {
            if (state.status == PaymentUiStatus.loading ||
                state.status == PaymentUiStatus.initial) {
              return const Center(child: CircularProgressIndicator());
            }
            if (state.status == PaymentUiStatus.failure &&
                state.payments.isEmpty) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(state.message ?? 'Failed to load payments'),
                      const SizedBox(height: AppSpacing.md),
                      AppButton(
                        label: 'Retry',
                        onPressed: () => context
                            .read<PaymentBloc>()
                            .add(const PaymentStarted()),
                      ),
                    ],
                  ),
                ),
              );
            }

            final amount = context.read<PaymentBloc>().expectedAmountCents;
            final settled = state.active?.isSettled == true;
            final stripeOk = state.stripeStatus?.configured == true;
            final cashPending = state.active?.isCashPending == true;

            if (settled || cashPending) {
              return _SuccessView(
                amountCents: amount,
                provider: state.active?.provider,
                cashPending: cashPending,
                onDone: () => Navigator.of(context).pop(),
              );
            }

            return ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Amount due',
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppColors.muted,
                            ),
                      ),
                      const SizedBox(height: AppSpacing.xs),
                      Text(
                        formatPkrCents(amount),
                        style:
                            Theme.of(context).textTheme.headlineMedium?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.orange,
                                ),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      const Text(
                        'Server bill is authoritative. Refunds are out of scope.',
                        style: TextStyle(color: AppColors.muted),
                      ),
                      if (state.active != null) ...[
                        const SizedBox(height: AppSpacing.md),
                        AppBadge(
                          label: formatPaymentStatus(state.active!.status),
                          tone: cashPending
                              ? AppBadgeTone.amber
                              : AppBadgeTone.blue,
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          'Provider: ${state.active!.provider}',
                          style: const TextStyle(color: AppColors.muted),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.lg),
                Text(
                  'CHOOSE PAYMENT METHOD',
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: AppColors.muted,
                      ),
                ),
                const SizedBox(height: AppSpacing.sm),
                _MethodCard(
                  selected: _method == _PayMethod.stripe,
                  icon: Icons.credit_card_rounded,
                  title: 'Pay online',
                  subtitle: stripeOk
                      ? 'Card payment with Stripe Test Mode'
                      : 'Stripe Test Mode unavailable',
                  enabled: stripeOk,
                  onTap: stripeOk
                      ? () => setState(() => _method = _PayMethod.stripe)
                      : () => showComingSoon(context, 'Stripe configuration'),
                ),
                const SizedBox(height: AppSpacing.sm),
                _MethodCard(
                  selected: _method == _PayMethod.cash,
                  icon: Icons.payments_outlined,
                  title: 'Cash at pickup',
                  subtitle: 'Pay the driver before departure',
                  onTap: () => setState(() => _method = _PayMethod.cash),
                ),
                if (_method == _PayMethod.stripe && stripeOk) ...[
                  const SizedBox(height: AppSpacing.md),
                  AppCard(
                    shadow: false,
                    color: AppColors.canvas,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Stripe opens a secure Test Mode sheet (no card data stored in-app).',
                          style: TextStyle(color: AppColors.muted),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        const Text(
                          'Test card: 4242 4242 4242 4242',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                        const Text(
                          'Any future expiry · any CVC · any name',
                          style: TextStyle(color: AppColors.muted, fontSize: 13),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        TextButton(
                          onPressed: () =>
                              showComingSoon(context, 'Saved cards'),
                          child: const Text('Manage saved cards'),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: AppSpacing.lg),
                AppButton(
                  label: _method == _PayMethod.cash
                      ? 'Confirm cash on pickup'
                      : 'Pay ${formatPkrCents(amount)}',
                  loading: state.busy,
                  icon: _method == _PayMethod.cash
                      ? Icons.handshake_outlined
                      : Icons.lock_outline_rounded,
                  onPressed: state.busy
                      ? null
                      : () {
                          if (_method == _PayMethod.cash) {
                            context
                                .read<PaymentBloc>()
                                .add(const PaymentCashRequested());
                          } else if (stripeOk) {
                            context
                                .read<PaymentBloc>()
                                .add(const PaymentStripeRequested());
                          }
                        },
                ),
                const SizedBox(height: AppSpacing.sm),
                Text(
                  'Your payment details are encrypted and processed securely by Stripe when paying online.',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.muted,
                      ),
                ),
                if (state.payments.isNotEmpty) ...[
                  const SizedBox(height: AppSpacing.xl),
                  Text(
                    'History',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  for (final p in state.payments) ...[
                    AppCard(
                      shadow: false,
                      padding: const EdgeInsets.all(AppSpacing.md),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  p.provider,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                Text(
                                  formatPaymentStatus(p.status),
                                  style: const TextStyle(
                                    color: AppColors.muted,
                                    fontSize: 13,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            formatPkrCents(p.amountCents),
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                ],
              ],
            );
          },
        ),
      ),
    );
  }
}

class _MethodCard extends StatelessWidget {
  const _MethodCard({
    required this.selected,
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.enabled = true,
  });

  final bool selected;
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: enabled ? 1 : 0.55,
      child: AppCard(
        onTap: onTap,
        shadow: false,
        borderColor: selected ? AppColors.orange : AppColors.line,
        color: selected ? AppColors.orangeSoft : AppColors.white,
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: selected ? AppColors.orange : AppColors.canvas,
                borderRadius: AppRadii.mdAll,
              ),
              child: Icon(
                icon,
                color: selected ? AppColors.white : AppColors.ink,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  Text(
                    subtitle,
                    style: const TextStyle(color: AppColors.muted, fontSize: 13),
                  ),
                ],
              ),
            ),
            Icon(
              selected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: selected ? AppColors.orange : AppColors.muted,
            ),
          ],
        ),
      ),
    );
  }
}

class _SuccessView extends StatelessWidget {
  const _SuccessView({
    required this.amountCents,
    required this.onDone,
    this.provider,
    this.cashPending = false,
  });

  final int amountCents;
  final String? provider;
  final bool cashPending;
  final VoidCallback onDone;

  @override
  Widget build(BuildContext context) {
    final title = cashPending ? 'Cash pickup registered.' : 'You’re all set.';
    final body = cashPending || provider == 'CASH'
        ? 'Cash on pickup is registered for ${formatPkrCents(amountCents)}. The driver will confirm collection.'
        : 'Your payment of ${formatPkrCents(amountCents)} has been received.';

    return Padding(
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Column(
        children: [
          const Spacer(),
          Container(
            width: 88,
            height: 88,
            decoration: BoxDecoration(
              color: cashPending ? AppColors.amberSoft : AppColors.greenSoft,
              shape: BoxShape.circle,
            ),
            child: Icon(
              cashPending ? Icons.schedule_rounded : Icons.check_rounded,
              size: 48,
              color: cashPending ? AppColors.amber : AppColors.green,
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Text(
            title,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            body,
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.muted),
          ),
          const Spacer(),
          AppButton(
            label: 'Back to booking',
            onPressed: onDone,
          ),
          const SizedBox(height: AppSpacing.md),
        ],
      ),
    );
  }
}
