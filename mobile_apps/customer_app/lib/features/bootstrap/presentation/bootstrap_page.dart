import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/config/app_config.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/glass_panel.dart';
import '../../health/presentation/bloc/health_bloc.dart';

class BootstrapPage extends StatelessWidget {
  const BootstrapPage({super.key});

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(title: const Text('API health')),
      body: Stack(
        fit: StackFit.expand,
        children: [
          const _Backdrop(),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Captain Truck',
                    style: textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: AppColors.ink,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.xxs),
                  Text(
                    'Customer · connectivity check',
                    style: textTheme.labelLarge?.copyWith(
                      color: AppColors.muted,
                      letterSpacing: 0.4,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.xl),
                  GlassPanel(
                    child: BlocBuilder<HealthBloc, HealthState>(
                      builder: (context, state) {
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'API health',
                              style: textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: AppSpacing.xs),
                            Text(
                              AppConfig.apiRoot,
                              style: textTheme.bodySmall?.copyWith(
                                fontFamily: 'monospace',
                                color: AppColors.muted,
                              ),
                            ),
                            const SizedBox(height: AppSpacing.md),
                            _HealthBody(state: state),
                            const SizedBox(height: AppSpacing.md),
                            AppButton(
                              label: state.status == HealthStatus.loading
                                  ? 'Checking…'
                                  : 'Ping API',
                              loading: state.status == HealthStatus.loading,
                              onPressed: state.status == HealthStatus.loading
                                  ? null
                                  : () => context
                                      .read<HealthBloc>()
                                      .add(const HealthRequested()),
                            ),
                          ],
                        );
                      },
                    ),
                  ),
                  const Spacer(),
                  GlassPanel(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.md,
                      vertical: AppSpacing.sm,
                    ),
                    child: Text(
                      'Nest connectivity for local / LAN testing.',
                      style: textTheme.bodyMedium?.copyWith(
                        color: AppColors.ink,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HealthBody extends StatelessWidget {
  const _HealthBody({required this.state});

  final HealthState state;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    switch (state.status) {
      case HealthStatus.initial:
        return Text(
          'Tap Ping API to verify Nest connectivity.',
          style: textTheme.bodyMedium?.copyWith(color: AppColors.muted),
        );
      case HealthStatus.loading:
        return const LinearProgressIndicator(minHeight: 3);
      case HealthStatus.failure:
        return Text(
          state.message ?? 'Failed',
          style: textTheme.bodyMedium?.copyWith(color: AppColors.red),
        );
      case HealthStatus.success:
        final d = state.data!;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Status: ${d.status}',
              style: textTheme.bodyMedium?.copyWith(
                color: AppColors.green,
                fontWeight: FontWeight.w700,
              ),
            ),
            Text('Phase: ${d.phase ?? '—'}'),
            Text('Database: ${d.database ?? '—'}'),
            Text('Uptime: ${d.uptimeSeconds ?? '—'}s'),
          ],
        );
    }
  }
}

class _Backdrop extends StatelessWidget {
  const _Backdrop();

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            AppColors.orangeSoft,
            AppColors.blueSoft,
            AppColors.greenSoft,
          ],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            top: -40,
            right: -20,
            child: _Blob(
              color: AppColors.orange.withValues(alpha: 0.28),
              size: 180,
            ),
          ),
          Positioned(
            bottom: 80,
            left: -30,
            child: _Blob(
              color: AppColors.blue.withValues(alpha: 0.22),
              size: 220,
            ),
          ),
          Positioned(
            bottom: -30,
            right: 40,
            child: _Blob(
              color: AppColors.green.withValues(alpha: 0.22),
              size: 160,
            ),
          ),
        ],
      ),
    );
  }
}

class _Blob extends StatelessWidget {
  const _Blob({required this.color, required this.size});

  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: color,
      ),
    );
  }
}
