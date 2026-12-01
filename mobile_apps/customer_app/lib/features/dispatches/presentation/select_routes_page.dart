import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/maps/polyline_codec.dart';
import '../../../core/money/pkr.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_shadows.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../data/dispatch_models.dart';
import 'bloc/select_routes_bloc.dart';
import 'widgets/dispatch_map.dart';

class SelectRoutesPage extends StatelessWidget {
  const SelectRoutesPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: BlocConsumer<SelectRoutesBloc, SelectRoutesState>(
        listener: (context, state) {
          if (state.status == SelectRoutesStatus.success) {
            final bill = state.dispatch?.billBreakdown;
            final total = bill == null
                ? ''
                : ' · ${formatPkrCents(bill.totalBillCents)}';
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text('Pending admin$total')),
            );
            Navigator.of(context).popUntil((r) => r.isFirst);
          } else if (state.status == SelectRoutesStatus.failure &&
              state.message != null) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(state.message!)),
            );
          }
        },
        builder: (context, state) {
          if (state.status == SelectRoutesStatus.generating ||
              state.status == SelectRoutesStatus.initial) {
            return const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 12),
                  Text('Generating OSM routes…'),
                ],
              ),
            );
          }

          if (state.status == SelectRoutesStatus.failure &&
              (state.dispatch?.routeOptions.isEmpty ?? true)) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(state.message ?? 'Failed to generate routes'),
                    const SizedBox(height: AppSpacing.md),
                    AppButton(
                      label: 'Retry',
                      onPressed: () => context
                          .read<SelectRoutesBloc>()
                          .add(const SelectRoutesStarted()),
                    ),
                  ],
                ),
              ),
            );
          }

          final routes = state.dispatch?.routeOptions ?? const [];
          final selected = state.selectedRoute;
          final points = selected == null
              ? const <LatLng>[]
              : decodePolyline(selected.polyline);

          return Stack(
            children: [
              Positioned.fill(
                child: FlutterMap(
                  options: MapOptions(
                    initialCenter: points.isNotEmpty
                        ? points[points.length ~/ 2]
                        : kDefaultMapCenter,
                    initialZoom: 11,
                  ),
                  children: [
                    TileLayer(
                      urlTemplate:
                          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'com.captaintruck.customer',
                    ),
                    if (points.isNotEmpty)
                      PolylineLayer(
                        polylines: [
                          Polyline(
                            points: points,
                            strokeWidth: 4.5,
                            color: AppColors.orange,
                          ),
                        ],
                      ),
                  ],
                ),
              ),
              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  child: Material(
                    color: AppColors.white,
                    shape: const CircleBorder(),
                    elevation: 2,
                    child: IconButton(
                      onPressed: () => Navigator.of(context).maybePop(),
                      icon: const Icon(Icons.arrow_back_rounded),
                    ),
                  ),
                ),
              ),
              DraggableScrollableSheet(
                initialChildSize: 0.52,
                minChildSize: 0.38,
                maxChildSize: 0.9,
                builder: (context, scrollController) {
                  return Container(
                    decoration: BoxDecoration(
                      color: AppColors.white,
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(AppRadii.sheet),
                      ),
                      boxShadow: AppShadows.card,
                    ),
                    child: ListView(
                      controller: scrollController,
                      padding: const EdgeInsets.fromLTRB(
                        AppSpacing.lg,
                        AppSpacing.sm,
                        AppSpacing.lg,
                        AppSpacing.xl,
                      ),
                      children: [
                        Center(
                          child: Container(
                            width: 40,
                            height: 4,
                            margin:
                                const EdgeInsets.only(bottom: AppSpacing.md),
                            decoration: BoxDecoration(
                              color: AppColors.line,
                              borderRadius: AppRadii.pillAll,
                            ),
                          ),
                        ),
                        Text(
                          'Choose a route',
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${routes.length} routes available · AI cost is on-device',
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(color: AppColors.muted),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        for (var i = 0; i < routes.length; i++) ...[
                          _RouteCard(
                            index: i,
                            route: routes[i],
                            aiCostCents: state.estimates[routes[i].id] ?? 0,
                            selected: routes[i].id == state.selectedRouteId,
                            onTap: () => context.read<SelectRoutesBloc>().add(
                                  SelectRoutesOptionChosen(routes[i].id),
                                ),
                          ),
                          const SizedBox(height: AppSpacing.sm),
                        ],
                        if (selected != null) ...[
                          const SizedBox(height: AppSpacing.sm),
                          AppCard(
                            shadow: false,
                            color: AppColors.canvas,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Trip estimate',
                                  style: Theme.of(context)
                                      .textTheme
                                      .titleMedium
                                      ?.copyWith(fontWeight: FontWeight.w800),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  'AI predicted trip cost',
                                  style: Theme.of(context)
                                      .textTheme
                                      .bodySmall
                                      ?.copyWith(color: AppColors.muted),
                                ),
                                const SizedBox(height: AppSpacing.sm),
                                Text(
                                  formatPkrCents(state.selectedAiCostCents),
                                  style: Theme.of(context)
                                      .textTheme
                                      .headlineMedium
                                      ?.copyWith(
                                        fontWeight: FontWeight.w800,
                                        color: AppColors.orange,
                                      ),
                                ),
                                const SizedBox(height: AppSpacing.sm),
                                _EstimateRow(
                                  label: 'Locked base rate',
                                  value: formatPkrCents(
                                    state.dispatch?.lockedBaseRateCents,
                                  ),
                                ),
                                _EstimateRow(
                                  label: 'Trucks',
                                  value: '${state.dispatch?.truckCount ?? 1}',
                                ),
                                _EstimateRow(
                                  label: 'Distance',
                                  value:
                                      '${(selected.distanceMeters / 1000).toStringAsFixed(1)} km',
                                ),
                                _EstimateRow(
                                  label: 'Duration',
                                  value:
                                      '${(selected.durationSeconds / 60).round()} min',
                                ),
                                const SizedBox(height: AppSpacing.xs),
                                Text(
                                  'Server bill = (base + AI) × trucks after you confirm.',
                                  style: Theme.of(context)
                                      .textTheme
                                      .bodySmall
                                      ?.copyWith(color: AppColors.muted),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: AppSpacing.lg),
                        ],
                        AppButton(
                          label: 'Use selected route',
                          loading:
                              state.status == SelectRoutesStatus.submitting,
                          onPressed: state.status ==
                                      SelectRoutesStatus.submitting ||
                                  state.selectedRouteId == null
                              ? null
                              : () => context
                                  .read<SelectRoutesBloc>()
                                  .add(const SelectRoutesConfirmed()),
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          'Confirms route and sends the request to admin.',
                          textAlign: TextAlign.center,
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(color: AppColors.muted),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          );
        },
      ),
    );
  }
}

class _EstimateRow extends StatelessWidget {
  const _EstimateRow({required this.label, required this.value});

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

class _RouteCard extends StatelessWidget {
  const _RouteCard({
    required this.index,
    required this.route,
    required this.aiCostCents,
    required this.selected,
    required this.onTap,
  });

  final int index;
  final RouteOption route;
  final int aiCostCents;
  final bool selected;
  final VoidCallback onTap;

  String get _title {
    if (route.isRecommended) return 'Recommended';
    if (index == 1) return 'Alternate route';
    if (index == 2) return 'Longer route';
    return 'Route ${index + 1}';
  }

  @override
  Widget build(BuildContext context) {
    final km = route.distanceMeters / 1000;
    final mins = (route.durationSeconds / 60).round();
    return AppCard(
      onTap: onTap,
      shadow: false,
      borderColor: selected ? AppColors.orange : AppColors.line,
      color: selected ? AppColors.orangeSoft : AppColors.white,
      child: Row(
        children: [
          Icon(
            selected ? Icons.radio_button_checked : Icons.radio_button_off,
            color: selected ? AppColors.orange : AppColors.muted,
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        _title,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                    if (route.isRecommended)
                      const AppBadge(
                        label: 'Fastest',
                        tone: AppBadgeTone.orange,
                      ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  '${km.toStringAsFixed(1)} km · $mins min · AI ${formatPkrCents(aiCostCents)}',
                  style: const TextStyle(color: AppColors.muted, fontSize: 13),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
